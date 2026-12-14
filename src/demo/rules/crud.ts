import type { RowOf, TableName } from '../schema'
import { getDb, transact } from '../store'
import type { DemoDb } from '../store'
import { newId, nowIso } from '../util'
import { deleteAudited, insertAudited, updateAudited } from './audit'
import { currentActor } from './context'
import type { Actor } from './context'
import { fail, uniqueViolation } from './errors'
import { assertCan, can, DENIED_MESSAGE } from './permissions'
import type { Action } from './permissions'

type AnyRow = Record<string, unknown> & { id: string }

/** Permiso de escritura por tabla (crear, editar y borrar con dueño y admin salvo las excepciones de abajo). */
const WRITE: Partial<Record<TableName, Action>> = {
  categories: 'catalog.write',
  brands: 'catalog.write',
  products: 'catalog.write',
  product_variants: 'catalog.write',
  customers: 'customers.write',
  suppliers: 'suppliers.write',
  warehouses: 'warehouses.write',
  promotions: 'promotions.write',
  financial_movements: 'finance.write',
}

/** Valores por defecto al insertar (los que pondría la base de datos). */
const DEFAULTS: Partial<Record<TableName, () => Record<string, unknown>>> = {
  categories: () => ({ parent_id: null, description: null, is_active: true }),
  brands: () => ({ is_active: true }),
  products: () => ({
    category_id: null,
    brand_id: null,
    item_type: 'product',
    description: null,
    image_url: null,
    custom_fields: {},
    is_active: true,
  }),
  product_variants: () => ({
    name: 'Estándar',
    sku: null,
    barcode: null,
    options: {},
    cost: 0,
    price: 0,
    wholesale_price: 0,
    image_url: null,
    is_active: true,
  }),
  warehouses: () => ({ code: null, address: null, is_default: false, is_active: true }),
  customers: () => ({ customer_type: 'retail', nit: 'CF', phone: null, email: null, address: null, department: null, is_active: true }),
  suppliers: () => ({ nit: 'CF', contact_name: null, phone: null, email: null, address: null, notes: null, is_active: true }),
  promotions: () => ({
    code: null,
    description: null,
    target_segment: 'all',
    min_purchase_amount: 0,
    max_uses: null,
    uses_count: 0,
    starts_at: nowIso(),
    ends_at: null,
    is_active: true,
  }),
  financial_movements: () => ({ payment_method: 'cash', reference_type: 'manual', reference_id: null, movement_date: nowIso() }),
}

const HAS_CREATED_BY: TableName[] = ['customers', 'customer_notes', 'suppliers', 'promotions', 'financial_movements']

const lower = (v: unknown) => (typeof v === 'string' ? v.trim().toLowerCase() : '')
const upper = (v: unknown) => (typeof v === 'string' ? v.trim().toUpperCase() : '')

/** Restricciones de unicidad (clave = null si la fila no entra en el índice). */
const UNIQUES: Partial<Record<TableName, Array<{ name: string; key: (r: AnyRow) => string | null }>>> = {
  categories: [{ name: 'categories_organization_id_slug_key', key: (r) => `${r.slug}` }],
  brands: [{ name: 'brands_organization_id_slug_key', key: (r) => `${r.slug}` }],
  products: [{ name: 'products_organization_id_slug_key', key: (r) => `${r.slug}` }],
  product_variants: [
    { name: 'idx_product_variants_org_sku', key: (r) => (lower(r.sku) === '' ? null : lower(r.sku)) },
    { name: 'idx_product_variants_org_barcode', key: (r) => (typeof r.barcode === 'string' && r.barcode.trim() !== '' ? r.barcode.trim() : null) },
  ],
  warehouses: [
    { name: 'idx_warehouses_org_code', key: (r) => (lower(r.code) === '' ? null : lower(r.code)) },
    { name: 'idx_warehouses_single_default', key: (r) => (r.is_default === true ? 'default' : null) },
  ],
  customers: [{ name: 'idx_customers_org_unique_nit', key: (r) => (upper(r.nit) === 'CF' ? null : upper(r.nit)) }],
  suppliers: [{ name: 'idx_suppliers_org_unique_nit', key: (r) => (upper(r.nit) === 'CF' ? null : upper(r.nit)) }],
  promotions: [{ name: 'idx_promotions_org_unique_code', key: (r) => (typeof r.code === 'string' && r.code.trim() !== '' ? upper(r.code) : null) }],
}

function checkUnique(db: DemoDb, table: TableName, row: AnyRow): void {
  for (const u of UNIQUES[table] ?? []) {
    const k = u.key(row)
    if (k === null) continue
    const clash = (db[table] as unknown as AnyRow[]).some(
      (other) => other.id !== row.id && other.organization_id === row.organization_id && u.key(other) === k,
    )
    if (clash) uniqueViolation(u.name)
  }
}

function checkInsertPermission(actor: Actor, table: TableName, values: Record<string, unknown>): void {
  if (table === 'customer_notes') return assertCan(actor.role, 'customerNotes.create')
  if (table === 'financial_movements') {
    assertCan(actor.role, 'finance.write')
    if ((values.reference_type ?? 'manual') !== 'manual') fail(DENIED_MESSAGE)
    return
  }
  const action = WRITE[table]
  if (!action) fail(DENIED_MESSAGE)
  assertCan(actor.role, action)
}

