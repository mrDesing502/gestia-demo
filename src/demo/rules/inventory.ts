import type { StockLevelRow } from '../schema'
import { transact } from '../store'
import type { DemoDb } from '../store'
import { hasMaxDecimals, newId, nowIso, nullIfBlank, round3 } from '../util'
import { currentActor, requireMember } from './context'
import type { Actor } from './context'
import { fail } from './errors'
import { checkQuantity } from './money'
import { assertCan } from './permissions'

export type MovementType = 'in' | 'out' | 'transfer'

export type StockMovementInput = {
  orgId: string
  warehouseId: string
  variantId: string
  movementType: MovementType
  quantity: number
  targetWarehouseId?: string | null
  reason?: string | null
  referenceType?: string | null
  referenceId?: string | null
}

/** Respuesta de `recordStockMovement` (misma forma que espera la pantalla de inventario). */
export type MovementResult = {
  movement_id: string
  warehouse_id: string
  variant_id: string
  new_quantity: number
  min_stock: number
  low_stock_alert: boolean
}

function ensureLevel(db: DemoDb, orgId: string, warehouseId: string, variantId: string): StockLevelRow {
  const found = db.stock_levels.find((l) => l.warehouse_id === warehouseId && l.variant_id === variantId)
  if (found) return found
  const level: StockLevelRow = {
    id: newId(),
    organization_id: orgId,
    warehouse_id: warehouseId,
    variant_id: variantId,
    quantity: 0,
    min_stock: 0,
    updated_at: nowIso(),
  }
  db.stock_levels.push(level)
  return level
}

/** Los servicios no manejan existencias. */
function assertStockItem(db: DemoDb, variantId: string): void {
  const variant = db.product_variants.find((v) => v.id === variantId)
  const product = variant ? db.products.find((p) => p.id === variant.product_id) : undefined
  if (!product || product.item_type !== 'product') fail('Los servicios no manejan existencias en inventario')
}

/**
 * Movimiento atómico (entrada, salida, traslado). Lo usan las reglas de ventas y compras con `isReversal`
 * (anulaciones: admiten bodega, variante y producto inactivos). No comprueba permisos: lo hace quien la llama.
 */
export function applyStockMovement(db: DemoDb, actor: Actor, input: StockMovementInput, isReversal = false): MovementResult {
  const { orgId, warehouseId, variantId, movementType: type, quantity } = input
  const targetId = input.targetWarehouseId ?? null

  if (quantity === null || quantity === undefined) fail('La cantidad es obligatoria')
  checkQuantity(quantity, 'La cantidad debe ser mayor a 0')

  if (!['in', 'out', 'transfer'].includes(type)) fail('Tipo de movimiento inválido')

  const source = db.warehouses.find((w) => w.id === warehouseId && w.organization_id === orgId && (w.is_active || isReversal))
  if (!source) fail('Bodega origen no válida o inactiva')

  const variant = db.product_variants.find((v) => v.id === variantId && v.organization_id === orgId)
  if (!variant) fail('Variante no válida para este negocio')

  if (!isReversal) {
    const product = db.products.find((p) => p.id === variant.product_id)
    if (!variant.is_active || !product?.is_active) fail('La variante o su producto están inactivos: no se pueden mover existencias')
  }

  if (type === 'transfer') {
    if (targetId === null || targetId === warehouseId) fail('Debes indicar una bodega destino distinta')
    const target = db.warehouses.find((w) => w.id === targetId && w.organization_id === orgId && w.is_active)
    if (!target) fail('Bodega destino no válida o inactiva')
  } else if (targetId !== null) {
    fail('Solo las transferencias llevan bodega destino')
  }

  assertStockItem(db, variantId)
  const level = ensureLevel(db, orgId, warehouseId, variantId)
  const targetLevel = type === 'transfer' ? ensureLevel(db, orgId, targetId as string, variantId) : null

  let newQty: number
  if (type === 'in') {
    newQty = round3(level.quantity + quantity)
  } else {
    if (level.quantity < quantity) {
      fail(`Stock insuficiente en bodega (disponible: ${level.quantity.toFixed(3)}, solicitado: ${quantity})`)
    }
    newQty = round3(level.quantity - quantity)
  }

  level.quantity = newQty
  level.updated_at = nowIso()
  if (targetLevel) {
    targetLevel.quantity = round3(targetLevel.quantity + quantity)
    targetLevel.updated_at = nowIso()
  }

  const movement = {
    id: newId(),
    organization_id: orgId,
    warehouse_id: warehouseId,
    target_warehouse_id: targetId,
    variant_id: variantId,
    movement_type: type,
    quantity,
    reason: nullIfBlank(input.reason),
    reference_type: nullIfBlank(input.referenceType),
    reference_id: input.referenceId ?? null,
    created_by: actor.userId,
    created_at: nowIso(),
  }
  db.stock_movements.push(movement)

  return {
    movement_id: movement.id,
    warehouse_id: warehouseId,
    variant_id: variantId,
    new_quantity: newQty,
    min_stock: level.min_stock,
    low_stock_alert: level.min_stock > 0 && newQty <= level.min_stock,
  }
}

/** Movimiento manual de inventario (solo dueño y admin). Las referencias de ventas y compras están reservadas. */
export function recordStockMovementIn(db: DemoDb, actor: Actor, input: StockMovementInput): MovementResult {
  requireMember(actor, input.orgId)
  assertCan(actor.role, 'inventory.move', 'Solo owner o admin pueden registrar movimientos de inventario')

  const ref = (input.referenceType ?? '').trim().toLowerCase()
  if (ref === 'sale' || ref === 'sale_cancel') fail('Las referencias de venta solo las registra el módulo de ventas')
  if (ref === 'purchase_order' || ref === 'purchase_cancel') {
    fail('Las referencias de compra solo las registra el módulo de compras')
  }

  return applyStockMovement(db, actor, input, false)
}

export function recordStockMovement(input: StockMovementInput): MovementResult {
  return transact((db) => recordStockMovementIn(db, currentActor(db), input))
}

/** Stock mínimo por bodega y variante (solo dueño y admin). Devuelve la fila de existencias. */
export function setStockMinLevelIn(db: DemoDb, actor: Actor, input: { orgId: string; warehouseId: string; variantId: string; minStock: number }): StockLevelRow {
  assertCan(actor.role, 'inventory.setMin', 'Solo owner o admin pueden configurar el stock mínimo')

  const { minStock } = input
  if (minStock === null || minStock === undefined) fail('El stock mínimo es obligatorio')
  if (Number.isNaN(minStock)) fail('El stock mínimo no es un número válido')
  if (minStock < 0) fail('El stock mínimo no puede ser negativo')
  if (minStock >= 100_000_000_000) fail('El stock mínimo excede el máximo permitido')
  if (!hasMaxDecimals(minStock, 3)) fail('El stock mínimo admite como máximo 3 decimales')

  if (!db.warehouses.some((w) => w.id === input.warehouseId && w.organization_id === input.orgId)) {
    fail('Bodega no válida para este negocio')
  }
  if (!db.product_variants.some((v) => v.id === input.variantId && v.organization_id === input.orgId)) {
    fail('Variante no válida para este negocio')
  }

  assertStockItem(db, input.variantId)
  const level = ensureLevel(db, input.orgId, input.warehouseId, input.variantId)
  level.min_stock = minStock
  level.updated_at = nowIso()
  return { ...level }
}

export function setStockMinLevel(input: { orgId: string; warehouseId: string; variantId: string; minStock: number }): StockLevelRow {
  return transact((db) => setStockMinLevelIn(db, currentActor(db), input))
}
