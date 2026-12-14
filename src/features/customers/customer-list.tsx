import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { typeLabel, type Customer } from './types'

type Props = { rows: Customer[]; activeId: string | undefined; search: string }

export function CustomerList({ rows, activeId, search }: Props) {
  return (
    <ul className="flex flex-col gap-2" aria-label="Clientes">
      {rows.map((c) => (
        <li key={c.id}>
          <Link
            to={`/clientes/${c.id}${search}`}
            aria-current={c.id === activeId ? 'page' : undefined}
            className={cn(
              'flex flex-col gap-1 rounded-lg border bg-card px-3 py-2.5 transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
              c.id === activeId && 'border-primary/40 bg-secondary hover:bg-secondary',
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="min-w-0 font-medium break-words">{c.name}</span>
              <Badge variant="secondary" className="shrink-0">
                {typeLabel(c.customer_type)}
              </Badge>
            </div>
            <span className="text-xs text-muted-foreground">
              NIT {c.nit}
              {c.phone ? ` · ${c.phone}` : ''}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
