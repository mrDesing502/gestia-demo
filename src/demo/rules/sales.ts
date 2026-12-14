import type { CustomerRow, PaymentMethod, PaymentStatus, SaleItemRow, SaleRow, SaleStatus, VariantRow } from '../schema'
import { getDb, transact } from '../store'
import type { DemoDb } from '../store'
import { newId, nowIso, nullIfBlank, btrim, round2 } from '../util'
import { deleteAudited, insertAudited, updateAudited } from './audit'
import { currentActor, isMember, requireMember } from './context'
import type { Actor } from './context'
import { fail } from './errors'
import { applyStockMovement } from './inventory'
import { recordDocumentMovement } from './finance'
import { checkMoney, checkQuantity, resolvePaidAmount, toNumeric } from './money'
import { assertCan, isManager } from './permissions'
import { applySalePromotion } from './promotions'
import { localIso, validTimezone } from './time'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const NIT_LIMIT_MESSAGE = 'Las ventas mayores a Q2,500.00 requieren un NIT válido en el cliente (no CF)'
const PAYMENT_METHODS = ['cash', 'transfer', 'card', 'credit']

/** Línea de entrada, con la misma forma que recibe el servicio real. */
export type SaleLineInput = {
  variant_id: string
  quantity: number | string
  unit_price?: number | string | null
  discount?: number | string | null
}

export type LowStockAlert = {
  variant_id: string
  product_name: string
  variant_name: string
  new_quantity: number
  min_stock: number
}

export type SaleResult = {
  sale_id: string
  sale_number: string
  status: SaleStatus
  promotion_discount: number
  total: number
  low_stock_alerts?: LowStockAlert[]
  promotion_id?: string | null
}

type BuiltLine = { variant_id: string; quantity: number; unit_cost: number; unit_price: number; discount: number; subtotal: number }
type Built = { lines: BuiltLine[]; subtotal: number; discount_total: number; total: number }

// --- Internas ------------------------------------------------------------------------------------------------

/** Valida las líneas y aplica la tarifa (retail o wholesale). Solo dueño y admin cambian precio o descuento. */
function buildSaleLines(db: DemoDb, orgId: string, tier: string, items: unknown, canOverride: boolean): Built {
  if (!Array.isArray(items) || items.length === 0) fail('La venta debe incluir al menos un producto o servicio')
  if (items.length > 500) fail('La venta admite como máximo 500 líneas')

  const lines: BuiltLine[] = []
  let subtotal = 0
  let discountTotal = 0
  let total = 0

  for (const raw of items as unknown[]) {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) fail('Cada línea debe ser un objeto con variant_id y quantity')
    const item = raw as Record<string, unknown>

    const variantId = item.variant_id
    if (typeof variantId !== 'string' || !UUID.test(variantId)) fail('Variante de producto no válida o inactiva')
    const variant = findActiveVariant(db, orgId, variantId)

    const qty = toNumeric(item.quantity, 'La cantidad')
    if (qty === null) fail('La cantidad es obligatoria en cada línea')
    checkQuantity(qty, 'La cantidad de cada línea debe ser mayor a 0')

    const tariff = tier === 'wholesale' ? variant.wholesale_price : variant.price
    let price = toNumeric(item.unit_price, 'El precio unitario')
    if (price === null) {
      price = tariff
    } else {
      checkMoney(price, 'El precio unitario')
      if (price !== tariff && !canOverride) fail('Solo owner o admin pueden cambiar el precio de tarifa')
    }

    const discount = toNumeric(item.discount, 'El descuento') ?? 0
    checkMoney(discount, 'El descuento')
    if (discount !== 0 && !canOverride) fail('Solo owner o admin pueden aplicar descuentos')

    const gross = round2(qty * price)
    if (gross >= 10_000_000_000) fail('El importe de la línea excede el máximo permitido')
    const line = round2(gross - discount)
    if (line < 0) fail('El descuento no puede superar el subtotal de la línea')

    subtotal = round2(subtotal + gross)
    discountTotal = round2(discountTotal + discount)
    total = round2(total + line)
    if (subtotal >= 10_000_000_000) fail('El total de la venta excede el máximo permitido')

    lines.push({ variant_id: variant.id, quantity: qty, unit_cost: variant.cost, unit_price: price, discount, subtotal: line })
  }
  return { lines, subtotal, discount_total: discountTotal, total }
}

