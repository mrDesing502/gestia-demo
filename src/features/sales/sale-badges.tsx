import { CircleCheckIcon, CircleDashedIcon, CircleOffIcon, PencilLineIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { PAYMENT_STATUS_LABELS } from './types'
import { isPaymentStatus } from './list-types'
import { SALE_STATUS_LABELS, isSaleStatus } from './list-types'

export function SaleStatusBadge({ status }: { status: string }) {
  if (!isSaleStatus(status)) return <Badge variant="outline">{status}</Badge>
  const tone = { draft: 'bg-muted text-muted-foreground', confirmed: 'bg-success-subtle text-success', cancelled: 'bg-destructive-subtle text-destructive' }[status]
  const Icon = { draft: PencilLineIcon, confirmed: CircleCheckIcon, cancelled: CircleOffIcon }[status]
  return (
    <Badge className={tone}>
      <Icon aria-hidden="true" />
      {SALE_STATUS_LABELS[status]}
    </Badge>
  )
}

/** Solo las confirmadas tienen estado de pago; en borrador y anulada se muestra «—». */
export function PaymentBadge({ status, saleStatus }: { status: string; saleStatus: string }) {
  if (saleStatus !== 'confirmed' || !isPaymentStatus(status)) return <span className="text-muted-foreground">—</span>
  const tone = { paid: 'bg-success-subtle text-success', partial: 'bg-warning-subtle text-warning', pending: 'bg-info-subtle text-info' }[status]
  const Icon = status === 'paid' ? CircleCheckIcon : CircleDashedIcon
  return (
    <Badge className={tone}>
      <Icon aria-hidden="true" />
      {PAYMENT_STATUS_LABELS[status]}
    </Badge>
  )
}
