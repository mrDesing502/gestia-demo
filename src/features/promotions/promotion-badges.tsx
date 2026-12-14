import { CalendarClockIcon, CircleCheckIcon, CircleOffIcon, ClockAlertIcon, PackageXIcon, type LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { STATUS_LABELS, type PromotionStatus } from './types'

const STYLE: Record<PromotionStatus, { icon: LucideIcon; className: string }> = {
  active: { icon: CircleCheckIcon, className: 'bg-success-subtle text-success' },
  scheduled: { icon: CalendarClockIcon, className: 'bg-info-subtle text-info' },
  expired: { icon: ClockAlertIcon, className: 'bg-warning-subtle text-warning' },
  exhausted: { icon: PackageXIcon, className: 'bg-warning-subtle text-warning' },
  inactive: { icon: CircleOffIcon, className: 'bg-muted text-muted-foreground' },
}

/** Estado visible de la promoción: icono + texto (nunca solo color). */
export function PromotionStatusBadge({ status }: { status: PromotionStatus }) {
  const { icon: Icon, className } = STYLE[status]
  return (
    <Badge className={className}>
      <Icon aria-hidden="true" />
      {STATUS_LABELS[status]}
    </Badge>
  )
}