export function findActiveVariant(db: DemoDb, orgId: string, variantId: string): VariantRow {
  const variant = db.product_variants.find((v) => v.id === variantId && v.organization_id === orgId && v.is_active)
  const product = variant ? db.products.find((p) => p.id === variant.product_id && p.is_active) : undefined
  if (!variant || !product) fail('Variante de producto no válida o inactiva')
  return variant
}

function itemsOf(db: DemoDb, saleId: string): SaleItemRow[] {
  return db.sale_items.filter((i) => i.sale_id === saleId)
}

function nextNumber(db: DemoDb, orgId: string): number {
  let counter = db.sale_counters.find((c) => c.organization_id === orgId)
  if (!counter) {
    counter = { organization_id: orgId, last_value: 0 }
    db.sale_counters.push(counter)
  }
  counter.last_value += 1
  return counter.last_value
}

function insertLines(db: DemoDb, actor: Actor, saleId: string, lines: BuiltLine[]): void {
  for (const l of lines) {
    insertAudited(db, actor, 'sale_items', {
      id: newId(),
      organization_id: actor.orgId,
      sale_id: saleId,
      variant_id: l.variant_id,
      quantity: l.quantity,
      unit_cost: l.unit_cost,
      unit_price: l.unit_price,
      discount: l.discount,
      subtotal: l.subtotal,
      stock_qty: 0,
      created_at: nowIso(),
    })
  }
}

/** Totales desde las líneas guardadas: subtotal bruto, descuentos de línea y neto. */
function totalsFromItems(items: SaleItemRow[]): { subtotal: number; discount: number; base: number } {
  let subtotal = 0
  let discount = 0
  let base = 0
  for (const i of items) {
    subtotal = round2(subtotal + round2(i.quantity * i.unit_price))
    discount = round2(discount + i.discount)
    base = round2(base + i.subtotal)
  }
  return { subtotal, discount, base }
}

/** Descuenta el inventario de una venta recién confirmada (solo productos) y anota lo descontado en stock_qty. */
function saleStockOut(db: DemoDb, actor: Actor, sale: SaleRow): LowStockAlert[] {
  if (sale.status !== 'confirmed') fail('La venta debe estar confirmada para descontar inventario')
  const items = itemsOf(db, sale.id)
  if (items.some((i) => i.stock_qty > 0)) fail('El inventario de esta venta ya fue descontado')

  const alerts: LowStockAlert[] = []
  const ordered = [...items].sort((a, b) => (a.variant_id < b.variant_id ? -1 : a.variant_id > b.variant_id ? 1 : 0))
  for (const item of ordered) {
    const variant = db.product_variants.find((v) => v.id === item.variant_id)
    const product = variant ? db.products.find((p) => p.id === variant.product_id) : undefined
    if (!variant || !product || product.item_type !== 'product') continue

    const res = applyStockMovement(db, actor, {
      orgId: sale.organization_id,
      warehouseId: sale.warehouse_id,
      variantId: item.variant_id,
      movementType: 'out',
      quantity: item.quantity,
      reason: `Venta ${sale.sale_number}`,
      referenceType: 'sale',
      referenceId: sale.id,
    })
    updateAudited(db, actor, 'sale_items', item, { stock_qty: item.quantity })

    if (res.low_stock_alert) {
      alerts.push({
        variant_id: item.variant_id,
        product_name: product.name,
        variant_name: variant.name,
        new_quantity: res.new_quantity,
        min_stock: res.min_stock,
      })
    }
  }
  return alerts
}

/** Repone exactamente lo descontado (stock_qty) de una venta anulada, aunque la bodega esté inactiva. */
function saleStockRestore(db: DemoDb, actor: Actor, sale: SaleRow): void {
  if (sale.status !== 'cancelled') fail('La venta debe estar anulada para reponer inventario')
  const items = itemsOf(db, sale.id).filter((i) => i.stock_qty > 0)
  items.sort((a, b) => (a.variant_id < b.variant_id ? -1 : a.variant_id > b.variant_id ? 1 : 0))
  for (const item of items) {
    applyStockMovement(
      db,
      actor,
      {
        orgId: sale.organization_id,
        warehouseId: sale.warehouse_id,
        variantId: item.variant_id,
        movementType: 'in',
        quantity: item.stock_qty,
        reason: `Anulación venta ${sale.sale_number}`,
        referenceType: 'sale_cancel',
        referenceId: sale.id,
      },
      true,
    )
    updateAudited(db, actor, 'sale_items', item, { stock_qty: 0 })
  }
}

