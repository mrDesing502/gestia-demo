import { isPaymentMethod, isPaymentStatus, type PaymentMethod, type PaymentStatus } from '@/features/sales/types'
import type { SavePurchaseInput } from './purchase-queries'
import { parseCost, parseQuantity, type PurchaseHeaderValues } from './schemas'
import type { PurchaseLine, SavedPurchase } from './types'

/** Huella de lo que hay en pantalla; si coincide con la de lo guardado, no hay cambios pendientes. «Actualizar costo» no se guarda en el borrador. */
export function draftKey(values: PurchaseHeaderValues, supplierId: string | null, lines: PurchaseLine[]): string {
  return JSON.stringify({
    s: supplierId,
    w: values.warehouseId,
    m: values.paymentMethod,
    p: values.paymentStatus,
    a: values.paymentStatus === 'partial' ? values.paidAmount.trim() : '',
    n: values.notes.trim(),
    l: lines.map((l) => [l.variant.id, parseQuantity(l.qty) ?? l.qty.trim(), parseCost(l.cost) ?? l.cost.trim()]),
  })
}

export function linesFromDraft(draft: SavedPurchase | null): PurchaseLine[] {
  return (draft?.items ?? []).map((i) => ({ variant: i.variant, qty: String(Number(i.quantity)), cost: String(Number(i.unit_cost)) }))
}

export function valuesFromDraft(draft: SavedPurchase | null, supplierId: string, warehouseId: string): PurchaseHeaderValues {
  const order = draft?.order
  if (!order) {
    return { supplierId, warehouseId, paymentMethod: 'transfer', paymentStatus: 'paid', paidAmount: '', updateCost: true, notes: '' }
  }
  const method: PaymentMethod = isPaymentMethod(order.payment_method) ? order.payment_method : 'transfer'
  const status: PaymentStatus = isPaymentStatus(order.payment_status) ? order.payment_status : 'paid'
  return {
    supplierId: order.supplier_id,
    warehouseId: order.warehouse_id,
    paymentMethod: method,
    paymentStatus: status,
    paidAmount: status === 'partial' ? String(Number(order.paid_amount)) : '',
    updateCost: true,
    notes: order.notes ?? '',
  }
}

export function buildSaveInput(saved: SavedPurchase | null, values: PurchaseHeaderValues, supplierId: string, lines: PurchaseLine[]): SavePurchaseInput {
  return {
    poId: saved?.order.id ?? null,
    savedPaymentStatus: saved?.order.payment_status ?? null,
    supplierId,
    warehouseId: values.warehouseId,
    items: lines.map((l) => ({ variantId: l.variant.id, quantity: parseQuantity(l.qty) ?? 0, unitCost: parseCost(l.cost) ?? 0 })),
    paymentMethod: values.paymentMethod,
    paymentStatus: values.paymentStatus,
    paidAmount: values.paymentStatus === 'partial' ? Number(values.paidAmount) : null,
    notes: values.notes.trim() || null,
    updateCost: values.updateCost,
  }
}
