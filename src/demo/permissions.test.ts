import { describe, expect, it } from 'vitest'
import {
  can,
  cancelPurchaseOrder,
  cancelSale,
  confirmSale,
  createPurchaseOrder,
  createSaleWithItems,
  deleteRow,
  getOperationalDashboard,
  getSaleReceipt,
  insertRow,
  listDispatchOrders,
  receivePurchaseOrder,
  recordPurchasePayment,
  recordSalePayment,
  recordStockMovement,
  selectRows,
  setSaleItems,
  setStockMinLevel,
  updateRow,
} from './rules'
import { DENIED_MESSAGE, PERMISSIONS } from './rules/permissions'
import type { Action } from './rules/permissions'
import { clearRole, setRole } from './session'
import { getDb } from './store'
import { customer, errorOf, orgId, setup, variantByName, warehouse } from './test-helpers'
import type { Role } from './schema'

const bc = () => warehouse('BC')
const v = () => variantByName('Arroz blanco', 'Bolsa 5 lb')
const sale = () => ({ orgId: orgId(), warehouseId: bc().id, customerId: customer('wholesale').id, items: [{ variant_id: v().id, quantity: 1 }] })

/** Crea un borrador de venta y de compra como dueño y vuelve al rol pedido. */
function withDrafts(role: Role) {
  setRole('owner')
  const s = createSaleWithItems({ ...sale(), status: 'draft' })
  const p = createPurchaseOrder({ orgId: orgId(), supplierId: getDb().suppliers[0].id, warehouseId: bc().id, items: [{ variant_id: v().id, quantity: 2 }], status: 'draft' })
  setRole(role)
  return { saleId: s.sale_id, poId: p.purchase_order_id }
}

describe('matriz de permisos', () => {
  const expected: Record<Role, { can: Action[]; cannot: Action[] }> = {
    owner: { can: Object.keys(PERMISSIONS) as Action[], cannot: [] },
    admin: {
      can: Object.keys(PERMISSIONS).filter((a) => !['settings.modules', 'ownership.transfer', 'members.manage', 'sales.deleteDraft', 'purchases.deleteDraft'].includes(a)) as Action[],
      cannot: ['settings.modules', 'ownership.transfer', 'members.manage', 'sales.deleteDraft', 'purchases.deleteDraft'],
    },
    staff: {
      can: ['catalog.read', 'customers.read', 'suppliers.read', 'inventory.read', 'promotions.read', 'dispatch.read', 'dashboard.operational', 'audit.read', 'members.read', 'customerNotes.create'],
      cannot: ['sales.read', 'purchases.read', 'finance.read', 'receipt.read', 'dashboard.financial', 'dashboard.todayTotal', 'catalog.write', 'customers.write', 'inventory.move', 'sales.write', 'purchases.write', 'settings.business', 'settings.modules'],
    },
  }
  for (const role of ['owner', 'admin', 'staff'] as const) {
    it(`${role}: puede lo que debe y no puede lo demás`, () => {
      for (const a of expected[role].can) expect(can(role, a), `${role} ${a}`).toBe(true)
      for (const a of expected[role].cannot) expect(can(role, a), `${role} ${a}`).toBe(false)
    })
  }
  it('sin rol no puede nada', () => {
    expect(can(null, 'catalog.read')).toBe(false)
  })
})