function activeCustomer(db: DemoDb, orgId: string, customerId: string): CustomerRow {
  const c = db.customers.find((x) => x.id === customerId && x.organization_id === orgId && x.is_active)
  if (!c) fail('Cliente no válido o inactivo')
  return c
}

function activeWarehouse(db: DemoDb, orgId: string, warehouseId: string): void {
  if (!db.warehouses.some((w) => w.id === warehouseId && w.organization_id === orgId && w.is_active)) {
    fail('Bodega no válida o inactiva')
  }
}

function loadSale(db: DemoDb, actor: Actor, saleId: string): SaleRow {
  const sale = db.sales.find((s) => s.id === saleId)
  if (!sale || !isMember(actor, sale.organization_id)) fail('Venta no encontrada o sin permisos')
  return sale
}

function loadEditableDraft(db: DemoDb, actor: Actor, saleId: string): SaleRow {
  const sale = loadSale(db, actor, saleId)
  assertCan(actor.role, 'sales.write', 'Solo owner o admin pueden editar ventas')
  if (sale.status !== 'draft') fail('Solo se pueden editar ventas en borrador')
  return sale
}

function defaultPaymentStatus(method: string, given: string | null | undefined): PaymentStatus {
  return (given ?? (method === 'credit' ? 'pending' : 'paid')) as PaymentStatus
}

/** Movimiento financiero por lo cobrado al confirmar una venta (equivale al disparador de ventas → finanzas). */
function syncIncome(db: DemoDb, actor: Actor, sale: SaleRow): void {
  recordDocumentMovement(db, actor, {
    type: 'income',
    category: 'ventas',
    amount: sale.paid_amount,
    paymentMethod: sale.payment_method,
    defaultMethod: 'cash',
    description: `Ingreso por venta ${sale.sale_number}`,
    referenceType: 'sale',
    referenceId: sale.id,
  })
}

// --- Crear ---------------------------------------------------------------------------------------------------

export type CreateSaleInput = {
  orgId: string
  customerId: string
  warehouseId: string
  items: SaleLineInput[]
  status?: 'draft' | 'confirmed'
  paymentMethod?: PaymentMethod
  paymentStatus?: PaymentStatus | null
  paidAmount?: number | null
  notes?: string | null
  promotionId?: string | null
}

/** Crea una venta con sus líneas (borrador o confirmada, en una sola operación). Solo dueño y admin. */
export function createSaleWithItemsIn(db: DemoDb, actor: Actor, input: CreateSaleInput): SaleResult {
  const { orgId } = input
  requireMember(actor, orgId)
  assertCan(actor.role, 'sales.write', 'Solo owner o admin pueden registrar ventas')

  const status = input.status ?? 'confirmed'
  const method = input.paymentMethod ?? 'cash'
  if (!['draft', 'confirmed'].includes(status)) fail('Estado inicial inválido (usa draft o confirmed)')
  if (!PAYMENT_METHODS.includes(method)) fail('Método de pago inválido')
  const notes = nullIfBlank(input.notes)
  if (notes !== null && notes.length > 2000) fail('Las notas admiten como máximo 2000 caracteres')

  const customer = activeCustomer(db, orgId, input.customerId)
  activeWarehouse(db, orgId, input.warehouseId)

  const built = buildSaleLines(db, orgId, customer.customer_type, input.items, isManager(actor.role))
  const seq = nextNumber(db, orgId)
  const saleNumber = `V-${String(seq).padStart(6, '0')}`

  const promo = applySalePromotion(db, actor, orgId, input.promotionId ?? null, customer.customer_type, built.total, status === 'confirmed')
  const total = round2(built.total - promo)
  if (total > 2500 && btrim(customer.nit).toUpperCase() === 'CF') fail(NIT_LIMIT_MESSAGE)

  const paymentStatus = defaultPaymentStatus(method, input.paymentStatus)
  const paid = resolvePaidAmount(paymentStatus, input.paidAmount ?? null, total)

  const now = nowIso()
  const sale: SaleRow = {
    id: newId(),
    organization_id: orgId,
    sale_number: saleNumber,
    customer_id: customer.id,
    warehouse_id: input.warehouseId,
    promotion_id: input.promotionId ?? null,
    price_tier: customer.customer_type,
    billing_name: btrim(customer.name),
    billing_nit: btrim(customer.nit),
    status,
    payment_method: method,
    payment_status: paymentStatus,
    paid_amount: paid,
    subtotal: built.subtotal,
    discount_total: round2(built.discount_total + promo),
    promotion_discount: promo,
    total,
    notes,
    cancellation_reason: null,
    confirmed_at: status === 'confirmed' ? now : null,
    cancelled_at: null,
    cancelled_by: null,
    created_by: actor.userId,
    created_at: now,
    updated_at: now,
  }
  insertAudited(db, actor, 'sales', sale)
  if (status === 'confirmed') syncIncome(db, actor, sale)
  insertLines(db, actor, sale.id, built.lines)

  const alerts = status === 'confirmed' ? saleStockOut(db, actor, sale) : []
  return { sale_id: sale.id, sale_number: saleNumber, status, promotion_discount: promo, total, low_stock_alerts: alerts }
}

