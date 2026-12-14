import { CornerDownRightIcon } from 'lucide-react'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'

type Props = {
  name: string
  depth?: number
  active: boolean
  count: number
  canEdit: boolean
  busy: boolean
  onEdit: () => void
  onToggle: (active: boolean) => void
}

/** Fila de categoría o marca: nombre, estado, cuántos productos y acciones (solo owner/admin). */
export function TaxonomyRow({ name, depth = 0, active, count, canEdit, busy, onEdit, onToggle }: Props) {
  return (
    <li className="flex items-center justify-between gap-3 py-2.5">
      <div className="flex min-w-0 items-center gap-2" style={{ paddingLeft: `${depth * 1.25}rem` }}>
        {depth > 0 ? <CornerDownRightIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" /> : null}
        <span className="truncate font-medium">{name}</span>
        {active ? null : <StatusBadge active={false} />}
      </div>
      <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
        <span className="tabular-nums">{count === 1 ? '1 producto' : `${count} productos`}</span>
        {canEdit ? (
          <>
            <Switch size="sm" checked={active} disabled={busy} onCheckedChange={onToggle} aria-label={`${active ? 'Desactivar' : 'Activar'} ${name}`} />
            <Button variant="ghost" size="sm" onClick={onEdit}>
              Editar<span className="sr-only"> {name}</span>
            </Button>
          </>
        ) : null}
      </div>
    </li>
  )
}
