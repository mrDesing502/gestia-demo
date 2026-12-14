export type SaleDetailLine = {
  id: string
  sku: string | null
  productName: string
  variantName: string
  quantity: number
  unitPrice: number
  /** Descuento de la línea en quetzales (no es porcentaje) */
  discount: number
  /** Importe neto de la línea (cantidad × precio − descuento) */
  subtotal: number
}

export type SaleDetail = {
  id: string
  saleNumber: string
  status: string
  paymentStatus: string
  priceTier: string
  createdAt: string
  confirmedAt: string | null
  cancelledAt: string | null
  cancellationReason: string | null
  notes: string | null
  billingName: string
  billingNit: string
  subtotal: number
  /** Incluye el descuento de la promoción */
  discountTotal: number
  promotionDiscount: number
  total: number
  paidAmount: number
  customer: { id: string; name: string; nit: string; phone: string | null } | null
  warehouseName: string
  promotionName: string | null
  lines: SaleDetailLine[]
}

/** initial = pago al confirmar, installment = abono posterior, reversal = reverso por anulación (egreso). */
export type SalePaymentKind = 'initial' | 'installment' | 'reversal'

export type SalePayment = {
  id: string
  kind: SalePaymentKind
  amount: number
  method: string
  description: string
  date: string
}
