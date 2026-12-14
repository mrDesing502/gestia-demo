import type { Customer } from '@/features/customers/types'
import { parseQuantity, type SaleHeaderValues } from './schemas'
import type { SaveDraftInput } from './sales-queries'
import { isPaymentMethod, isPaymentStatus, type PaymentMethod, type PaymentStatus, type PriceTier, type SaleLine, type SavedDraft } from './types'

export function tierOf(customer: Customer | null): PriceTier {
  return customer?.customer_type === 'wholesale' ? 'wholesale' : 'retail'
}

/** Huella de lo que hay en pantalla; si coincide con la de lo guardado, no hay cambios pendientes. */
export function draftKey(values: SaleHeaderValues, customerId: string | null, lines: SaleLine[]): string {
  return JSON.stringify({
    c: customerId,
    w: values.warehouseId,
    p: values.promotionId,
    m: values.paymentMethod,
    s: values.paymentStatus,
    a: values.paymentStatus === 'partial' ? values.paidAmount.trim() : '',
    n: values.notes.trim(),
    l: lines.map((l) => [l.variant.id, parseQuantity(l.qty) ?? l.qty.trim()]),
  })
}

export function linesFromDraft(draft: SavedDraft | null): SaleLine[] {
  return (draft?.items ?? []).map((i) => ({ variant: i.variant, qty: String(Number(i.quantity)) }))
}

export function valuesFromDraft(draft: SavedDraft | null, customerId: string, warehouseId: string): SaleHeaderValues {
  const sale = draft?.sale
  if (!sale) {
    return { customerId, warehouseId, promotionId: '', paymentMethod: 'cash', paymentStatus: 'paid', paidAmount: '', notes: '' }
  }
  const method: PaymentMethod = isPaymentMethod(sale.payment_method) ? sale.payment_method : 'cash'
  const status: PaymentStatus = isPaymentStatus(sale.payment_status) ? sale.payment_status : 'paid'
  return {
    customerId: sale.customer_id,
    warehouseId: sale.warehouse_id,
    promotionId: sale.promotion_id ?? '',
    paymentMethod: method,
    paymentStatus: status,
    paidAmount: status === 'partial' ? String(Number(sale.paid_amount)) : '',
    notes: sale.notes ?? '',
  }
}

export function buildSaveInput(
  saleId: string | null,
  saved: SavedDraft | null,
  values: SaleHeaderValues,
  customer: Customer,
  lines: SaleLine[],
): SaveDraftInput {
  return {
    saleId,
    saved: saved ? { tier: saved.sale.price_tier, promotionId: saved.sale.promotion_id } : null,
    customerId: customer.id,
    customerTier: customer.customer_type,
    warehouseId: values.warehouseId,
    promotionId: values.promotionId || null,
    items: lines.map((l) => ({ variantId: l.variant.id, quantity: parseQuantity(l.qty) ?? 0 })),
    paymentMethod: values.paymentMethod,
    paymentStatus: values.paymentStatus,
    paidAmount: values.paymentStatus === 'partial' ? Number(values.paidAmount) : null,
    notes: values.notes.trim() || null,
  }
}
