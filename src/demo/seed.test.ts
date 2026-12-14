import { describe, expect, it } from 'vitest'
import { buildSeed, SEED_DAYS } from './seed'
import type { Tables } from './schema'
import { now, setClock } from './util'

const DAY = 86_400_000
const cents = (n: number) => Math.round(n * 100)

function check(db: Tables, nowMs: number) {
  // --- Stock = suma de movimientos, nunca negativo
  const expected = new Map<string, number>()
  const add = (wh: string, v: string, q: number) => expected.set(`${wh}|${v}`, (expected.get(`${wh}|${v}`) ?? 0) + q)
  for (const m of db.stock_movements) {
    if (m.movement_type === 'in') add(m.warehouse_id, m.variant_id, m.quantity)
    else if (m.movement_type === 'out') add(m.warehouse_id, m.variant_id, -m.quantity)
    else {
      add(m.warehouse_id, m.variant_id, -m.quantity)
      add(m.target_warehouse_id as string, m.variant_id, m.quantity)
    }
  }
  for (const l of db.stock_levels) {
    expect(l.quantity).toBeGreaterThanOrEqual(0)
    expect(Math.round(l.quantity * 1000)).toBe(Math.round((expected.get(`${l.warehouse_id}|${l.variant_id}`) ?? 0) * 1000))
  }

  // --- Ventas: totales, saldos y estado de pago coherentes
  for (const s of db.sales) {
    const items = db.sale_items.filter((i) => i.sale_id === s.id)
    expect(items.length).toBeGreaterThan(0)
    const base = items.reduce((a, i) => a + cents(i.subtotal), 0)
    expect(cents(s.total)).toBe(base - cents(s.promotion_discount))
    expect(cents(s.total)).toBe(cents(s.subtotal) - cents(s.discount_total))
    expect(s.paid_amount).toBeLessThanOrEqual(s.total)
    if (s.payment_status === 'paid') expect(cents(s.paid_amount)).toBe(cents(s.total))
    if (s.payment_status === 'pending') expect(s.paid_amount).toBe(0)
    if (s.payment_status === 'partial') {
      expect(s.paid_amount).toBeGreaterThan(0)
      expect(s.paid_amount).toBeLessThan(s.total)
    }
    if (s.total > 2500) expect(s.billing_nit.toUpperCase()).not.toBe('CF')
    // stock descontado solo en ventas confirmadas
    for (const i of items) {
      const v = db.product_variants.find((x) => x.id === i.variant_id)
      const p = db.products.find((x) => x.id === v?.product_id)
      const expectedQty = s.status === 'confirmed' && p?.item_type === 'product' ? i.quantity : 0
      expect(i.stock_qty).toBe(expectedQty)
    }
    // finanzas: lo cobrado de la venta (ingresos − reversos) = paid_amount si sigue confirmada, 0 si se anuló
    const fm = db.financial_movements.filter((m) => m.reference_type === 'sale' && m.reference_id === s.id)
    const net = fm.reduce((a, m) => a + (m.movement_type === 'income' ? cents(m.amount) : -cents(m.amount)), 0)
    expect(net).toBe(s.status === 'confirmed' ? cents(s.paid_amount) : 0)
    if (s.status === 'draft') expect(fm).toHaveLength(0)
  }

  // --- Compras
  for (const p of db.purchase_orders) {
    const items = db.purchase_order_items.filter((i) => i.purchase_order_id === p.id)
    expect(cents(p.total)).toBe(items.reduce((a, i) => a + cents(i.subtotal), 0))
    expect(cents(p.total)).toBe(cents(p.subtotal))
    if (p.payment_status === 'paid') expect(cents(p.paid_amount)).toBe(cents(p.total))
    if (p.payment_status === 'pending') expect(p.paid_amount).toBe(0)
    const fm = db.financial_movements.filter((m) => m.reference_type === 'purchase_order' && m.reference_id === p.id)
    const net = fm.reduce((a, m) => a + (m.movement_type === 'expense' ? cents(m.amount) : -cents(m.amount)), 0)
    expect(net).toBe(p.status === 'received' ? cents(p.paid_amount) : 0)
  }

  // --- Numeración continua, sin huecos ni repetidos
  const saleNums = db.sales.map((s) => Number(s.sale_number.slice(2))).sort((a, b) => a - b)
  expect(saleNums).toEqual(saleNums.map((_, i) => i + 1))
  expect(db.sale_counters[0].last_value).toBe(db.sales.length)
  expect(db.sales.every((s) => /^V-\d{6}$/.test(s.sale_number))).toBe(true)
  const poNums = db.purchase_orders.map((p) => Number(p.po_number.slice(3))).sort((a, b) => a - b)
  expect(poNums).toEqual(poNums.map((_, i) => i + 1))
  expect(db.purchase_counters[0].last_value).toBe(db.purchase_orders.length)

  // --- Promociones: usos = ventas confirmadas con esa promoción
  for (const pr of db.promotions) {
    const uses = db.sales.filter((s) => s.promotion_id === pr.id && s.status === 'confirmed').length
    expect(pr.uses_count).toBe(uses)
    if (pr.max_uses !== null) expect(pr.uses_count).toBeLessThanOrEqual(pr.max_uses)
  }

  // --- Fechas relativas a hoy, nada en el futuro
  const all = [...db.sales.map((s) => s.created_at), ...db.purchase_orders.map((p) => p.created_at), ...db.financial_movements.map((m) => m.movement_date)]
  for (const d of all) expect(new Date(d).getTime()).toBeLessThanOrEqual(nowMs)
  const first = Math.min(...db.sales.map((s) => new Date(s.created_at).getTime()))
  expect(nowMs - first).toBeLessThanOrEqual((SEED_DAYS + 1) * DAY)
  expect(nowMs - first).toBeGreaterThan(40 * DAY)
}