export function createSaleWithItems(input: CreateSaleInput): SaleResult {
  return transact((db) => createSaleWithItemsIn(db, currentActor(db), input))
}

// --- Editar borrador -----------------------------------------------------------------------------------------

export type UpdateSaleDraftInput = {
  saleId: string
  customerId: string
  warehouseId: string
  paymentMethod: PaymentMethod
  paymentStatus?: PaymentStatus | null
  paidAmount?: number | null
  notes?: string | null
}

/** Edita la cabecera de un borrador (cliente, bodega, pago, notas). Si cambia el tipo de cliente, reajusta precios. */
export function updateSaleDraftIn(db: DemoDb, actor: Actor, input: UpdateSaleDraftInput): SaleResult {
  const sale = loadEditableDraft(db, actor, input.saleId)
  const orgId = sale.organization_id

  if (!PAYMENT_METHODS.includes(input.paymentMethod)) fail('Método de pago inválido')
  const notes = nullIfBlank(input.notes)
  if (notes !== null && notes.length > 2000) fail('Las notas admiten como máximo 2000 caracteres')

  const customer = activeCustomer(db, orgId, input.customerId)
  activeWarehouse(db, orgId, input.warehouseId)

  const items = itemsOf(db, sale.id)
  if (customer.customer_type !== sale.price_tier) {
    const tariff = (variantId: string) => {
      const v = db.product_variants.find((x) => x.id === variantId)
      return v ? (customer.customer_type === 'wholesale' ? v.wholesale_price : v.price) : 0
    }
    if (items.some((i) => round2(i.quantity * tariff(i.variant_id)) < i.discount)) {
      fail('El descuento no puede superar el subtotal de la línea')
    }
    for (const i of items) {
      const t = tariff(i.variant_id)
      updateAudited(db, actor, 'sale_items', i, { unit_price: t, subtotal: round2(round2(i.quantity * t) - i.discount) })
    }
  }

  const { subtotal, discount, base } = totalsFromItems(items)
  const promo = applySalePromotion(db, actor, orgId, sale.promotion_id, customer.customer_type, base, false)
  const total = round2(base - promo)
  if (total > 2500 && btrim(customer.nit).toUpperCase() === 'CF') fail(NIT_LIMIT_MESSAGE)

  const paymentStatus = defaultPaymentStatus(input.paymentMethod, input.paymentStatus)
  const paid = resolvePaidAmount(paymentStatus, input.paidAmount ?? null, total)

  updateAudited(db, actor, 'sales', sale, {
    customer_id: customer.id,
    warehouse_id: input.warehouseId,
    price_tier: customer.customer_type,
    billing_name: btrim(customer.name),
    billing_nit: btrim(customer.nit),
    payment_method: input.paymentMethod,
    payment_status: paymentStatus,
    paid_amount: paid,
    subtotal,
    discount_total: round2(discount + promo),
    promotion_discount: promo,
    total,
    notes,
  })
  return { sale_id: sale.id, sale_number: sale.sale_number, status: 'draft', promotion_discount: promo, total }
}