describe('staff (solo lectura)', () => {
  it('no puede escribir ventas, compras ni inventario: mismos mensajes que el servicio real', () => {
    setup('owner')
    const { saleId, poId } = withDrafts('staff')
    expect(errorOf(() => createSaleWithItems(sale()))).toBe('Solo owner o admin pueden registrar ventas')
    expect(errorOf(() => setSaleItems(saleId, [{ variant_id: v().id, quantity: 1 }]))).toBe('Solo owner o admin pueden editar ventas')
    expect(errorOf(() => confirmSale(saleId))).toBe('Solo owner o admin pueden confirmar ventas')
    expect(errorOf(() => cancelSale(saleId))).toBe('Solo owner o admin pueden anular ventas')
    expect(errorOf(() => recordSalePayment({ saleId, amount: 1 }))).toBe('Venta no encontrada o sin permisos financieros')
    expect(errorOf(() => getSaleReceipt(saleId))).toBe('Venta no encontrada o sin permisos')

    expect(errorOf(() => createPurchaseOrder({ orgId: orgId(), supplierId: getDb().suppliers[0].id, warehouseId: bc().id, items: [{ variant_id: v().id, quantity: 1 }] }))).toBe(
      'Solo owner o admin pueden registrar compras',
    )
    expect(errorOf(() => receivePurchaseOrder(poId))).toBe('Solo owner o admin pueden gestionar compras')
    expect(errorOf(() => cancelPurchaseOrder(poId))).toBe('Solo owner o admin pueden gestionar compras')
    expect(errorOf(() => recordPurchasePayment({ poId, amount: 1 }))).toBe('Orden de compra no encontrada o sin permisos financieros')

    const mv = { orgId: orgId(), warehouseId: bc().id, variantId: v().id, movementType: 'in' as const, quantity: 1 }
    expect(errorOf(() => recordStockMovement(mv))).toBe('Solo owner o admin pueden registrar movimientos de inventario')
    expect(errorOf(() => setStockMinLevel({ orgId: orgId(), warehouseId: bc().id, variantId: v().id, minStock: 3 }))).toBe(
      'Solo owner o admin pueden configurar el stock mínimo',
    )
  })

  it('lee catálogo, existencias, despacho y dashboard operativo; no ve ventas, compras ni finanzas', () => {
    setup('staff')
    expect(selectRows('products').length).toBeGreaterThan(0)
    expect(selectRows('stock_levels').length).toBeGreaterThan(0)
    expect(selectRows('customers').length).toBeGreaterThan(0)
    expect(selectRows('promotions').length).toBeGreaterThan(0)
    expect(selectRows('sales')).toEqual([])
    expect(selectRows('sale_items')).toEqual([])
    expect(selectRows('purchase_orders')).toEqual([])
    expect(selectRows('financial_movements')).toEqual([])
    expect(listDispatchOrders({ orgId: orgId(), status: 'confirmed', limit: 3 })).toHaveLength(3)
    expect('today_confirmed_sales_total' in getOperationalDashboard({ orgId: orgId() })).toBe(false)
  })

  it('la bitácora de staff oculta ventas, compras y finanzas', () => {
    setup('owner')
    const all = selectRows('audit_log')
    expect(all.some((r) => r.table_name === 'sales')).toBe(true)
    setRole('staff')
    const own = selectRows('audit_log')
    expect(own.length).toBeGreaterThan(0)
    expect(own.length).toBeLessThan(all.length)
    expect(own.some((r) => ['sales', 'sale_items', 'purchase_orders', 'purchase_order_items', 'financial_movements'].includes(r.table_name))).toBe(false)
  })

  it('no escribe en tablas directas, pero sí crea notas de cliente (no editarlas)', () => {
    setup('staff')
    expect(errorOf(() => insertRow('categories', { name: 'X', slug: 'x' }))).toBe(DENIED_MESSAGE)
    expect(errorOf(() => insertRow('customers', { name: 'Nuevo' }))).toBe(DENIED_MESSAGE)
    expect(errorOf(() => updateRow('products', getDb().products[0].id, { name: 'Otro' }))).toBe(DENIED_MESSAGE)
    expect(errorOf(() => insertRow('financial_movements', { movement_type: 'income', category: 'x', amount: 1, description: 'x' }))).toBe(DENIED_MESSAGE)

    const customerId = getDb().customers[0].id
    const note = insertRow('customer_notes', { customer_id: customerId, interaction_type: 'note', note: 'Llamada de seguimiento' })
    expect(note.created_by).toBe(getDb().memberships.find((m) => m.role === 'staff')?.user_id)
    expect(errorOf(() => updateRow('customer_notes', note.id, { note: 'editada' }))).toBe(DENIED_MESSAGE)
    expect(errorOf(() => deleteRow('customer_notes', note.id))).toBe(DENIED_MESSAGE)
  })
})

