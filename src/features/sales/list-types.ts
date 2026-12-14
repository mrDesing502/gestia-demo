import { PAYMENT_STATUSES, type PaymentStatus } from './types'

export const SALE_STATUSES = ['draft', 'confirmed', 'cancelled'] as const
export type SaleStatus = (typeof SALE_STATUSES)[number]
export const SALE_STATUS_LABELS: Record<SaleStatus, string> = { draft: 'Borrador', confirmed: 'Confirmada', cancelled: 'Anulada' }
export const PAYMENT_CHIP_LABELS: Record<PaymentStatus, string> = { paid: 'Pagada', partial: 'Parcial', pending: 'Pendiente' }

export function isSaleStatus(v: string | null): v is SaleStatus {
  return SALE_STATUSES.some((s) => s === v)
}
export function isPaymentStatus(v: string | null): v is PaymentStatus {
  return PAYMENT_STATUSES.some((s) => s === v)
}

export const SALES_PAGE_SIZE = 25

export type SaleListFilters = {
  q: string
  status: SaleStatus | null
  payment: PaymentStatus | null
  from: string
  to: string
  page: number
}

export type SaleListRow = {
  id: string
  saleNumber: string
  createdAt: string
  confirmedAt: string | null
  status: string
  paymentStatus: string
  total: number
  paidAmount: number
  customerName: string
  customerType: string | null
  nit: string
  warehouseName: string
}

export type SalesKpis = {
  soldTotal: number
  soldCount: number
  receivable: number
  receivableCount: number
  draftCount: number
  cancelledCount: number
}
