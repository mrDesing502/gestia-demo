export type PurchaseDetailLine = {
  id: string
  sku: string | null
  productName: string
  variantName: string
  quantity: number
  unitCost: number
  subtotal: number
}

export type PurchaseDetail = {
  id: string
  poNumber: string
  status: string
  paymentStatus: string
  paymentMethod: string
  createdAt: string
  receivedAt: string | null
  cancelledAt: string | null
  cancellationReason: string | null
  notes: string | null
  total: number
  paidAmount: number
  supplier: { id: string; name: string; nit: string; phone: string | null }
  warehouseName: string
  lines: PurchaseDetailLine[]
}

/** initial = pago al recibir, installment = abono posterior, reversal = reintegro por anulación (ingreso). */
export type PurchasePaymentKind = 'initial' | 'installment' | 'reversal'

export type PurchasePayment = {
  id: string
  kind: PurchasePaymentKind
  amount: number
  method: string
  description: string
  date: string
}

export function purchaseBalance(total: number, paid: number): number {
  return Math.max(0, Math.round((total - paid) * 100) / 100)
}
