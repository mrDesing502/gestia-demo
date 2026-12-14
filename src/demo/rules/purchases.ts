import type { PaymentMethod, PaymentStatus, PurchaseItemRow, PurchaseOrderRow, PurchaseStatus } from '../schema'
import { transact } from '../store'
import type { DemoDb } from '../store'
import { newId, nowIso, nullIfBlank, round2 } from '../util'
import { deleteAudited, insertAudited, updateAudited } from './audit'
import { currentActor, isMember } from './context'
import type { Actor } from './context'
import { fail } from './errors'
import { recordDocumentMovement } from './finance'
import { applyStockMovement } from './inventory'
import { checkMoney, checkQuantity, resolvePaidAmount, toNumeric } from './money'
import { assertCan } from './permissions'
import { findActiveVariant } from './sales'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const PAYMENT_METHODS = ['cash', 'transfer', 'card', 'credit']
const MANAGE_MESSAGE = 'Solo owner o admin pueden gestionar compras'

/** Línea de entrada, con la misma forma que recibe el servicio real (`unit_cost` opcional: costo actual). */
export type PurchaseLineInput = { variant_id: string; quantity: number | string; unit_cost?: number | string | null }

export type PurchaseResult = {
  purchase_order_id: string
  po_number: string
  status: PurchaseStatus
  total: number
  paid_amount?: number
}

type BuiltLine = { variant_id: string; quantity: number; unit_cost: number; subtotal: number }

function buildPurchaseLines(db: DemoDb, orgId: string, items: unknown): { lines: BuiltLine[]; total: number } {
  if (!Array.isArray(items) || items.length === 0) fail('La compra debe incluir al menos un producto o servicio')
  if (items.length > 500) fail('La compra admite como máximo 500 líneas')

  const seen = new Set<string>()
  const lines: BuiltLine[] = []
  let total = 0

  for (const raw of items as unknown[]) {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) fail('Cada línea debe ser un objeto con variant_id y quantity')
    const item = raw as Record<string, unknown>

    const variantId = item.variant_id
    if (typeof variantId !== 'string' || !UUID.test(variantId)) fail('Variante de producto no válida o inactiva')
    const variant = findActiveVariant(db, orgId, variantId)
    if (seen.has(variant.id)) fail('Cada variante solo puede aparecer una vez en la compra')
    seen.add(variant.id)

    const qty = toNumeric(item.quantity, 'La cantidad')
    if (qty === null) fail('La cantidad es obligatoria en cada línea')
    checkQuantity(qty, 'La cantidad de cada línea debe ser mayor a 0')

    const cost = toNumeric(item.unit_cost, 'El costo unitario') ?? variant.cost
    checkMoney(cost, 'El costo unitario')

    const line = round2(qty * cost)
    if (line >= 10_000_000_000) fail('El importe de la línea excede el máximo permitido')
    total = round2(total + line)
    if (total >= 10_000_000_000) fail('El total de la compra excede el máximo permitido')

    lines.push({ variant_id: variant.id, quantity: qty, unit_cost: cost, subtotal: line })
  }
  return { lines, total }
}

function itemsOf(db: DemoDb, poId: string): PurchaseItemRow[] {
  return db.purchase_order_items.filter((i) => i.purchase_order_id === poId)
}

function activeSupplier(db: DemoDb, orgId: string, supplierId: string): void {
  if (!db.suppliers.some((s) => s.id === supplierId && s.organization_id === orgId && s.is_active)) fail('Proveedor no válido o inactivo')
}

function activeWarehouse(db: DemoDb, orgId: string, warehouseId: string): void {
  if (!db.warehouses.some((w) => w.id === warehouseId && w.organization_id === orgId && w.is_active)) fail('Bodega no válida o inactiva')
}

function loadOrder(db: DemoDb, actor: Actor, poId: string): PurchaseOrderRow {
  const po = db.purchase_orders.find((p) => p.id === poId)
  if (!po || !isMember(actor, po.organization_id)) fail('Orden de compra no encontrada o sin permisos')
  return po
}

function loadDraft(db: DemoDb, actor: Actor, poId: string): PurchaseOrderRow {
  const po = loadOrder(db, actor, poId)
  assertCan(actor.role, 'purchases.write', MANAGE_MESSAGE)
  if (po.status !== 'draft') fail('Solo se pueden editar compras en borrador')
  return po
}

