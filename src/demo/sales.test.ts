import { beforeEach, describe, expect, it } from 'vitest'
import {
  cancelSale,
  confirmSale,
  createSaleWithItems,
  getSaleReceipt,
  listDispatchOrders,
  recordSalePayment,
  setSaleItems,
  setSalePromotion,
  updateSaleDraft,
} from './rules'
import { updateRow } from './rules/crud'
import { getDb } from './store'
import { customer, errorOf, orgId, setup, stockQty, variantByName, warehouse } from './test-helpers'

beforeEach(() => {
  setup('owner')
})

const m = (n: number) => Math.round(n * 100) / 100
const bc = () => warehouse('BC')
const base = () => ({ orgId: orgId(), warehouseId: bc().id })

describe('ventas', () => {
  it('numeración: la siguiente venta es V-<último+1> y no se salta números ni siquiera tras un error', () => {
    const last = getDb().sale_counters[0].last_value
    const v = variantByName('Sal refinada')
    const c = customer('wholesale')
    const a = createSaleWithItems({ ...base(), customerId: c.id, items: [{ variant_id: v.id, quantity: 1 }] })
    expect(a.sale_number).toBe(`V-${String(last + 1).padStart(6, '0')}`)

    const bad = errorOf(() => createSaleWithItems({ ...base(), customerId: c.id, items: [{ variant_id: v.id, quantity: 0 }] }))
    expect(bad).toBe('La cantidad de cada línea debe ser mayor a 0')

    const b = createSaleWithItems({ ...base(), customerId: c.id, items: [{ variant_id: v.id, quantity: 1 }], status: 'draft' })
    expect(b.sale_number).toBe(`V-${String(last + 2).padStart(6, '0')}`)
    expect(getDb().sale_counters[0].last_value).toBe(last + 2)
  })

  it('confirmada al crear: descuenta stock, crea movimientos e ingreso en finanzas', () => {
    const v = variantByName('Arroz blanco', 'Bolsa 5 lb')
    const c = customer('wholesale')
    const before = stockQty(bc(), v.id)
    const res = createSaleWithItems({ ...base(), customerId: c.id, items: [{ variant_id: v.id, quantity: 10 }], paymentMethod: 'transfer' })
    expect(res.status).toBe('confirmed')
    expect(res.total).toBe(Math.round(10 * v.wholesale_price * 100) / 100)
    expect(stockQty(bc(), v.id)).toBe(before - 10)

    const mov = getDb().stock_movements.at(-1)
    expect(mov).toMatchObject({ movement_type: 'out', quantity: 10, reference_type: 'sale', reference_id: res.sale_id, reason: `Venta ${res.sale_number}` })
    const fm = getDb().financial_movements.filter((m) => m.reference_id === res.sale_id)
    expect(fm).toHaveLength(1)
    expect(fm[0]).toMatchObject({ movement_type: 'income', category: 'ventas', amount: res.total, payment_method: 'transfer' })
    expect(getDb().sale_items.filter((i) => i.sale_id === res.sale_id)[0].stock_qty).toBe(10)
  })

  it('borrador → confirmar descuenta; anular repone exactamente y revierte lo cobrado', () => {
    const v = variantByName('Arroz blanco', 'Bolsa 5 lb')
    const c = customer('wholesale')
    const before = stockQty(bc(), v.id)
    const draft = createSaleWithItems({ ...base(), customerId: c.id, items: [{ variant_id: v.id, quantity: 6 }], status: 'draft' })
    expect(stockQty(bc(), v.id)).toBe(before)
    expect(getDb().financial_movements.some((m) => m.reference_id === draft.sale_id)).toBe(false)

    const confirmed = confirmSale(draft.sale_id)
    expect(confirmed.status).toBe('confirmed')
    expect(stockQty(bc(), v.id)).toBe(before - 6)
    expect(errorOf(() => confirmSale(draft.sale_id))).toBe('Solo se pueden confirmar ventas en borrador')

    const cancelled = cancelSale(draft.sale_id, 'Error de captura')
    expect(cancelled).toMatchObject({ sale_number: draft.sale_number, stock_restored: true })
    expect(stockQty(bc(), v.id)).toBe(before)
    const sale = getDb().sales.find((s) => s.id === draft.sale_id)
    expect(sale).toMatchObject({ status: 'cancelled', cancellation_reason: 'Error de captura' })
    expect(getDb().sale_items.filter((i) => i.sale_id === draft.sale_id).every((i) => i.stock_qty === 0)).toBe(true)

    const fm = getDb().financial_movements.filter((m) => m.reference_id === draft.sale_id)
    expect(fm.map((m) => `${m.movement_type}:${m.category}`)).toEqual(['income:ventas', 'expense:anulacion_venta'])
    expect(fm[0].amount).toBe(fm[1].amount)
    expect(errorOf(() => cancelSale(draft.sale_id))).toBe('La venta ya está anulada')
  })

  it('anular un borrador no repone stock', () => {
    const v = variantByName('Sal refinada')
    const draft = createSaleWithItems({ ...base(), customerId: customer('wholesale').id, items: [{ variant_id: v.id, quantity: 2 }], status: 'draft' })
    expect(cancelSale(draft.sale_id).stock_restored).toBe(false)
  })

  it('stock insuficiente al confirmar: falla con el mismo mensaje y no deja nada a medias', () => {
    const v = variantByName('Sal refinada')
    const available = stockQty(bc(), v.id)
    const counter = getDb().sale_counters[0].last_value
    const sales = getDb().sales.length
    const msg = errorOf(() =>
      createSaleWithItems({ ...base(), customerId: customer('wholesale').id, items: [{ variant_id: v.id, quantity: available + 5 }] }),
    )
    expect(msg).toBe(`Stock insuficiente en bodega (disponible: ${available.toFixed(3)}, solicitado: ${available + 5})`)
    expect(getDb().sales).toHaveLength(sales)
    expect(getDb().sale_counters[0].last_value).toBe(counter)
    expect(stockQty(bc(), v.id)).toBe(available)
  })

  it('bodega o cliente inactivos y servicios sin stock', () => {
    const v = variantByName('Sal refinada')
    const c = customer('wholesale')
    updateRow('warehouses', warehouse('Z4').id, { is_active: false })
    expect(errorOf(() => createSaleWithItems({ ...base(), warehouseId: warehouse('Z4').id, customerId: c.id, items: [{ variant_id: v.id, quantity: 1 }] }))).toBe(
      'Bodega no válida o inactiva',
    )
    updateRow('customers', c.id, { is_active: false })
    expect(errorOf(() => createSaleWithItems({ ...base(), customerId: c.id, items: [{ variant_id: v.id, quantity: 1 }] }))).toBe('Cliente no válido o inactivo')

    const flete = variantByName('Flete a domicilio')
    const before = getDb().stock_movements.length
    const ok = createSaleWithItems({ ...base(), customerId: customer('retail').id, items: [{ variant_id: flete.id, quantity: 1 }] })
    expect(ok.total).toBe(flete.price)
    expect(getDb().stock_movements).toHaveLength(before)
  })

  it('precios por tarifa, descuentos de línea y regla del NIT en ventas grandes', () => {
    const v = variantByName('Arroz blanco', 'Quintal 100 lb')
    const wholesale = customer('wholesale')
    const retail = customer('retail')
    const w = createSaleWithItems({ ...base(), customerId: wholesale.id, items: [{ variant_id: v.id, quantity: 2, discount: 10 }], status: 'draft' })
    expect(w.total).toBe(m(2 * v.wholesale_price - 10))
    const r = createSaleWithItems({ ...base(), customerId: retail.id, items: [{ variant_id: v.id, quantity: 1 }], status: 'draft' })
    expect(r.total).toBe(v.price)

    const cf = customer('retail', false)
    expect(errorOf(() => createSaleWithItems({ ...base(), customerId: cf.id, items: [{ variant_id: v.id, quantity: 11 }], status: 'draft' }))).toBe(
      'Las ventas mayores a Q2,500.00 requieren un NIT válido en el cliente (no CF)',
    )
    expect(errorOf(() => createSaleWithItems({ ...base(), customerId: wholesale.id, items: [{ variant_id: v.id, quantity: 1, discount: 99999 }], status: 'draft' }))).toBe(
      'El descuento no puede superar el subtotal de la línea',
    )
    expect(errorOf(() => createSaleWithItems({ ...base(), customerId: wholesale.id, items: [{ variant_id: v.id, quantity: 1, unit_price: 1.234 }], status: 'draft' }))).toBe(
      'El precio unitario admite como máximo 2 decimales',
    )
  })

  it('crédito: pendiente con saldo; cobros parciales y total actualizan paid_amount, saldo y finanzas', () => {
    const v = variantByName('Arroz blanco', 'Bolsa 5 lb')
    const res = createSaleWithItems({ ...base(), customerId: customer('wholesale').id, items: [{ variant_id: v.id, quantity: 20 }], paymentMethod: 'credit' })
    const sale = () => getDb().sales.find((s) => s.id === res.sale_id)!
    expect(sale()).toMatchObject({ payment_status: 'pending', paid_amount: 0 })
    expect(getDb().financial_movements.some((m) => m.reference_id === res.sale_id)).toBe(false)

    const p1 = recordSalePayment({ saleId: res.sale_id, amount: 50 })
    expect(p1).toMatchObject({ paid_amount: 50, remaining_balance: res.total - 50, payment_status: 'partial' })
    const p2 = recordSalePayment({ saleId: res.sale_id, amount: res.total - 50, paymentMethod: 'cash', notes: 'Saldo' })
    expect(p2).toMatchObject({ paid_amount: res.total, remaining_balance: 0, payment_status: 'paid' })
    expect(sale()).toMatchObject({ payment_status: 'paid', paid_amount: res.total })

    const fm = getDb().financial_movements.filter((m) => m.reference_id === res.sale_id)
    expect(fm.map((m) => m.category)).toEqual(['cobro_credito', 'cobro_credito'])
    expect(fm.reduce((a, m) => a + m.amount, 0)).toBeCloseTo(res.total, 2)
    expect(errorOf(() => recordSalePayment({ saleId: res.sale_id, amount: 1 }))).toBe('Esta venta ya está pagada en su totalidad')
  })

  it('cobros: validaciones', () => {
    const v = variantByName('Arroz blanco', 'Bolsa 5 lb')
    const res = createSaleWithItems({ ...base(), customerId: customer('wholesale').id, items: [{ variant_id: v.id, quantity: 20 }], paymentMethod: 'credit' })
    expect(errorOf(() => recordSalePayment({ saleId: res.sale_id, amount: 0 }))).toBe('El monto del abono debe ser mayor a 0')
    expect(errorOf(() => recordSalePayment({ saleId: res.sale_id, amount: 1.234 }))).toBe('El monto del abono admite como máximo 2 decimales')
    expect(errorOf(() => recordSalePayment({ saleId: res.sale_id, amount: res.total + 1 }))).toBe('El abono supera el saldo pendiente de la venta')
    expect(errorOf(() => recordSalePayment({ saleId: res.sale_id, amount: 5, paymentMethod: 'credit' }))).toBe('Método de pago inválido')
    const draft = createSaleWithItems({ ...base(), customerId: customer('wholesale').id, items: [{ variant_id: v.id, quantity: 1 }], status: 'draft', paymentMethod: 'credit' })
    expect(errorOf(() => recordSalePayment({ saleId: draft.sale_id, amount: 5 }))).toBe('Solo se pueden registrar abonos sobre ventas confirmadas')
  })

  it('pago parcial al crear exige monto coherente', () => {
    const v = variantByName('Arroz blanco', 'Bolsa 5 lb')
    const mk = (over: object) =>
      createSaleWithItems({ ...base(), customerId: customer('wholesale').id, items: [{ variant_id: v.id, quantity: 10 }], status: 'draft', ...over })
    expect(errorOf(() => mk({ paymentStatus: 'partial' }))).toBe('Indica el monto pagado de un pago parcial')
    expect(errorOf(() => mk({ paymentStatus: 'partial', paidAmount: 100000 }))).toBe('El pago parcial debe ser mayor a 0 y menor al total')
    expect(errorOf(() => mk({ paymentStatus: 'pending', paidAmount: 5 }))).toBe('Una venta pendiente de pago no puede tener monto pagado')
    const ok = mk({ paymentStatus: 'partial', paidAmount: 40 })
    expect(getDb().sales.find((s) => s.id === ok.sale_id)).toMatchObject({ payment_status: 'partial', paid_amount: 40 })
  })

  it('editar borrador: líneas, cabecera y cambio de tarifa recalculan totales', () => {
    const v = variantByName('Arroz blanco', 'Bolsa 5 lb')
    const w = customer('wholesale')
    const r = customer('retail')
    const d = createSaleWithItems({ ...base(), customerId: w.id, items: [{ variant_id: v.id, quantity: 4 }], status: 'draft' })
    const set = setSaleItems(d.sale_id, [{ variant_id: v.id, quantity: 5 }])
    expect(set.total).toBe(m(5 * v.wholesale_price))
    const upd = updateSaleDraft({ saleId: d.sale_id, customerId: r.id, warehouseId: bc().id, paymentMethod: 'cash' })
    expect(upd.total).toBe(m(5 * v.price))
    expect(getDb().sales.find((s) => s.id === d.sale_id)).toMatchObject({ price_tier: 'retail', billing_name: r.name, paid_amount: m(5 * v.price) })
    expect(errorOf(() => setSaleItems(d.sale_id, []))).toBe('La venta debe incluir al menos un producto o servicio')
    confirmSale(d.sale_id)
    expect(errorOf(() => setSaleItems(d.sale_id, [{ variant_id: v.id, quantity: 1 }]))).toBe('Solo se pueden editar ventas en borrador')
  })

  it('promociones: aplican descuento, cuentan un uso al confirmar y lo devuelven al anular', () => {
    const promo = getDb().promotions.find((p) => p.code === 'Q50')!
    const v = variantByName('Arroz blanco', 'Quintal 100 lb')
    const c = customer('wholesale')
    const d = createSaleWithItems({ ...base(), customerId: c.id, items: [{ variant_id: v.id, quantity: 4 }], status: 'draft' })
    const gross = m(4 * v.wholesale_price)

    const set = setSalePromotion(d.sale_id, promo.id)
    expect(set).toMatchObject({ promotion_discount: 50, total: m(gross - 50) })
    expect(getDb().promotions.find((p) => p.id === promo.id)!.uses_count).toBe(promo.uses_count)

    confirmSale(d.sale_id)
    expect(getDb().promotions.find((p) => p.id === promo.id)!.uses_count).toBe(promo.uses_count + 1)
    cancelSale(d.sale_id)
    expect(getDb().promotions.find((p) => p.id === promo.id)!.uses_count).toBe(promo.uses_count)

    const small = createSaleWithItems({ ...base(), customerId: c.id, items: [{ variant_id: variantByName('Sal refinada').id, quantity: 2 }], status: 'draft' })
    expect(errorOf(() => setSalePromotion(small.sale_id, promo.id))).toBe('La compra no alcanza el monto mínimo de la promoción (Q600.00)')
    const retailOnly = getDb().promotions.find((p) => p.code === 'MAYOREO5')!
    const retailDraft = createSaleWithItems({ ...base(), customerId: customer('retail').id, items: [{ variant_id: v.id, quantity: 8 }], status: 'draft' })
    expect(errorOf(() => setSalePromotion(retailDraft.sale_id, retailOnly.id))).toBe('La promoción no aplica a clientes de tipo retail')
    const off = getDb().promotions.find((p) => !p.is_active)!
    expect(errorOf(() => setSalePromotion(d.sale_id, off.id))).toBe('Solo se pueden editar ventas en borrador')
    expect(errorOf(() => setSalePromotion(retailDraft.sale_id, off.id))).toBe('La promoción no está activa')
    expect(setSalePromotion(retailDraft.sale_id, null).promotion_discount).toBe(0)
  })

  it('recibo: forma esperada, fechas locales sin zona y borrador sin recibo', () => {
    const v = variantByName('Arroz blanco', 'Bolsa 5 lb')
    const res = createSaleWithItems({ ...base(), customerId: customer('wholesale').id, items: [{ variant_id: v.id, quantity: 3 }], paymentMethod: 'credit' })
    const r = getSaleReceipt(res.sale_id)
    expect(r.receipt_number).toBe(res.sale_number)
    expect(r.organization).toMatchObject({ name: 'Distribuidora Andina', currency: 'GTQ', timezone: 'America/Guatemala' })
    expect(r.sale).toMatchObject({ status: 'confirmed', total: res.total, paid_amount: 0, balance: res.total, cancelled_at: null })
    expect(r.sale.confirmed_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/)
    expect(r.items).toEqual([
      { product_name: 'Arroz blanco', variant_name: 'Bolsa 5 lb', sku: v.sku, quantity: 3, unit_price: v.wholesale_price, discount: 0, line_total: m(3 * v.wholesale_price) },
    ])
    expect(r.customer?.nit).toBeTruthy()

    const draft = createSaleWithItems({ ...base(), customerId: customer('wholesale').id, items: [{ variant_id: v.id, quantity: 1 }], status: 'draft' })
    expect(errorOf(() => getSaleReceipt(draft.sale_id))).toBe('Una venta en borrador no tiene recibo; confírmala primero')
  })

  it('despacho: sin montos, más recientes primero y con filtros', () => {
    const v = variantByName('Arroz blanco', 'Bolsa 5 lb')
    const res = createSaleWithItems({ ...base(), customerId: customer('wholesale').id, items: [{ variant_id: v.id, quantity: 3 }] })
    const list = listDispatchOrders({ orgId: orgId(), status: 'confirmed' })
    expect(list[0].sale_id).toBe(res.sale_id)
    expect(list[0].items[0]).toMatchObject({ product_name: 'Arroz blanco', quantity: 3, item_type: 'product' })
    expect(JSON.stringify(list[0])).not.toContain('total')
    for (let i = 1; i < list.length; i++) expect(list[i - 1].order_date >= list[i].order_date).toBe(true)
    expect(list.every((o) => o.status === 'confirmed')).toBe(true)

    expect(listDispatchOrders({ orgId: orgId(), status: 'confirmed', limit: 5 })).toHaveLength(5)
    expect(listDispatchOrders({ orgId: orgId(), warehouseId: warehouse('Z4').id }).every((o) => o.warehouse_id === warehouse('Z4').id)).toBe(true)
    expect(errorOf(() => listDispatchOrders({ orgId: orgId(), limit: 0 }))).toBe('El límite debe estar entre 1 y 200')
    expect(errorOf(() => listDispatchOrders({ orgId: orgId(), from: '2030-02-01', to: '2030-01-01' }))).toBe(
      'La fecha de inicio no puede ser posterior a la fecha de fin',
    )
  })
})