export function updateSaleDraft(input: UpdateSaleDraftInput): SaleResult {
  return transact((db) => updateSaleDraftIn(db, currentActor(db), input))
}

/** Reemplaza las líneas de un borrador y recalcula los totales. */
export function setSaleItemsIn(db: DemoDb, actor: Actor, saleId: string, items: SaleLineInput[]): SaleResult {
  const sale = loadEditableDraft(db, actor, saleId)

  const built = buildSaleLines(db, sale.organization_id, sale.price_tier, items, isManager(actor.role))
  const promo = applySalePromotion(db, actor, sale.organization_id, sale.promotion_id, sale.price_tier, built.total, false)
  const total = round2(built.total - promo)
  if (total > 2500 && btrim(sale.billing_nit).toUpperCase() === 'CF') fail(NIT_LIMIT_MESSAGE)

  const paid = resolvePaidAmount(sale.payment_status, sale.payment_status === 'partial' ? sale.paid_amount : null, total)

  for (const old of itemsOf(db, sale.id)) deleteAudited(db, actor, 'sale_items', old)
  insertLines(db, actor, sale.id, built.lines)

  updateAudited(db, actor, 'sales', sale, {
    subtotal: built.subtotal,
    discount_total: round2(built.discount_total + promo),
    promotion_discount: promo,
    total,
    paid_amount: paid,
  })
  return { sale_id: sale.id, sale_number: sale.sale_number, status: 'draft', promotion_discount: promo, total }
}

export function setSaleItems(saleId: string, items: SaleLineInput[]): SaleResult {
  return transact((db) => setSaleItemsIn(db, currentActor(db), saleId, items))
}

/** Aplica o quita (null) una promoción en un borrador. */
export function setSalePromotionIn(db: DemoDb, actor: Actor, saleId: string, promotionId: string | null): SaleResult {
  const sale = loadEditableDraft(db, actor, saleId)

  const { subtotal, discount, base } = totalsFromItems(itemsOf(db, sale.id))
  const promo = applySalePromotion(db, actor, sale.organization_id, promotionId, sale.price_tier, base, false)
  const total = round2(base - promo)
  if (total > 2500 && btrim(sale.billing_nit).toUpperCase() === 'CF') fail(NIT_LIMIT_MESSAGE)

  const paid = resolvePaidAmount(sale.payment_status, sale.payment_status === 'partial' ? sale.paid_amount : null, total)

  updateAudited(db, actor, 'sales', sale, {
    promotion_id: promotionId,
    subtotal,
    discount_total: round2(discount + promo),
    promotion_discount: promo,
    total,
    paid_amount: paid,
  })
  return { sale_id: sale.id, sale_number: sale.sale_number, status: 'draft', promotion_id: promotionId, promotion_discount: promo, total }
}

export function setSalePromotion(saleId: string, promotionId: string | null): SaleResult {
  return transact((db) => setSalePromotionIn(db, currentActor(db), saleId, promotionId))
}

// --- Confirmar, cobrar, anular -------------------------------------------------------------------------------

/** Confirma un borrador: revalida todo, descuenta el inventario y registra el ingreso por lo cobrado. */
export function confirmSaleIn(db: DemoDb, actor: Actor, saleId: string): SaleResult {
  const sale = loadSale(db, actor, saleId)
  assertCan(actor.role, 'sales.write', 'Solo owner o admin pueden confirmar ventas')
  if (sale.status !== 'draft') fail('Solo se pueden confirmar ventas en borrador')

  const customer = activeCustomer(db, sale.organization_id, sale.customer_id)
  activeWarehouse(db, sale.organization_id, sale.warehouse_id)

  const items = itemsOf(db, sale.id)
  const inactive = items.some((i) => {
    const v = db.product_variants.find((x) => x.id === i.variant_id)
    const p = v ? db.products.find((x) => x.id === v.product_id) : undefined
    return !(v?.is_active && p?.is_active)
  })
  if (inactive) fail('Variante de producto no válida o inactiva')
  if (items.length === 0) fail('La venta debe incluir al menos un producto o servicio')

  const { subtotal, discount, base } = totalsFromItems(items)
  const promo = applySalePromotion(db, actor, sale.organization_id, sale.promotion_id, sale.price_tier, base, true)
  const total = round2(base - promo)
  if (total > 2500 && btrim(customer.nit).toUpperCase() === 'CF') fail(NIT_LIMIT_MESSAGE)

  const paid = resolvePaidAmount(sale.payment_status, sale.payment_status === 'partial' ? sale.paid_amount : null, total)

  updateAudited(db, actor, 'sales', sale, {
    billing_name: btrim(customer.name),
    billing_nit: btrim(customer.nit),
    subtotal,
    discount_total: round2(discount + promo),
    promotion_discount: promo,
    total,
    paid_amount: paid,
    status: 'confirmed',
    confirmed_at: nowIso(),
  })
  syncIncome(db, actor, sale)
  const alerts = saleStockOut(db, actor, sale)
  return { sale_id: sale.id, sale_number: sale.sale_number, status: 'confirmed', promotion_discount: promo, total, low_stock_alerts: alerts }
}

