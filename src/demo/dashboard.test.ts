import { beforeEach, describe, expect, it } from 'vitest'
import { cancelSale, createSaleWithItems, getFinancialDashboard, getOperationalDashboard, setStockMinLevel } from './rules'
import { getDb } from './store'
import { customer, errorOf, orgId, setup, stockQty, variantByName, warehouse } from './test-helpers'
import { setRole } from './session'
import { startOfDay } from './rules/time'

beforeEach(() => {
  setup('owner')
})

const m = (n: number) => Math.round(n * 100) / 100

describe('dashboard operativo', () => {
  it('cuenta lo de hoy, los borradores y las promociones vigentes', () => {
    const db = getDb()
    const todayStart = startOfDay(new Date(), 'America/Guatemala').getTime()
    const today = db.sales.filter((s) => s.status === 'confirmed' && new Date(s.confirmed_at as string).getTime() >= todayStart)
    const res = getOperationalDashboard({ orgId: orgId() })
    expect(res.today_confirmed_sales_count).toBe(today.length)
    expect(res.today_confirmed_sales_total).toBe(m(today.reduce((a, s) => a + s.total, 0)))
    expect(res.pending_draft_sales_count).toBe(db.sales.filter((s) => s.status === 'draft').length)
    const now = Date.now()
    expect(res.active_promotions_count).toBe(
      db.promotions.filter(
        (p) => p.is_active && new Date(p.starts_at).getTime() <= now && (!p.ends_at || new Date(p.ends_at).getTime() > now) && (p.max_uses === null || p.uses_count < p.max_uses),
      ).length,
    )
  })

  it('una venta nueva suma al total de hoy y anularla lo resta', () => {
    const before = getOperationalDashboard({ orgId: orgId() })
    const v = variantByName('Arroz blanco', 'Bolsa 5 lb')
    const sale = createSaleWithItems({ orgId: orgId(), warehouseId: warehouse('BC').id, customerId: customer('wholesale').id, items: [{ variant_id: v.id, quantity: 4 }] })
    const after = getOperationalDashboard({ orgId: orgId() })
    expect(after.today_confirmed_sales_count).toBe(before.today_confirmed_sales_count + 1)
    expect(after.today_confirmed_sales_total).toBe(m((before.today_confirmed_sales_total as number) + sale.total))
    cancelSale(sale.sale_id)
    expect(getOperationalDashboard({ orgId: orgId() }).today_confirmed_sales_count).toBe(before.today_confirmed_sales_count)
  })

  it('stock bajo: solo con mínimo y ordenado por faltante', () => {
    const wh = warehouse('BC')
    const a = variantByName('Sal refinada')
    const b = variantByName('Cloro')
    setStockMinLevel({ orgId: orgId(), warehouseId: wh.id, variantId: a.id, minStock: stockQty(wh, a.id) + 50 })
    setStockMinLevel({ orgId: orgId(), warehouseId: wh.id, variantId: b.id, minStock: stockQty(wh, b.id) + 5 })
    const low = getOperationalDashboard({ orgId: orgId() }).low_stock_items
    expect(low.length).toBeGreaterThanOrEqual(2)
    expect(low.every((l) => l.min_stock > 0 && l.quantity <= l.min_stock && l.shortfall === m(l.min_stock - l.quantity))).toBe(true)
    for (let i = 1; i < low.length; i++) expect(low[i - 1].shortfall).toBeGreaterThanOrEqual(low[i].shortfall)
    expect(low.find((l) => l.variant_id === a.id)).toMatchObject({ product_name: 'Sal refinada', warehouse_name: 'Bodega central', shortfall: 50 })
  })

  it('más vendidos: suma unidades de ventas confirmadas del periodo, máximo 10', () => {
    const res = getOperationalDashboard({ orgId: orgId(), days: 30 })
    expect(res.top_selling_items.length).toBeLessThanOrEqual(10)
    const since = Date.now() - 30 * 86_400_000
    const db = getDb()
    const units = new Map<string, number>()
    for (const s of db.sales) {
      if (s.status !== 'confirmed' || new Date(s.confirmed_at as string).getTime() < since) continue
      for (const i of db.sale_items) if (i.sale_id === s.id) units.set(i.variant_id, (units.get(i.variant_id) ?? 0) + i.quantity)
    }
    const best = Math.max(...units.values())
    expect(res.top_selling_items[0].total_units).toBe(best)
    for (const t of res.top_selling_items) expect(t.total_units).toBe(units.get(t.variant_id))
    expect(errorOf(() => getOperationalDashboard({ orgId: orgId(), days: 0 }))).toBe('El periodo debe estar entre 1 y 366 días')
    expect(errorOf(() => getOperationalDashboard({ orgId: orgId(), days: 367 }))).toBe('El periodo debe estar entre 1 y 366 días')
  })

  it('staff no recibe el monto vendido hoy', () => {
    setRole('staff')
    const res = getOperationalDashboard({ orgId: orgId() })
    expect('today_confirmed_sales_total' in res).toBe(false)
    expect(res.today_confirmed_sales_count).toBeGreaterThanOrEqual(0)
    setRole('admin')
    expect('today_confirmed_sales_total' in getOperationalDashboard({ orgId: orgId() })).toBe(true)
  })
})

