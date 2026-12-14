import type { PaymentStatus } from './types'

export const PURCHASE_STATUSES = ['draft', 'received', 'cancelled'] as const
export type PurchaseStatus = (typeof PURCHASE_STATUSES)[number]
export const PURCHASE_STATUS_LABELS: Record<PurchaseStatus, string> = { draft: 'Borrador', received: 'Recibida', cancelled: 'Anulada' }

export function isPurchaseStatus(v: string | null): v is PurchaseStatus {
  return PURCHASE_STATUSES.some((s) => s === v)
}

export const PURCHASES_PAGE_SIZE = 25

export type PurchaseListFilters = {
  q: string
  status: PurchaseStatus | null
  payment: PaymentStatus | null
  from: string
  to: string
  page: number
}

export type PurchaseListRow = {
  id: string
  poNumber: string
  createdAt: string
  receivedAt: string | null
  status: string
  paymentStatus: string
  total: number
  paidAmount: number
  supplierName: string
  supplierNit: string
  warehouseName: string
}