export function confirmSale(saleId: string): SaleResult {
  return transact((db) => confirmSaleIn(db, currentActor(db), saleId))
}

export type PaymentResult = {
  sale_id: string
  sale_number: string
  paid_amount: number
  remaining_balance: number
  payment_status: PaymentStatus
}

/** Registra un cobro (abono) sobre una venta confirmada. Solo dueño y admin. */
export function recordSalePaymentIn(db: DemoDb, actor: Actor, input: { saleId: string; amount: number; paymentMethod?: string; notes?: string | null }): PaymentResult {
  const sale = db.sales.find((s) => s.id === input.saleId)
  if (!sale || !isMember(actor, sale.organization_id) || !isManager(actor.role)) {
    fail('Venta no encontrada o sin permisos financieros')
  }

  if (sale.status !== 'confirmed') fail('Solo se pueden registrar abonos sobre ventas confirmadas')
  if (sale.payment_status === 'paid') fail('Esta venta ya está pagada en su totalidad')

  const amount = input.amount
  if (amount !== null && amount !== undefined) checkMoney(amount, 'El monto del abono')
  if (amount === null || amount === undefined || amount <= 0) fail('El monto del abono debe ser mayor a 0')

  const method = input.paymentMethod ?? 'transfer'
  if (!['cash', 'transfer', 'card'].includes(method)) fail('Método de pago inválido')
  const notes = nullIfBlank(input.notes)
  if (notes !== null && notes.length > 500) fail('Las notas admiten como máximo 500 caracteres')

  const newPaid = round2(sale.paid_amount + amount)
  if (newPaid > sale.total) fail('El abono supera el saldo pendiente de la venta')
  const status: PaymentStatus = newPaid === sale.total ? 'paid' : 'partial'

  updateAudited(db, actor, 'sales', sale, { paid_amount: newPaid, payment_status: status })
  recordDocumentMovement(db, actor, {
    type: 'income',
    category: 'cobro_credito',
    amount,
    paymentMethod: method,
    defaultMethod: 'transfer',
    description: notes ?? `Abono a venta ${sale.sale_number}`,
    referenceType: 'sale',
    referenceId: sale.id,
  })
  return {
    sale_id: sale.id,
    sale_number: sale.sale_number,
    paid_amount: newPaid,
    remaining_balance: round2(sale.total - newPaid),
    payment_status: status,
  }
}

export function recordSalePayment(input: { saleId: string; amount: number; paymentMethod?: string; notes?: string | null }): PaymentResult {
  return transact((db) => recordSalePaymentIn(db, currentActor(db), input))
}