describe('dashboard financiero', () => {
  const wide = () => ({ orgId: orgId(), startDate: '2000-01-01T00:00:00Z', endDate: new Date(Date.now() + 1000).toISOString() })

  it('ingresos, egresos, ventas y flujo salen de los movimientos y ventas', () => {
    const db = getDb()
    const res = getFinancialDashboard(wide())
    const income = db.financial_movements.filter((x) => x.movement_type === 'income').reduce((a, x) => a + x.amount, 0)
    const expense = db.financial_movements.filter((x) => x.movement_type === 'expense').reduce((a, x) => a + x.amount, 0)
    expect(res.total_income).toBe(m(income))
    expect(res.total_expense).toBe(m(expense))
    expect(res.net_cashflow).toBe(m(income - expense))
    const confirmed = db.sales.filter((s) => s.status === 'confirmed')
    expect(res.sales_total).toBe(m(confirmed.reduce((a, s) => a + s.total, 0)))
    expect(res.promotion_discount_total).toBe(m(confirmed.reduce((a, s) => a + s.promotion_discount, 0)))
  })

  it('cuentas por cobrar y por pagar = saldos de ventas y compras abiertas', () => {
    const db = getDb()
    const res = getFinancialDashboard(wide())
    const receivable = db.sales.filter((s) => s.status === 'confirmed' && s.payment_status !== 'paid').reduce((a, s) => a + (s.total - s.paid_amount), 0)
    const payable = db.purchase_orders.filter((p) => p.status === 'received' && p.payment_status !== 'paid').reduce((a, p) => a + (p.total - p.paid_amount), 0)
    expect(res.accounts_receivable).toBe(m(receivable))
    expect(res.accounts_payable).toBe(m(payable))
    expect(res.accounts_receivable).toBeGreaterThan(0)
  })

  it('un periodo acotado solo incluye lo de ese periodo', () => {
    const from = new Date(Date.now() - 7 * 86_400_000).toISOString()
    const narrow = getFinancialDashboard({ orgId: orgId(), startDate: from, endDate: new Date().toISOString() })
    const all = getFinancialDashboard(wide())
    expect(narrow.total_income).toBeLessThan(all.total_income)
    const db = getDb()
    const inRange = db.financial_movements.filter((x) => x.movement_type === 'income' && x.movement_date >= from)
    expect(narrow.total_income).toBe(m(inRange.reduce((a, x) => a + x.amount, 0)))
    expect(errorOf(() => getFinancialDashboard({ orgId: orgId(), startDate: '2030-02-01T00:00:00Z', endDate: '2030-01-01T00:00:00Z' }))).toBe(
      'La fecha de inicio no puede ser posterior a la fecha de fin',
    )
  })

  it('rentabilidad por tipo: ingreso, costo y utilidad', () => {
    const res = getFinancialDashboard(wide())
    const types = res.profitability_by_type.map((r) => r.item_type)
    expect(types).toContain('product')
    for (const r of res.profitability_by_type) {
      expect(r.gross_profit).toBe(m(r.gross_revenue - r.total_cost))
    }
    const revenue = res.profitability_by_type.reduce((a, r) => a + r.gross_revenue, 0)
    expect(revenue).toBeCloseTo(res.sales_total, 0)
  })

  it('sin fechas usa el mes en curso', () => {
    const res = getFinancialDashboard({ orgId: orgId() })
    expect(new Date(res.period_start).getTime()).toBeLessThanOrEqual(Date.now())
    expect(Date.now() - new Date(res.period_start).getTime()).toBeLessThan(32 * 86_400_000)
  })

  it('solo dueño y admin', () => {
    setRole('staff')
    expect(errorOf(() => getFinancialDashboard({ orgId: orgId() }))).toBe('Solo owner o admin tienen acceso a métricas financieras')
    setRole('admin')
    expect(errorOf(() => getFinancialDashboard({ orgId: orgId() }))).toBeNull()
  })
})