describe('admin', () => {
  it('gestiona ventas, compras, catálogo y finanzas', () => {
    setup('admin')
    expect(createSaleWithItems(sale()).status).toBe('confirmed')
    expect(createPurchaseOrder({ orgId: orgId(), supplierId: getDb().suppliers[0].id, warehouseId: bc().id, items: [{ variant_id: v().id, quantity: 1 }] }).status).toBe('received')
    expect(insertRow('categories', { name: 'Nueva', slug: 'nueva' }).organization_id).toBe(orgId())
    expect(insertRow('financial_movements', { movement_type: 'expense', category: 'otros', amount: 10, description: 'Gasto' }).reference_type).toBe('manual')
    expect(selectRows('sales').length).toBeGreaterThan(0)
    expect(getSaleReceipt(getDb().sales.find((s) => s.status === 'confirmed')!.id).receipt_number).toMatch(/^V-/)
  })

  it('puede cambiar el negocio pero no los módulos; no borra borradores de venta', () => {
    setup('admin')
    const org = getDb().organizations[0]
    updateRow('organizations', org.id, { name: 'Andina Mayoreo' })
    expect(getDb().organizations[0].name).toBe('Andina Mayoreo')
    expect(errorOf(() => updateRow('organizations', org.id, { modules: { ...(org.modules as object), finanzas: false } }))).toBe(
      'Solo el owner puede modificar los módulos activos',
    )
    const draft = withDrafts('admin')
    expect(errorOf(() => deleteRow('sales', draft.saleId))).toBe(DENIED_MESSAGE)
  })
})

describe('dueño', () => {
  it('cambia módulos y borra borradores de venta y compra', () => {
    setup('owner')
    const org = getDb().organizations[0]
    updateRow('organizations', org.id, { modules: { ...(org.modules as object), promociones: false } })
    expect((getDb().organizations[0].modules as Record<string, boolean>).promociones).toBe(false)
    const { saleId, poId } = withDrafts('owner')
    deleteRow('sales', saleId)
    deleteRow('purchase_orders', poId)
    expect(getDb().sales.some((s) => s.id === saleId)).toBe(false)
    expect(getDb().sale_items.some((i) => i.sale_id === saleId)).toBe(false)
    expect(getDb().purchase_orders.some((p) => p.id === poId)).toBe(false)
  })

  it('no borra ventas confirmadas ni movimientos automáticos', () => {
    setup('owner')
    const confirmed = getDb().sales.find((s) => s.status === 'confirmed')!
    expect(errorOf(() => deleteRow('sales', confirmed.id))).toBe(DENIED_MESSAGE)
    const auto = getDb().financial_movements.find((m) => m.reference_type === 'sale')!
    expect(errorOf(() => deleteRow('financial_movements', auto.id))).toBe(
      'Los movimientos financieros vinculados a ventas o compras no se editan ni borran; anula el documento origen',
    )
  })
})

describe('sin rol', () => {
  it('nada funciona sin elegir rol: No autenticado', () => {
    setup('owner')
    clearRole()
    expect(errorOf(() => createSaleWithItems(sale()))).toBe('No autenticado')
    expect(errorOf(() => getOperationalDashboard({ orgId: orgId() }))).toBe('No autenticado')
    expect(errorOf(() => selectRows('products'))).toBe('No autenticado')
  })
})

describe('auditoría de cada mutación', () => {
  it('las reglas dejan filas en la bitácora con el autor', () => {
    setup('admin')
    const before = getDb().audit_log.length
    const res = createSaleWithItems(sale())
    cancelSale(res.sale_id, 'x')
    const rows = getDb().audit_log.slice(before)
    const author = getDb().memberships.find((m) => m.role === 'admin')!.user_id
    expect(rows.every((r) => r.user_id === author)).toBe(true)
    const tables = new Set(rows.map((r) => r.table_name))
    expect(tables).toEqual(new Set(['sales', 'sale_items', 'financial_movements']))
    const insert = rows.find((r) => r.table_name === 'sales' && r.action === 'insert')!
    expect(insert.record_id).toBe(res.sale_id)
    expect((insert.diff as { new: { sale_number: string } }).new.sale_number).toBe(res.sale_number)
    const update = rows.find((r) => r.table_name === 'sales' && r.action === 'update')!
    expect((update.diff as { old: { status: string }; new: { status: string } }).old.status).toBe('confirmed')
    expect((update.diff as { new: { status: string } }).new.status).toBe('cancelled')
  })

  it('los cambios directos también se auditan, y los fallidos no dejan rastro', () => {
    setup('owner')
    const before = getDb().audit_log.length
    const cat = insertRow('categories', { name: 'Nueva', slug: 'nueva' })
    updateRow('categories', cat.id, { name: 'Renombrada' })
    deleteRow('categories', cat.id)
    expect(getDb().audit_log.slice(before).map((r) => r.action)).toEqual(['insert', 'update', 'delete'])
    const n = getDb().audit_log.length
    expect(errorOf(() => insertRow('categories', { name: 'Dup', slug: 'granos-y-cereales' }))).toMatch(/slug/)
    expect(getDb().audit_log).toHaveLength(n)
  })
})