/** Anula una venta (borrador o confirmada). Si estaba confirmada repone el inventario y revierte lo cobrado. */
export function cancelSaleIn(db: DemoDb, actor: Actor, saleId: string, reason?: string | null): { sale_id: string; sale_number: string; status: 'cancelled'; stock_restored: boolean } {
  const sale = loadSale(db, actor, saleId)
  assertCan(actor.role, 'sales.cancel', 'Solo owner o admin pueden anular ventas')
  if (sale.status === 'cancelled') fail('La venta ya está anulada')
  const text = nullIfBlank(reason)
  if (text !== null && text.length > 500) fail('El motivo de anulación admite como máximo 500 caracteres')

  const wasConfirmed = sale.status === 'confirmed'
  const paidBefore = sale.paid_amount

  if (wasConfirmed && sale.promotion_id !== null) {
    const promo = db.promotions.find((p) => p.id === sale.promotion_id)
    if (promo) updateAudited(db, actor, 'promotions', promo, { uses_count: Math.max(promo.uses_count - 1, 0) })
  }

  updateAudited(db, actor, 'sales', sale, {
    status: 'cancelled',
    cancellation_reason: text,
    cancelled_at: nowIso(),
    cancelled_by: actor.userId,
  })

  if (wasConfirmed) {
    recordDocumentMovement(db, actor, {
      type: 'expense',
      category: 'anulacion_venta',
      amount: paidBefore,
      paymentMethod: sale.payment_method,
      defaultMethod: 'cash',
      description: `Reverso por anulación de venta ${sale.sale_number}`,
      referenceType: 'sale',
      referenceId: sale.id,
    })
    saleStockRestore(db, actor, sale)
  }
  return { sale_id: sale.id, sale_number: sale.sale_number, status: 'cancelled', stock_restored: wasConfirmed }
}

export function cancelSale(saleId: string, reason?: string | null): { sale_id: string; sale_number: string; status: 'cancelled'; stock_restored: boolean } {
  return transact((db) => cancelSaleIn(db, currentActor(db), saleId, reason))
}

// --- Recibo y despacho ---------------------------------------------------------------------------------------

export type Receipt = {
  receipt_number: string
  organization: { id: string; name: string; currency: string; timezone: string }
  sale: {
    id: string
    sale_number: string
    status: SaleStatus
    created_at: string | null
    confirmed_at: string | null
    cancelled_at: string | null
    cancellation_reason: string | null
    payment_method: string
    payment_status: string
    billing_name: string
    billing_nit: string
    notes: string | null
    subtotal: number
    discount_total: number
    total: number
    paid_amount: number
    balance: number
  }
  customer: { id: string; name: string; nit: string; phone: string | null; email: string | null; address: string | null } | null
  items: Array<{
    product_name: string
    variant_name: string
    sku: string | null
    quantity: number
    unit_price: number
    discount: number
    line_total: number
  }>
}

/** Recibo de una venta confirmada o anulada (solo dueño y admin; fechas en la hora del negocio, sin zona). */
export function getSaleReceipt(saleId: string): Receipt {
  const db = getDb()
  const actor = currentActor(db)
  const sale = db.sales.find((s) => s.id === saleId)
  if (!sale || !isManager(actor.role) || !isMember(actor, sale.organization_id)) fail('Venta no encontrada o sin permisos')
  if (sale.status === 'draft') fail('Una venta en borrador no tiene recibo; confírmala primero')

  const org = db.organizations.find((o) => o.id === sale.organization_id)
  if (!org) fail('Venta no encontrada o sin permisos')
  const tz = validTimezone(org.timezone)
  const cust = db.customers.find((c) => c.id === sale.customer_id && c.organization_id === sale.organization_id) ?? null

  const items = itemsOf(db, sale.id)
    .slice()
    .sort((a, b) => (a.created_at === b.created_at ? (a.id < b.id ? -1 : 1) : a.created_at < b.created_at ? -1 : 1))
    .map((i) => {
      const v = db.product_variants.find((x) => x.id === i.variant_id)
      const p = v ? db.products.find((x) => x.id === v.product_id) : undefined
      return {
        product_name: p?.name ?? '',
        variant_name: v?.name ?? '',
        sku: v?.sku ?? null,
        quantity: i.quantity,
        unit_price: i.unit_price,
        discount: i.discount,
        line_total: i.subtotal,
      }
    })

  return {
    receipt_number: sale.sale_number,
    organization: { id: org.id, name: org.name, currency: org.currency, timezone: tz },
    sale: {
      id: sale.id,
      sale_number: sale.sale_number,
      status: sale.status,
      created_at: localIso(sale.created_at, tz),
      confirmed_at: localIso(sale.confirmed_at, tz),
      cancelled_at: localIso(sale.cancelled_at, tz),
      cancellation_reason: sale.cancellation_reason,
      payment_method: sale.payment_method,
      payment_status: sale.payment_status,
      billing_name: sale.billing_name,
      billing_nit: sale.billing_nit,
      notes: sale.notes,
      subtotal: sale.subtotal,
      discount_total: sale.discount_total,
      total: sale.total,
      paid_amount: sale.paid_amount,
      balance: round2(sale.total - sale.paid_amount),
    },
    customer: cust
      ? { id: cust.id, name: cust.name, nit: cust.nit, phone: cust.phone, email: cust.email, address: cust.address }
      : null,
    items,
  }
}

