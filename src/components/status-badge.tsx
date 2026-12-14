import { CircleCheckIcon, CircleOffIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

/** Estado activo/inactivo: icono + texto (nunca solo color). */
export function StatusBadge({ active }: { active: boolean }) {
  return active ? (
    <Badge className="bg-success-subtle text-success">
      <CircleCheckIcon aria-hidden="true" />
      Activo
    </Badge>
  ) : (
    <Badge className="bg-muted text-muted-foreground">
      <CircleOffIcon aria-hidden="true" />
      Inactivo
    </Badge>
  )
}