describe('seed', () => {
  const nowMs = Date.now()
  const db = buildSeed(new Date(nowMs))

  it('crea el negocio de ejemplo con el volumen descrito', () => {
    expect(db.organizations).toHaveLength(1)
    expect(db.organizations[0].name).toBe('Distribuidora Andina')
    expect(db.memberships.map((m) => m.role).sort()).toEqual(['admin', 'owner', 'staff'])
    expect(db.warehouses).toHaveLength(2)
    expect(db.categories).toHaveLength(8)
    expect(db.brands).toHaveLength(6)
    expect(db.products.length).toBeGreaterThanOrEqual(30)
    expect(db.customers).toHaveLength(20)
    expect(db.suppliers).toHaveLength(6)
    expect(db.sales.length).toBeGreaterThanOrEqual(50)
    expect(db.purchase_orders.length).toBeGreaterThanOrEqual(12)
    expect(db.promotions.length).toBeGreaterThanOrEqual(3)
    expect(db.audit_log.length).toBeGreaterThan(100)
  })

  it('es coherente: stock = suma de movimientos, saldos = total − pagado, numeración continua', () => {
    check(db, nowMs)
  })

  it('tiene de todo: borradores, anuladas, cobros a crédito y stock bajo', () => {
    expect(db.sales.some((s) => s.status === 'draft')).toBe(true)
    expect(db.sales.some((s) => s.status === 'cancelled')).toBe(true)
    expect(db.sales.some((s) => s.status === 'confirmed' && s.payment_status !== 'paid')).toBe(true)
    expect(db.purchase_orders.some((p) => p.status === 'draft')).toBe(true)
    expect(db.financial_movements.some((m) => m.category === 'cobro_credito')).toBe(true)
    expect(db.stock_levels.some((l) => l.min_stock > 0 && l.quantity <= l.min_stock)).toBe(true)
  })

  it('se mantiene coherente con otras fechas de hoy (cualquier hora del día)', () => {
    for (const iso of ['2027-03-15T05:10:00Z', '2027-03-15T13:00:00Z', '2027-08-30T23:55:00Z']) {
      const t = new Date(iso)
      check(buildSeed(t), t.getTime())
    }
  })

  it('no deja puesto el reloj falso', () => {
    setClock(null)
    buildSeed()
    expect(Math.abs(now().getTime() - Date.now())).toBeLessThan(5_000)
  })
})