export type DispatchOrderRow = {
  sale_id: string
  sale_number: string
  status: SaleStatus
  order_date: string
  created_at: string
  confirmed_at: string | null
  cancelled_at: string | null
  customer_id: string
  customer_name: string
  customer_phone: string | null
  customer_email: string | null
  customer_address: string | null
  customer_department: string | null
  warehouse_id: string
  warehouse_name: string
  items: Array<{
    sale_item_id: string
    variant_id: string
    product_id: string
    product_name: string
    variant_name: string
    sku: string | null
    item_type: string
    quantity: number
  }>
}

/**
 * Pedidos para despachar (cualquier miembro, sin montos). Filtros opcionales por estado, bodega y rango de fechas
 * sobre la fecha del pedido; más recientes primero.
 */
export function listDispatchOrders(input: {
  orgId: string
  status?: SaleStatus | null
  warehouseId?: string | null
  from?: string | null
  to?: string | null
  limit?: number
  offset?: number
}): DispatchOrderRow[] {
  const db = getDb()
  const actor = currentActor(db)
  requireMember(actor, input.orgId)

  const limit = input.limit ?? 50
  const offset = input.offset ?? 0
  if (input.status && !['draft', 'confirmed', 'cancelled'].includes(input.status)) {
    fail('Estado inválido (usa draft, confirmed o cancelled)')
  }
  const from = input.from ? new Date(input.from).getTime() : null
  const to = input.to ? new Date(input.to).getTime() : null
  if (from !== null && to !== null && from > to) fail('La fecha de inicio no puede ser posterior a la fecha de fin')
  if (limit < 1 || limit > 200) fail('El límite debe estar entre 1 y 200')
  if (offset < 0) fail('El desplazamiento no puede ser negativo')

  const rows = db.sales
    .filter((s) => {
      if (s.organization_id !== input.orgId) return false
      if (input.status && s.status !== input.status) return false
      if (input.warehouseId && s.warehouse_id !== input.warehouseId) return false
      const t = new Date(s.confirmed_at ?? s.created_at).getTime()
      if (from !== null && t < from) return false
      if (to !== null && t > to) return false
      return true
    })
    .sort((a, b) => {
      const da = a.confirmed_at ?? a.created_at
      const dbb = b.confirmed_at ?? b.created_at
      if (da !== dbb) return da < dbb ? 1 : -1
      return a.sale_number < b.sale_number ? 1 : -1
    })
    .slice(offset, offset + limit)

  return rows.map((s) => {
    const c = db.customers.find((x) => x.id === s.customer_id)
    const w = db.warehouses.find((x) => x.id === s.warehouse_id)
    const items = itemsOf(db, s.id)
      .map((i) => {
        const v = db.product_variants.find((x) => x.id === i.variant_id)
        const p = v ? db.products.find((x) => x.id === v.product_id) : undefined
        return {
          sale_item_id: i.id,
          variant_id: i.variant_id,
          product_id: p?.id ?? '',
          product_name: p?.name ?? '',
          variant_name: v?.name ?? '',
          sku: v?.sku ?? null,
          item_type: p?.item_type ?? 'product',
          quantity: i.quantity,
        }
      })
      .sort((a, b) => a.product_name.localeCompare(b.product_name) || a.variant_name.localeCompare(b.variant_name) || a.sale_item_id.localeCompare(b.sale_item_id))
    return {
      sale_id: s.id,
      sale_number: s.sale_number,
      status: s.status,
      order_date: s.confirmed_at ?? s.created_at,
      created_at: s.created_at,
      confirmed_at: s.confirmed_at,
      cancelled_at: s.cancelled_at,
      customer_id: s.customer_id,
      customer_name: c?.name ?? '',
      customer_phone: c?.phone ?? null,
      customer_email: c?.email ?? null,
      customer_address: c?.address ?? null,
      customer_department: c?.department ?? null,
      warehouse_id: s.warehouse_id,
      warehouse_name: w?.name ?? '',
      items,
    }
  })
}
