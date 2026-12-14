import { getDb } from '../store'
import { now, round2 } from '../util'
import { currentActor, requireMember } from './context'
import { fail } from './errors'
import { can, isManager } from './permissions'
import { startOfDay, startOfMonth, validTimezone } from './time'

export type OperationalDashboard = {
  today_confirmed_sales_count: number
  /** No viene para staff. */
  today_confirmed_sales_total?: number
  pending_draft_sales_count: number
  active_promotions_count: number
  low_stock_items: Array<{
    warehouse_id: string
    warehouse_name: string
    variant_id: string
    product_name: string
    variant_name: string
    sku: string | null
    quantity: number
    min_stock: number
    shortfall: number
  }>
  top_selling_items: Array<{
    variant_id: string
    product_name: string
    variant_name: string
    item_type: string
    total_units: number
  }>
}

const byText = (a: string, b: string) => a.localeCompare(b, 'es')

/** Dashboard operativo (cualquier miembro). El monto vendido hoy solo lo ven dueño y admin. */
export function getOperationalDashboard(input: { orgId: string; days?: number }): OperationalDashboard {
  const db = getDb()
  const actor = currentActor(db)
  const { orgId } = input
  requireMember(actor, orgId)

  const days = input.days ?? 30
  if (!Number.isFinite(days) || days < 1 || days > 366) fail('El periodo debe estar entre 1 y 366 días')

  const org = db.organizations.find((o) => o.id === orgId)
  const tz = validTimezone(org?.timezone)
  const nowDate = now()
  const todayStart = startOfDay(nowDate, tz).getTime()
  const since = nowDate.getTime() - days * 86_400_000

  const sales = db.sales.filter((s) => s.organization_id === orgId)
  const today = sales.filter((s) => {
    if (s.status !== 'confirmed' || !s.confirmed_at) return false
    const t = new Date(s.confirmed_at).getTime()
    return t >= todayStart && t < todayStart + 86_400_000
  })

  const t = nowDate.getTime()
  const activePromotions = db.promotions.filter(
    (p) =>
      p.organization_id === orgId &&
      p.is_active &&
      new Date(p.starts_at).getTime() <= t &&
      (p.ends_at === null || new Date(p.ends_at).getTime() > t) &&
      (p.max_uses === null || p.uses_count < p.max_uses),
  ).length

  const lowStock = db.stock_levels
    .filter((l) => l.organization_id === orgId && l.min_stock > 0 && l.quantity <= l.min_stock)
    .map((l) => {
      const w = db.warehouses.find((x) => x.id === l.warehouse_id)
      const v = db.product_variants.find((x) => x.id === l.variant_id)
      const p = v ? db.products.find((x) => x.id === v.product_id) : undefined
      return { l, w, v, p }
    })
    .filter((x) => x.w?.is_active && x.v?.is_active && x.p?.is_active)
    .map(({ l, w, v, p }) => ({
      warehouse_id: l.warehouse_id,
      warehouse_name: w?.name ?? '',
      variant_id: l.variant_id,
      product_name: p?.name ?? '',
      variant_name: v?.name ?? '',
      sku: v?.sku ?? null,
      quantity: l.quantity,
      min_stock: l.min_stock,
      shortfall: round2(l.min_stock - l.quantity),
    }))
    .sort((a, b) => b.shortfall - a.shortfall || byText(a.product_name, b.product_name) || byText(a.variant_name, b.variant_name))
    .slice(0, 20)

  const units = new Map<string, number>()
  for (const s of sales) {
    if (s.status !== 'confirmed' || !s.confirmed_at || new Date(s.confirmed_at).getTime() < since) continue
    for (const i of db.sale_items) if (i.sale_id === s.id) units.set(i.variant_id, (units.get(i.variant_id) ?? 0) + i.quantity)
  }
  const top = [...units.entries()]
    .map(([variantId, total]) => {
      const v = db.product_variants.find((x) => x.id === variantId)
      const p = v ? db.products.find((x) => x.id === v.product_id) : undefined
      return {
        variant_id: variantId,
        product_name: p?.name ?? '',
        variant_name: v?.name ?? '',
        item_type: p?.item_type ?? 'product',
        total_units: Math.round(total * 1000) / 1000,
      }
    })
    .sort((a, b) => b.total_units - a.total_units || byText(a.product_name, b.product_name) || byText(a.variant_name, b.variant_name))
    .slice(0, 10)

  const result: OperationalDashboard = {
    today_confirmed_sales_count: today.length,
    today_confirmed_sales_total: today.reduce((acc, s) => round2(acc + s.total), 0),
    pending_draft_sales_count: sales.filter((s) => s.status === 'draft').length,
    active_promotions_count: activePromotions,
    low_stock_items: lowStock,
    top_selling_items: top,
  }
  // Staff no ve montos: se quita la clave (no se envía 0, para no confundirlo con un día sin ventas).
  if (!can(actor.role, 'dashboard.todayTotal')) delete result.today_confirmed_sales_total
  return result
}