/** Inserta una fila aplicando permisos, valores por defecto, unicidad y bitácora. Devuelve la fila creada. */
export function insertRow<T extends TableName>(table: T, values: Partial<RowOf<T>>): RowOf<T> {
  return transact((db) => {
    const actor = currentActor(db)
    const input = values as Record<string, unknown>
    checkInsertPermission(actor, table, input)
    if (input.organization_id !== undefined && input.organization_id !== actor.orgId) fail(DENIED_MESSAGE)

    const now = nowIso()
    const row: Record<string, unknown> = {
      id: newId(),
      organization_id: actor.orgId,
      created_at: now,
      ...(DEFAULTS[table]?.() ?? {}),
      ...input,
    }
    row.updated_at ??= now
    if (HAS_CREATED_BY.includes(table)) row.created_by = actor.userId
    if (table === 'products' && row.item_type !== 'product' && row.item_type !== 'service') fail('Tipo de producto inválido')

    checkUnique(db, table, row as AnyRow)
    return insertAudited(db, actor, table, row as RowOf<T>)
  })
}

/** Edita una fila (por id) aplicando permisos, unicidad y bitácora. Devuelve la fila resultante. */
export function updateRow<T extends TableName>(table: T, id: string, patch: Partial<RowOf<T>>): RowOf<T> {
  return transact((db) => {
    const actor = currentActor(db)
    const rows = db[table] as unknown as AnyRow[]
    const row = rows.find((r) => r.id === id && r.organization_id === actor.orgId) ?? (table === 'organizations' ? rows.find((r) => r.id === id) : undefined)
    if (!row) fail(DENIED_MESSAGE)
    const changes = patch as Record<string, unknown>

    if (table === 'organizations') {
      assertCan(actor.role, 'settings.business')
      if ('modules' in changes && JSON.stringify(changes.modules) !== JSON.stringify(row.modules)) {
        if (!can(actor.role, 'settings.modules')) fail('Solo el owner puede modificar los módulos activos')
      }
    } else if (table === 'customer_notes') {
      assertCan(actor.role, 'customerNotes.manage')
    } else if (table === 'financial_movements') {
      assertCan(actor.role, 'finance.write')
      if (row.reference_type !== 'manual') {
        fail('Los movimientos financieros vinculados a ventas o compras no se editan ni borran; anula el documento origen')
      }
      if ('reference_type' in changes && changes.reference_type !== 'manual') {
        fail('Un movimiento manual no se puede vincular a una venta o compra')
      }
    } else {
      const action = WRITE[table]
      if (!action) fail(DENIED_MESSAGE)
      assertCan(actor.role, action)
    }

    if ('id' in changes || 'organization_id' in changes) fail(DENIED_MESSAGE)
    if (table === 'promotions' && 'uses_count' in changes) fail(DENIED_MESSAGE)

    if (table === 'products' && changes.item_type === 'service' && row.item_type !== 'service') {
      const hasStock = db.product_variants
        .filter((v) => v.product_id === id)
        .some((v) => db.stock_levels.some((l) => l.variant_id === v.id && l.quantity !== 0))
      if (hasStock) fail('El producto tiene existencias: déjalas en 0 antes de convertirlo en servicio')
    }

    const next = { ...row, ...changes }
    checkUnique(db, table, next as AnyRow)
    updateAudited(db, actor, table, row as unknown as RowOf<T>, changes as Partial<RowOf<T>>)
    return row as unknown as RowOf<T>
  })
}

/** Borra una fila (por id) aplicando permisos y bitácora. */
export function deleteRow<T extends TableName>(table: T, id: string): void {
  transact((db) => {
    const actor = currentActor(db)
    const row = (db[table] as unknown as AnyRow[]).find((r) => r.id === id && r.organization_id === actor.orgId)
    if (!row) fail(DENIED_MESSAGE)

    if (table === 'sales') {
      assertCan(actor.role, 'sales.deleteDraft')
      if (row.status !== 'draft') fail(DENIED_MESSAGE)
    } else if (table === 'purchase_orders') {
      assertCan(actor.role, 'purchases.deleteDraft')
      if (row.status !== 'draft') fail(DENIED_MESSAGE)
    } else if (table === 'customer_notes') {
      assertCan(actor.role, 'customerNotes.manage')
    } else if (table === 'financial_movements') {
      assertCan(actor.role, 'finance.write')
      if (row.reference_type !== 'manual') {
        fail('Los movimientos financieros vinculados a ventas o compras no se editan ni borran; anula el documento origen')
      }
    } else {
      const action = WRITE[table]
      if (!action) fail(DENIED_MESSAGE)
      assertCan(actor.role, action)
    }

    if (table === 'sales') for (const i of db.sale_items.filter((x) => x.sale_id === id)) deleteAudited(db, actor, 'sale_items', i)
    if (table === 'purchase_orders') {
      for (const i of db.purchase_order_items.filter((x) => x.purchase_order_id === id)) deleteAudited(db, actor, 'purchase_order_items', i)
    }
    deleteAudited(db, actor, table, row as unknown as RowOf<T>)
  })
}

const MONEY_TABLES: TableName[] = ['sales', 'sale_items', 'purchase_orders', 'purchase_order_items', 'financial_movements', 'invitations']

/**
 * Filas de una tabla que el rol actual puede leer: staff no ve ventas, compras, finanzas ni sus entradas de la
 * bitácora (devuelve lista vacía, sin error, como hace el servicio real). Solo lectura: no modifiques las filas.
 */
export function selectRows<T extends TableName>(table: T): RowOf<T>[] {
  const db = getDb()
  const actor = currentActor(db)
  const rows = db[table] as unknown as AnyRow[]
  let visible = rows.filter((r) => table === 'organizations' || r.organization_id === actor.orgId)
  if (MONEY_TABLES.includes(table) && !can(actor.role, 'finance.read')) visible = []
  if (table === 'audit_log' && !can(actor.role, 'audit.readMoney')) {
    const hidden = new Set(['sales', 'sale_items', 'purchase_orders', 'purchase_order_items', 'financial_movements'])
    visible = visible.filter((r) => !hidden.has(r.table_name as string))
  }
  return visible as unknown as RowOf<T>[]
}
