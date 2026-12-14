import { beforeEach, describe, expect, it } from 'vitest'
import { cancelSale, createSaleWithItems, recordStockMovement, setStockMinLevel } from './rules'
import { updateRow } from './rules/crud'
import { customer, errorOf, orgId, setup, stockQty, variantByName, warehouse } from './test-helpers'
import { getDb } from './store'

beforeEach(() => {
  setup('owner')
})

const args = (over: Partial<Parameters<typeof recordStockMovement>[0]> = {}) => {
  const v = variantByName('Arroz blanco', 'Bolsa 1 lb')
  return { orgId: orgId(), warehouseId: warehouse('BC').id, variantId: v.id, movementType: 'in' as const, quantity: 10, ...over }
}

describe('inventario', () => {
  it('una entrada suma, una salida resta y devuelve la forma que espera la pantalla', () => {
    const v = variantByName('Arroz blanco', 'Bolsa 1 lb')
    const before = stockQty(warehouse('BC'), v.id)
    const res = recordStockMovement(args({ quantity: 10 }))
    expect(res).toMatchObject({ warehouse_id: warehouse('BC').id, variant_id: v.id, new_quantity: before + 10 })
    expect(typeof res.movement_id).toBe('string')
    expect(typeof res.low_stock_alert).toBe('boolean')

    recordStockMovement(args({ movementType: 'out', quantity: 4, reason: '  merma  ' }))
    expect(stockQty(warehouse('BC'), v.id)).toBe(before + 6)
    const last = getDb().stock_movements.at(-1)
    expect(last?.reason).toBe('merma')
    expect(last?.created_by).toBe(getDb().memberships.find((m) => m.role === 'owner')?.user_id)
  })

  it('stock insuficiente: mismo mensaje y no cambia nada', () => {
    const v = variantByName('Arroz blanco', 'Bolsa 1 lb')
    const available = stockQty(warehouse('BC'), v.id)
    const movements = getDb().stock_movements.length
    const msg = errorOf(() => recordStockMovement(args({ movementType: 'out', quantity: available + 1 })))
    expect(msg).toBe(`Stock insuficiente en bodega (disponible: ${available.toFixed(3)}, solicitado: ${available + 1})`)
    expect(getDb().stock_movements).toHaveLength(movements)
    expect(stockQty(warehouse('BC'), v.id)).toBe(available)
  })

  it('una bodega inactiva no admite movimientos', () => {
    const wh = warehouse('Z4')
    updateRow('warehouses', wh.id, { is_active: false })
    expect(errorOf(() => recordStockMovement(args({ warehouseId: wh.id })))).toBe('Bodega origen no válida o inactiva')
    expect(errorOf(() => recordStockMovement(args({ movementType: 'transfer', targetWarehouseId: wh.id })))).toBe(
      'Bodega destino no válida o inactiva',
    )
  })

  it('traslado: descuenta en origen, suma en destino y exige bodega destino distinta', () => {
    const v = variantByName('Arroz blanco', 'Bolsa 1 lb')
    const bc = stockQty(warehouse('BC'), v.id)
    const z4 = stockQty(warehouse('Z4'), v.id)
    recordStockMovement(args({ movementType: 'transfer', targetWarehouseId: warehouse('Z4').id, quantity: 5 }))
    expect(stockQty(warehouse('BC'), v.id)).toBe(bc - 5)
    expect(stockQty(warehouse('Z4'), v.id)).toBe(z4 + 5)
    expect(errorOf(() => recordStockMovement(args({ movementType: 'transfer' })))).toBe('Debes indicar una bodega destino distinta')
    expect(errorOf(() => recordStockMovement(args({ targetWarehouseId: warehouse('Z4').id })))).toBe('Solo las transferencias llevan bodega destino')
  })

  it('valida cantidad, tipo, variante y servicios', () => {
    expect(errorOf(() => recordStockMovement(args({ quantity: 0 })))).toBe('La cantidad debe ser mayor a 0')
    expect(errorOf(() => recordStockMovement(args({ quantity: 1.2345 })))).toBe('La cantidad admite como máximo 3 decimales')
    expect(errorOf(() => recordStockMovement(args({ quantity: 1e12 })))).toBe('La cantidad excede el máximo permitido')
    expect(errorOf(() => recordStockMovement(args({ movementType: 'xx' as 'in' })))).toBe('Tipo de movimiento inválido')
    expect(errorOf(() => recordStockMovement(args({ variantId: crypto.randomUUID() })))).toBe('Variante no válida para este negocio')
    const service = variantByName('Flete a domicilio')
    expect(errorOf(() => recordStockMovement(args({ variantId: service.id })))).toBe('Los servicios no manejan existencias en inventario')
  })

  it('las referencias de ventas y compras están reservadas', () => {
    expect(errorOf(() => recordStockMovement(args({ referenceType: 'sale' })))).toBe('Las referencias de venta solo las registra el módulo de ventas')
    expect(errorOf(() => recordStockMovement(args({ referenceType: 'purchase_cancel' })))).toBe(
      'Las referencias de compra solo las registra el módulo de compras',
    )
  })

  it('aviso de stock bajo al llegar al mínimo', () => {
    const v = variantByName('Sal refinada')
    const wh = warehouse('BC')
    const qty = stockQty(wh, v.id)
    setStockMinLevel({ orgId: orgId(), warehouseId: wh.id, variantId: v.id, minStock: qty - 3 })
    const res = recordStockMovement(args({ variantId: v.id, movementType: 'out', quantity: 3 }))
    expect(res.low_stock_alert).toBe(true)
    expect(res.min_stock).toBe(qty - 3)
  })

  it('stock mínimo: valida el valor y la variante', () => {
    const v = variantByName('Sal refinada')
    const base = { orgId: orgId(), warehouseId: warehouse('BC').id, variantId: v.id }
    expect(setStockMinLevel({ ...base, minStock: 12 }).min_stock).toBe(12)
    expect(errorOf(() => setStockMinLevel({ ...base, minStock: -1 }))).toBe('El stock mínimo no puede ser negativo')
    expect(errorOf(() => setStockMinLevel({ ...base, minStock: 1.2345 }))).toBe('El stock mínimo admite como máximo 3 decimales')
    expect(errorOf(() => setStockMinLevel({ ...base, variantId: crypto.randomUUID(), minStock: 1 }))).toBe('Variante no válida para este negocio')
  })

  it('una variante inactiva no se mueve', () => {
    const v = variantByName('Sal refinada')
    updateRow('product_variants', v.id, { is_active: false })
    expect(errorOf(() => recordStockMovement(args({ variantId: v.id })))).toBe(
      'La variante o su producto están inactivos: no se pueden mover existencias',
    )
  })

  it('anular una venta repone aunque la bodega esté inactiva', () => {
    const v = variantByName('Sal refinada')
    const wh = warehouse('BC')
    const sale = createSaleWithItems({
      orgId: orgId(),
      customerId: customer('wholesale').id,
      warehouseId: wh.id,
      items: [{ variant_id: v.id, quantity: 2 }],
    })
    const after = stockQty(wh, v.id)
    updateRow('warehouses', wh.id, { is_active: false })
    expect(errorOf(() => recordStockMovement(args({ warehouseId: wh.id, variantId: v.id })))).toBe('Bodega origen no válida o inactiva')
    // la anulación sí repone
    cancelSale(sale.sale_id, 'prueba')
    expect(stockQty(wh, v.id)).toBe(after + 2)
  })
})
