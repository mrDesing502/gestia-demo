import { Badge } from '@/components/ui/badge'
import { ROLE_LABELS, type Role } from '@/config/roles'
import { cn } from '@/lib/utils'

const TONES: Record<Role, string> = {
  owner: 'bg-secondary text-secondary-foreground',
  admin: 'bg-success-subtle text-success',
  staff: 'bg-muted text-muted-foreground',
}

export function RoleBadge({ role, className }: { role: Role; className?: string }) {
  return <Badge className={cn(TONES[role], className)}>{ROLE_LABELS[role]}</Badge>
}