function insertLines(db: DemoDb, actor: Actor, poId: string, lines: BuiltLine[]): void {
  for (const l of lines) {
    insertAudited(db, actor, 'purchase_order_items', {
      id: newId(),
      organization_id: actor.orgId,
      purchase_order_id: poId,
      variant_id: l.variant_id,
      quantity: l.quantity,
      unit_cost: l.unit_cost,
      subtotal: l.subtotal,
      stock_qty: 0,
      previous_cost: null,
      created_at: nowIso(),
    })
  }
}

/** Suma al inventario una compra recién recibida (solo productos) y, si se pide, actualiza el costo de la variante. */
function purchaseStockIn(db: DemoDb, actor: Actor, po: PurchaseOrderRow, updateCost: boolean): void {
  if (po.status !== 'received') fail('La compra debe estar recibida para ingresar inventario')
  const items = itemsOf(db, po.id)
  if (items.some((i) => i.stock_qty > 0)) fail('El inventario de esta compra ya fue ingresado')

  for (const item of [...items].sort((a, b) => (a.variant_id < b.variant_id ? -1 : 1))) {
    const variant = db.product_variants.find((v) => v.id === item.variant_id)
    const product = variant ? db.products.find((p) => p.id === variant.product_id) : undefined
    if (!variant || product?.item_type !== 'product') continue

    applyStockMovement(db, actor, {
      orgId: po.organization_id,
      warehouseId: po.warehouse_id,
      variantId: item.variant_id,
      movementType: 'in',
      quantity: item.quantity,
      reason: `Compra ${po.po_number}`,
      referenceType: 'purchase_order',
      referenceId: po.id,
    })
    updateAudited(db, actor, 'purchase_order_items', item, {
      stock_qty: item.quantity,
      previous_cost: updateCost ? variant.cost : null,
    })
    if (updateCost) updateAudited(db, actor, 'product_variants', variant, { cost: item.unit_cost })
  }
}

/** Retira exactamente lo sumado al recibir y saca la compra de la cadena de costos de cada variante. */
function purchaseStockRevert(db: DemoDb, actor: Actor, po: PurchaseOrderRow): void {
  if (po.status !== 'cancelled') fail('La compra debe estar anulada para revertir inventario')
  const items = itemsOf(db, po.id).sort((a, b) => (a.variant_id < b.variant_id ? -1 : 1))

  // Comprueba que todo alcance antes de retirar nada.
  for (const item of items) {
    if (!(item.stock_qty > 0)) continue
    const level = db.stock_levels.find((l) => l.warehouse_id === po.warehouse_id && l.variant_id === item.variant_id)
    if (!level) continue
    if (level.quantity < item.stock_qty) {
      const variant = db.product_variants.find((v) => v.id === item.variant_id)
      const product = variant ? db.products.find((p) => p.id === variant.product_id) : undefined
      fail(
        `No se puede anular la compra ${po.po_number}: el stock de ${product?.name ?? ''} (${variant?.name ?? ''}) ya no alcanza ` +
          `(disponible: ${level.quantity.toFixed(3)}, a retirar: ${item.stock_qty.toFixed(3)})`,
      )
    }
  }

  for (const item of items) {
    if (!(item.stock_qty > 0)) continue
    applyStockMovement(
      db,
      actor,
      {
        orgId: po.organization_id,
        warehouseId: po.warehouse_id,
        variantId: item.variant_id,
        movementType: 'out',
        quantity: item.stock_qty,
        reason: `Anulación compra ${po.po_number}`,
        referenceType: 'purchase_cancel',
        referenceId: po.id,
      },
      true,
    )
    updateAudited(db, actor, 'purchase_order_items', item, { stock_qty: 0 })
  }

  for (const item of items) {
    if (item.previous_cost === null) continue
    const next = db.purchase_orders
      .filter((o) => o.id !== po.id && o.status === 'received' && (o.received_at ?? '') > (po.received_at ?? ''))
      .sort((a, b) => ((a.received_at ?? '') === (b.received_at ?? '') ? (a.id < b.id ? -1 : 1) : (a.received_at ?? '') < (b.received_at ?? '') ? -1 : 1))
      .map((o) => itemsOf(db, o.id).find((i) => i.variant_id === item.variant_id && i.previous_cost !== null))
      .find((i) => i !== undefined)

    if (next) {
      if (next.previous_cost === item.unit_cost) updateAudited(db, actor, 'purchase_order_items', next, { previous_cost: item.previous_cost })
    } else {
      const variant = db.product_variants.find((v) => v.id === item.variant_id)
      if (variant && variant.cost === item.unit_cost) updateAudited(db, actor, 'product_variants', variant, { cost: item.previous_cost })
    }
  }
}

