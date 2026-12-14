import { beforeEach, describe, expect, it } from 'vitest'
import {
  cancelPurchaseOrder,
  createPurchaseOrder,
  createSaleWithItems,
  receivePurchaseOrder,
  recordPurchasePayment,
  setPurchaseItems,
  updatePurchaseDraft,
} from './rules'
import { getDb } from './store'
import { customer, errorOf, orgId, setup, stockQty, variantByName, warehouse } from './test-helpers'

beforeEach(() => {
  setup('owner')
})

const m = (n: number) => Math.round(n * 100) / 100
const supplierId = () => getDb().suppliers[0].id
const bc = () => warehouse('BC')
const base = () => ({ orgId: orgId(), supplierId: supplierId(), warehouseId: bc().id })
const variant = () => variantByName('Arroz blanco', 'Bolsa 5 lb')
const order = (id: string) => getDb().purchase_orders.find((p) => p.id === id)!

describe('compras', () => {
  it('numeración OC- continua', () => {
    const last = getDb().purchase_counters[0].last_value
    const a = createPurchaseOrder({ ...base(), items: [{ variant_id: variant().id, quantity: 1 }], status: 'draft' })
    const b = createPurchaseOrder({ ...base(), items: [{ variant_id: variant().id, quantity: 1 }], status: 'draft' })
    expect(a.po_number).toBe(`OC-${String(last + 1).padStart(6, '0')}`)
    expect(b.po_number).toBe(`OC-${String(last + 2).padStart(6, '0')}`)
  })

  it('recibir una compra suma stock, actualiza el costo y registra el egreso', () => {
    const v = variant()
    const before = stockQty(bc(), v.id)
    const res = createPurchaseOrder({ ...base(), items: [{ variant_id: v.id, quantity: 50, unit_cost: 11.5 }], paymentMethod: 'card' })
    expect(res).toMatchObject({ status: 'received', total: 575 })
    expect(stockQty(bc(), v.id)).toBe(before + 50)
    expect(getDb().product_variants.find((x) => x.id === v.id)!.cost).toBe(11.5)
    const item = getDb().purchase_order_items.find((i) => i.purchase_order_id === res.purchase_order_id)!
    expect(item).toMatchObject({ stock_qty: 50, previous_cost: v.cost })
    const fm = getDb().financial_movements.filter((x) => x.reference_id === res.purchase_order_id)
    expect(fm).toHaveLength(1)
    expect(fm[0]).toMatchObject({ movement_type: 'expense', category: 'compras_inventario', amount: 575, payment_method: 'card' })
    expect(getDb().stock_movements.at(-1)).toMatchObject({ movement_type: 'in', reference_type: 'purchase_order', reason: `Compra ${res.po_number}` })
  })

  it('borrador: editar líneas y cabecera, luego recibir (sin actualizar costo)', () => {
    const v = variant()
    const before = stockQty(bc(), v.id)
    const d = createPurchaseOrder({ ...base(), items: [{ variant_id: v.id, quantity: 5 }], status: 'draft', paymentMethod: 'credit' })
    expect(stockQty(bc(), v.id)).toBe(before)
    expect(order(d.purchase_order_id)).toMatchObject({ payment_status: 'pending', paid_amount: 0, total: m(5 * v.cost) })

    const set = setPurchaseItems(d.purchase_order_id, [{ variant_id: v.id, quantity: 20, unit_cost: 10 }])
    expect(set.total).toBe(200)
    const upd = updatePurchaseDraft({
      poId: d.purchase_order_id,
      supplierId: getDb().suppliers[1].id,
      warehouseId: warehouse('Z4').id,
      paymentMethod: 'credit',
      notes: 'Urgente',
    })
    expect(upd.total).toBe(200)

    const rec = receivePurchaseOrder(d.purchase_order_id, false)
    expect(rec).toMatchObject({ status: 'received', total: 200, paid_amount: 0 })
    expect(stockQty(warehouse('Z4'), v.id)).toBeGreaterThanOrEqual(20)
    expect(getDb().product_variants.find((x) => x.id === v.id)!.cost).toBe(v.cost)
    expect(getDb().financial_movements.some((x) => x.reference_id === d.purchase_order_id)).toBe(false)
    expect(errorOf(() => receivePurchaseOrder(d.purchase_order_id))).toBe('Solo se pueden recibir compras en borrador')
    expect(errorOf(() => setPurchaseItems(d.purchase_order_id, [{ variant_id: v.id, quantity: 1 }]))).toBe('Solo se pueden editar compras en borrador')
  })

  it('saldos con el proveedor: pagos parciales y total', () => {
    const v = variant()
    const res = createPurchaseOrder({ ...base(), items: [{ variant_id: v.id, quantity: 10, unit_cost: 20 }], paymentMethod: 'credit' })
    expect(order(res.purchase_order_id)).toMatchObject({ total: 200, paid_amount: 0, payment_status: 'pending' })

    const p1 = recordPurchasePayment({ poId: res.purchase_order_id, amount: 80 })
    expect(p1).toMatchObject({ paid_amount: 80, remaining_balance: 120, payment_status: 'partial' })
    const p2 = recordPurchasePayment({ poId: res.purchase_order_id, amount: 120, paymentMethod: 'cash' })
    expect(p2).toMatchObject({ paid_amount: 200, remaining_balance: 0, payment_status: 'paid' })
    const fm = getDb().financial_movements.filter((x) => x.reference_id === res.purchase_order_id)
    expect(fm.map((x) => `${x.movement_type}:${x.category}:${x.amount}`)).toEqual(['expense:pago_proveedor:80', 'expense:pago_proveedor:120'])
    expect(errorOf(() => recordPurchasePayment({ poId: res.purchase_order_id, amount: 1 }))).toBe('Esta compra ya está pagada en su totalidad')
  })

  it('pagos: validaciones', () => {
    const v = variant()
    const res = createPurchaseOrder({ ...base(), items: [{ variant_id: v.id, quantity: 10, unit_cost: 20 }], paymentMethod: 'credit' })
    expect(errorOf(() => recordPurchasePayment({ poId: res.purchase_order_id, amount: 0 }))).toBe('El monto del pago debe ser mayor a 0')
    expect(errorOf(() => recordPurchasePayment({ poId: res.purchase_order_id, amount: 201 }))).toBe('El pago supera el saldo pendiente de la compra')
    const draft = createPurchaseOrder({ ...base(), items: [{ variant_id: v.id, quantity: 1 }], status: 'draft' })
    expect(errorOf(() => recordPurchasePayment({ poId: draft.purchase_order_id, amount: 1 }))).toBe('Solo se pueden registrar pagos sobre compras recibidas')
  })

  it('anular una compra recibida retira el stock, revierte el egreso y devuelve el costo', () => {
    const v = variant()
    const before = stockQty(bc(), v.id)
    const res = createPurchaseOrder({ ...base(), items: [{ variant_id: v.id, quantity: 40, unit_cost: 9 }] })
    expect(stockQty(bc(), v.id)).toBe(before + 40)
    const out = cancelPurchaseOrder(res.purchase_order_id, 'Pedido duplicado')
    expect(out).toMatchObject({ po_number: res.po_number, stock_reverted: true })
    expect(stockQty(bc(), v.id)).toBe(before)
    expect(getDb().product_variants.find((x) => x.id === v.id)!.cost).toBe(v.cost)
    expect(order(res.purchase_order_id)).toMatchObject({ status: 'cancelled', cancellation_reason: 'Pedido duplicado' })
    const fm = getDb().financial_movements.filter((x) => x.reference_id === res.purchase_order_id)
    expect(fm.map((x) => `${x.movement_type}:${x.category}`)).toEqual(['expense:compras_inventario', 'income:anulacion_compra'])
    expect(errorOf(() => cancelPurchaseOrder(res.purchase_order_id))).toBe('La orden de compra ya está anulada')
  })

  it('no se puede anular si el stock ya no alcanza', () => {
    const v = variantByName('Sal refinada')
    const res = createPurchaseOrder({ ...base(), items: [{ variant_id: v.id, quantity: 10, unit_cost: 2 }], updateCost: false })
    const stock = stockQty(bc(), v.id)
    createSaleWithItems({ orgId: orgId(), warehouseId: bc().id, customerId: customer('wholesale').id, items: [{ variant_id: v.id, quantity: stock - 4 }] })
    const msg = errorOf(() => cancelPurchaseOrder(res.purchase_order_id))
    expect(msg).toBe(
      `No se puede anular la compra ${res.po_number}: el stock de Sal refinada (Bolsa 1 kg) ya no alcanza (disponible: 4.000, a retirar: 10.000)`,
    )
    expect(order(res.purchase_order_id).status).toBe('received')
  })

  it('anular un borrador no toca el stock', () => {
    const d = createPurchaseOrder({ ...base(), items: [{ variant_id: variant().id, quantity: 3 }], status: 'draft' })
    expect(cancelPurchaseOrder(d.purchase_order_id).stock_reverted).toBe(false)
  })

  it('validaciones de líneas y proveedor', () => {
    const v = variant()
    expect(errorOf(() => createPurchaseOrder({ ...base(), items: [] }))).toBe('La compra debe incluir al menos un producto o servicio')
    expect(errorOf(() => createPurchaseOrder({ ...base(), items: [{ variant_id: v.id, quantity: 1 }, { variant_id: v.id, quantity: 2 }] }))).toBe(
      'Cada variante solo puede aparecer una vez en la compra',
    )
    expect(errorOf(() => createPurchaseOrder({ ...base(), supplierId: crypto.randomUUID(), items: [{ variant_id: v.id, quantity: 1 }] }))).toBe(
      'Proveedor no válido o inactivo',
    )
    expect(errorOf(() => createPurchaseOrder({ ...base(), items: [{ variant_id: v.id, quantity: 1, unit_cost: -1 }] }))).toBe(
      'El costo unitario no puede ser negativo',
    )
    expect(errorOf(() => createPurchaseOrder({ ...base(), items: [{ variant_id: v.id, quantity: 1 }], paymentMethod: 'bitcoin' as 'cash' }))).toBe('Método de pago inválido')
  })
})
