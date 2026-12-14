import { CircleCheckIcon, CircleDashedIcon, CircleOffIcon, PencilLineIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { isPaymentStatus } from '@/features/sales/list-types'
import { PAYMENT_STATUS_LABELS } from '@/features/sales/types'
import { isPurchaseStatus, PURCHASE_STATUS_LABELS } from './list-types'

export function PurchaseStatusBadge({ status }: { status: string }) {
  if (!isPurchaseStatus(status)) return <Badge variant="outline">{status}</Badge>
  const tone = { draft: 'bg-muted text-muted-foreground', received: 'bg-success-subtle text-success', cancelled: 'bg-destructive-subtle text-destructive' }[status]
  const Icon = { draft: PencilLineIcon, received: CircleCheckIcon, cancelled: CircleOffIcon }[status]
  return (
    <Badge className={tone}>
      <Icon aria-hidden="true" />
      {PURCHASE_STATUS_LABELS[status]}
    </Badge>
  )
}

/** Solo las recibidas tienen estado de pago visible; en borrador y anulada se muestra «—». */
export function PurchasePaymentBadge({ status, purchaseStatus }: { status: string; purchaseStatus: string }) {
  if (purchaseStatus !== 'received' || !isPaymentStatus(status)) return <span className="text-muted-foreground">—</span>
  const tone = { paid: 'bg-success-subtle text-success', partial: 'bg-warning-subtle text-warning', pending: 'bg-info-subtle text-info' }[status]
  const Icon = status === 'paid' ? CircleCheckIcon : CircleDashedIcon
  return (
    <Badge className={tone}>
      <Icon aria-hidden="true" />
      {PAYMENT_STATUS_LABELS[status]}
    </Badge>
  )
}