// --- Crear y editar ------------------------------------------------------------------------------------------

export type CreatePurchaseInput = {
  orgId: string
  supplierId: string
  warehouseId: string
  items: PurchaseLineInput[]
  status?: 'draft' | 'received'
  paymentMethod?: PaymentMethod
  paymentStatus?: PaymentStatus | null
  paidAmount?: number | null
  updateCost?: boolean
  notes?: string | null
}

/** Crea una orden de compra (borrador o recibida, en una sola operación). Solo dueño y admin. */
export function createPurchaseOrderIn(db: DemoDb, actor: Actor, input: CreatePurchaseInput): PurchaseResult {
  const { orgId } = input
  assertCan(actor.role, 'purchases.write', 'Solo owner o admin pueden registrar compras')

  const status = input.status ?? 'received'
  const method = input.paymentMethod ?? 'transfer'
  if (!['draft', 'received'].includes(status)) fail('Estado inicial inválido (usa draft o received)')
  if (!PAYMENT_METHODS.includes(method)) fail('Método de pago inválido')
  const notes = nullIfBlank(input.notes)
  if (notes !== null && notes.length > 2000) fail('Las notas admiten como máximo 2000 caracteres')

  activeSupplier(db, orgId, input.supplierId)
  activeWarehouse(db, orgId, input.warehouseId)

  const built = buildPurchaseLines(db, orgId, input.items)
  const paymentStatus = (input.paymentStatus ?? (method === 'credit' ? 'pending' : 'paid')) as PaymentStatus
  const paid = resolvePaidAmount(paymentStatus, input.paidAmount ?? null, built.total, 'compra')

  let counter = db.purchase_counters.find((c) => c.organization_id === orgId)
  if (!counter) {
    counter = { organization_id: orgId, last_value: 0 }
    db.purchase_counters.push(counter)
  }
  counter.last_value += 1
  const poNumber = `OC-${String(counter.last_value).padStart(6, '0')}`

  const now = nowIso()
  const po: PurchaseOrderRow = {
    id: newId(),
    organization_id: orgId,
    po_number: poNumber,
    supplier_id: input.supplierId,
    warehouse_id: input.warehouseId,
    status,
    payment_method: method,
    payment_status: paymentStatus,
    paid_amount: paid,
    subtotal: built.total,
    total: built.total,
    notes,
    cancellation_reason: null,
    received_at: status === 'received' ? now : null,
    cancelled_at: null,
    cancelled_by: null,
    created_by: actor.userId,
    created_at: now,
    updated_at: now,
  }
  insertAudited(db, actor, 'purchase_orders', po)
  insertLines(db, actor, po.id, built.lines)

  if (status === 'received') {
    purchaseStockIn(db, actor, po, input.updateCost ?? true)
    recordDocumentMovement(db, actor, {
      type: 'expense',
      category: 'compras_inventario',
      amount: paid,
      paymentMethod: method,
      defaultMethod: 'transfer',
      description: `Pago compra ${poNumber}`,
      referenceType: 'purchase_order',
      referenceId: po.id,
    })
  }
  return { purchase_order_id: po.id, po_number: poNumber, status, total: built.total }
}

export function createPurchaseOrder(input: CreatePurchaseInput): PurchaseResult {
  return transact((db) => createPurchaseOrderIn(db, currentActor(db), input))
}

export type UpdatePurchaseDraftInput = {
  poId: string
  supplierId: string
  warehouseId: string
  paymentMethod: PaymentMethod
  paymentStatus?: PaymentStatus | null
  paidAmount?: number | null
  notes?: string | null
}

