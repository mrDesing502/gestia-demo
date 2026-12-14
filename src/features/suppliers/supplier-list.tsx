import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { Supplier } from './types'

type Props = { rows: Supplier[]; activeId: string | undefined; search: string }

export function SupplierList({ rows, activeId, search }: Props) {
  return (
    <ul className="flex flex-col gap-2" aria-label="Proveedores">
      {rows.map((s) => (
        <li key={s.id}>
          <Link
            to={`/proveedores/${s.id}${search}`}
            aria-current={s.id === activeId ? 'page' : undefined}
            className={cn(
              'flex flex-col gap-1 rounded-lg border bg-card px-3 py-2.5 transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
              s.id === activeId && 'border-primary/40 bg-secondary hover:bg-secondary',
              !s.is_active && 'text-muted-foreground',
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <span className={cn('min-w-0 font-medium break-words', s.is_active && 'text-foreground')}>{s.name}</span>
              {!s.is_active ? (
                <Badge variant="secondary" className="shrink-0 bg-muted text-muted-foreground">
                  Inactivo
                </Badge>
              ) : null}
            </div>
            <span className="text-xs text-muted-foreground">
              NIT {s.nit}
              {s.phone ? ` · ${s.phone}` : ''}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