export type FinancialDashboard = {
  period_start: string
  period_end: string
  total_income: number
  total_expense: number
  net_cashflow: number
  sales_total: number
  promotion_discount_total: number
  accounts_receivable: number
  accounts_payable: number
  profitability_by_type: Array<{ item_type: string; gross_revenue: number; total_cost: number; gross_profit: number }>
}

/** Dashboard financiero del periodo (solo dueño y admin). Sin fechas: del inicio del mes a ahora. */
export function getFinancialDashboard(input: { orgId: string; startDate?: string | null; endDate?: string | null }): FinancialDashboard {
  const db = getDb()
  const actor = currentActor(db)
  const { orgId } = input
  if (!isManager(actor.role) || actor.orgId !== orgId) fail('Solo owner o admin tienen acceso a métricas financieras')

  const org = db.organizations.find((o) => o.id === orgId)
  const tz = validTimezone(org?.timezone)
  const start = input.startDate ? new Date(input.startDate) : startOfMonth(now(), tz)
  const end = input.endDate ? new Date(input.endDate) : now()
  if (start.getTime() > end.getTime()) fail('La fecha de inicio no puede ser posterior a la fecha de fin')
  const a = start.getTime()
  const b = end.getTime()

  let income = 0
  let expense = 0
  for (const m of db.financial_movements) {
    if (m.organization_id !== orgId) continue
    const t = new Date(m.movement_date).getTime()
    if (t < a || t > b) continue
    if (m.movement_type === 'income') income = round2(income + m.amount)
    else expense = round2(expense + m.amount)
  }

  const confirmedInPeriod = db.sales.filter((s) => {
    if (s.organization_id !== orgId || s.status !== 'confirmed' || !s.confirmed_at) return false
    const t = new Date(s.confirmed_at).getTime()
    return t >= a && t <= b
  })
  const salesTotal = confirmedInPeriod.reduce((acc, s) => round2(acc + s.total), 0)
  const promoTotal = confirmedInPeriod.reduce((acc, s) => round2(acc + s.promotion_discount), 0)

  const receivables = db.sales
    .filter((s) => s.organization_id === orgId && s.status === 'confirmed' && s.payment_status !== 'paid')
    .reduce((acc, s) => round2(acc + (s.total - s.paid_amount)), 0)
  const payables = db.purchase_orders
    .filter((p) => p.organization_id === orgId && p.status === 'received' && p.payment_status !== 'paid')
    .reduce((acc, p) => round2(acc + (p.total - p.paid_amount)), 0)

  const groups = new Map<string, { revenue: number; cost: number }>()
  for (const s of confirmedInPeriod) {
    const ratio = s.total + s.promotion_discount > 0 ? s.total / (s.total + s.promotion_discount) : 0
    for (const i of db.sale_items) {
      if (i.sale_id !== s.id) continue
      const v = db.product_variants.find((x) => x.id === i.variant_id)
      const p = v ? db.products.find((x) => x.id === v.product_id) : undefined
      const type = p?.item_type ?? 'product'
      const g = groups.get(type) ?? { revenue: 0, cost: 0 }
      g.revenue += i.subtotal * ratio
      g.cost = round2(g.cost + round2(i.quantity * i.unit_cost))
      groups.set(type, g)
    }
  }
  const profitability = [...groups.entries()]
    .sort(([x], [y]) => (x < y ? -1 : 1))
    .map(([item_type, g]) => ({
      item_type,
      gross_revenue: round2(g.revenue),
      total_cost: g.cost,
      gross_profit: round2(round2(g.revenue) - g.cost),
    }))

  return {
    period_start: start.toISOString(),
    period_end: end.toISOString(),
    total_income: income,
    total_expense: expense,
    net_cashflow: round2(income - expense),
    sales_total: salesTotal,
    promotion_discount_total: promoTotal,
    accounts_receivable: receivables,
    accounts_payable: payables,
    profitability_by_type: profitability,
  }
}