/** Edita la cabecera de un borrador (proveedor, bodega, pago y notas). */
export function updatePurchaseDraftIn(db: DemoDb, actor: Actor, input: UpdatePurchaseDraftInput): PurchaseResult {
  const po = loadDraft(db, actor, input.poId)

  if (!PAYMENT_METHODS.includes(input.paymentMethod)) fail('Método de pago inválido')
  const notes = nullIfBlank(input.notes)
  if (notes !== null && notes.length > 2000) fail('Las notas admiten como máximo 2000 caracteres')
  activeSupplier(db, po.organization_id, input.supplierId)
  activeWarehouse(db, po.organization_id, input.warehouseId)

  const total = itemsOf(db, po.id).reduce((acc, i) => round2(acc + i.subtotal), 0)
  const paymentStatus = (input.paymentStatus ?? (input.paymentMethod === 'credit' ? 'pending' : 'paid')) as PaymentStatus
  const paid = resolvePaidAmount(paymentStatus, input.paidAmount ?? null, total, 'compra')

  updateAudited(db, actor, 'purchase_orders', po, {
    supplier_id: input.supplierId,
    warehouse_id: input.warehouseId,
    payment_method: input.paymentMethod,
    payment_status: paymentStatus,
    paid_amount: paid,
    subtotal: total,
    total,
    notes,
  })
  return { purchase_order_id: po.id, po_number: po.po_number, status: 'draft', total }
}

export function updatePurchaseDraft(input: UpdatePurchaseDraftInput): PurchaseResult {
  return transact((db) => updatePurchaseDraftIn(db, currentActor(db), input))
}

/** Reemplaza las líneas de un borrador y recalcula los totales. */
export function setPurchaseItemsIn(db: DemoDb, actor: Actor, poId: string, items: PurchaseLineInput[]): PurchaseResult {
  const po = loadDraft(db, actor, poId)

  const built = buildPurchaseLines(db, po.organization_id, items)
  const paid = resolvePaidAmount(po.payment_status, po.payment_status === 'partial' ? po.paid_amount : null, built.total, 'compra')

  for (const old of itemsOf(db, po.id)) deleteAudited(db, actor, 'purchase_order_items', old)
  insertLines(db, actor, po.id, built.lines)
  updateAudited(db, actor, 'purchase_orders', po, { subtotal: built.total, total: built.total, paid_amount: paid })
  return { purchase_order_id: po.id, po_number: po.po_number, status: 'draft', total: built.total }
}

export function setPurchaseItems(poId: string, items: PurchaseLineInput[]): PurchaseResult {
  return transact((db) => setPurchaseItemsIn(db, currentActor(db), poId, items))
}

// --- Recibir, pagar, anular ----------------------------------------------------------------------------------

/** Recibe un borrador: suma el inventario y registra el egreso por lo pagado. */
export function receivePurchaseOrderIn(db: DemoDb, actor: Actor, poId: string, updateCost = true): PurchaseResult {
  const po = loadOrder(db, actor, poId)
  assertCan(actor.role, 'purchases.write', MANAGE_MESSAGE)
  if (po.status !== 'draft') fail('Solo se pueden recibir compras en borrador')

  activeSupplier(db, po.organization_id, po.supplier_id)
  activeWarehouse(db, po.organization_id, po.warehouse_id)

  const items = itemsOf(db, po.id)
  const inactive = items.some((i) => {
    const v = db.product_variants.find((x) => x.id === i.variant_id)
    const p = v ? db.products.find((x) => x.id === v.product_id) : undefined
    return !(v?.is_active && p?.is_active)
  })
  if (inactive) fail('Variante de producto no válida o inactiva')
  if (items.length === 0) fail('La compra debe incluir al menos un producto o servicio')

  const total = items.reduce((acc, i) => round2(acc + round2(i.quantity * i.unit_cost)), 0)
  const paid = resolvePaidAmount(po.payment_status, po.payment_status === 'partial' ? po.paid_amount : null, total, 'compra')

  updateAudited(db, actor, 'purchase_orders', po, {
    subtotal: total,
    total,
    paid_amount: paid,
    status: 'received',
    received_at: nowIso(),
  })
  purchaseStockIn(db, actor, po, updateCost)
  recordDocumentMovement(db, actor, {
    type: 'expense',
    category: 'compras_inventario',
    amount: paid,
    paymentMethod: po.payment_method,
    defaultMethod: 'transfer',
    description: `Pago compra ${po.po_number}`,
    referenceType: 'purchase_order',
    referenceId: po.id,
  })
  return { purchase_order_id: po.id, po_number: po.po_number, status: 'received', total, paid_amount: paid }
}

export function receivePurchaseOrder(poId: string, updateCost = true): PurchaseResult {
  return transact((db) => receivePurchaseOrderIn(db, currentActor(db), poId, updateCost))
}

export type PurchasePaymentResult = {
  purchase_order_id: string
  po_number: string
  paid_amount: number
  remaining_balance: number
  payment_status: PaymentStatus
}

/** Registra un pago (abono) sobre una compra recibida. Solo dueño y admin. */
export function recordPurchasePaymentIn(db: DemoDb, actor: Actor, input: {
  poId: string
  amount: number
  paymentMethod?: string
  notes?: string | null
}): PurchasePaymentResult {
  const po = db.purchase_orders.find((p) => p.id === input.poId)
  if (!po || !isMember(actor, po.organization_id) || (actor.role !== 'owner' && actor.role !== 'admin')) {
    fail('Orden de compra no encontrada o sin permisos financieros')
  }
  if (po.status !== 'received') fail('Solo se pueden registrar pagos sobre compras recibidas')
  if (po.payment_status === 'paid') fail('Esta compra ya está pagada en su totalidad')

  const amount = input.amount
  if (amount !== null && amount !== undefined) checkMoney(amount, 'El monto del pago')
  if (amount === null || amount === undefined || amount <= 0) fail('El monto del pago debe ser mayor a 0')

  const method = input.paymentMethod ?? 'transfer'
  if (!['cash', 'transfer', 'card'].includes(method)) fail('Método de pago inválido')
  const notes = nullIfBlank(input.notes)
  if (notes !== null && notes.length > 500) fail('Las notas admiten como máximo 500 caracteres')

  const newPaid = round2(po.paid_amount + amount)
  if (newPaid > po.total) fail('El pago supera el saldo pendiente de la compra')
  const status: PaymentStatus = newPaid === po.total ? 'paid' : 'partial'

  updateAudited(db, actor, 'purchase_orders', po, { paid_amount: newPaid, payment_status: status })
  recordDocumentMovement(db, actor, {
    type: 'expense',
    category: 'pago_proveedor',
    amount,
    paymentMethod: method,
    defaultMethod: 'transfer',
    description: notes ?? `Abono a compra ${po.po_number}`,
    referenceType: 'purchase_order',
    referenceId: po.id,
  })
  return {
    purchase_order_id: po.id,
    po_number: po.po_number,
    paid_amount: newPaid,
    remaining_balance: round2(po.total - newPaid),
    payment_status: status,
  }
}

export function recordPurchasePayment(input: {
  poId: string
  amount: number
  paymentMethod?: string
  notes?: string | null
}): PurchasePaymentResult {
  return transact((db) => recordPurchasePaymentIn(db, currentActor(db), input))
}

/** Anula una compra (borrador o recibida). Si estaba recibida retira lo ingresado y revierte lo pagado. */
export function cancelPurchaseOrderIn(db: DemoDb, actor: Actor, poId: string,
  reason?: string | null,): { purchase_order_id: string; po_number: string; status: 'cancelled'; stock_reverted: boolean } {
  const po = loadOrder(db, actor, poId)
  assertCan(actor.role, 'purchases.write', MANAGE_MESSAGE)
  if (po.status === 'cancelled') fail('La orden de compra ya está anulada')
  const text = nullIfBlank(reason)
  if (text !== null && text.length > 500) fail('El motivo de anulación admite como máximo 500 caracteres')

  const wasReceived = po.status === 'received'
  updateAudited(db, actor, 'purchase_orders', po, {
    status: 'cancelled',
    cancellation_reason: text,
    cancelled_at: nowIso(),
    cancelled_by: actor.userId,
  })

  if (wasReceived) {
    purchaseStockRevert(db, actor, po)
    recordDocumentMovement(db, actor, {
      type: 'income',
      category: 'anulacion_compra',
      amount: po.paid_amount,
      paymentMethod: po.payment_method,
      defaultMethod: 'transfer',
      description: `Reverso por anulación de compra ${po.po_number}`,
      referenceType: 'purchase_order',
      referenceId: po.id,
    })
  }
  return { purchase_order_id: po.id, po_number: po.po_number, status: 'cancelled', stock_reverted: wasReceived }
}

export function cancelPurchaseOrder(poId: string,
  reason?: string | null,): { purchase_order_id: string; po_number: string; status: 'cancelled'; stock_reverted: boolean } {
  return transact((db) => cancelPurchaseOrderIn(db, currentActor(db), poId, reason))
}
