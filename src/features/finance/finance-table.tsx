import { ArrowDownLeftIcon, ArrowUpRightIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate, formatGTQ } from '@/lib/format'
import { cn } from '@/lib/utils'
import { FINANCE_METHOD_LABELS, categoryLabel, isFinanceMethod, isManual, referenceLink, type FinanceRow } from './types'

type Actions = { onEdit: (row: FinanceRow) => void; onDelete: (row: FinanceRow) => void }

function TypeBadge({ type }: { type: FinanceRow['type'] }) {
  const income = type === 'income'
  const Icon = income ? ArrowDownLeftIcon : ArrowUpRightIcon
  return (
    <Badge className={income ? 'bg-success-subtle text-success' : 'bg-destructive-subtle text-destructive'}>
      <Icon aria-hidden="true" />
      {income ? 'Ingreso' : 'Egreso'}
    </Badge>
  )
}

function Amount({ row }: { row: FinanceRow }) {
  const income = row.type === 'income'
  return <span className={cn('font-medium tabular-nums', income ? 'text-success' : 'text-destructive')}>{income ? `+${formatGTQ(row.amount)}` : formatGTQ(-row.amount)}</span>
}

const methodLabel = (m: string) => (isFinanceMethod(m) ? FINANCE_METHOD_LABELS[m] : m)

function RowActions({ row, onEdit, onDelete }: { row: FinanceRow } & Actions) {
  if (isManual(row)) {
    return (
      <div className="flex items-center justify-end gap-1">
        <Button variant="ghost" size="icon-sm" aria-label={`Editar ${row.description}`} onClick={() => onEdit(row)}>
          <PencilIcon aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label={`Borrar ${row.description}`} onClick={() => onDelete(row)}>
          <Trash2Icon aria-hidden="true" />
        </Button>
      </div>
    )
  }
  const link = referenceLink(row)
  return link ? (
    <Link to={link.to} className="text-sm text-primary hover:underline">
      {link.label}
    </Link>
  ) : (
    <span className="text-xs text-muted-foreground">Automático</span>
  )
}

export function FinanceTable({ rows, ...actions }: { rows: FinanceRow[] } & Actions) {
  return (
    <Table aria-label="Movimientos" className="hidden md:table">
      <TableHeader>
        <TableRow>
          <TableHead>Fecha</TableHead>
          <TableHead>Tipo</TableHead>
          <TableHead>Categoría</TableHead>
          <TableHead>Descripción</TableHead>
          <TableHead>Método</TableHead>
          <TableHead className="text-right">Monto</TableHead>
          <TableHead className="text-right">
            <span className="sr-only">Acciones</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.id}>
            <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(r.movementDate)}</TableCell>
            <TableCell>
              <TypeBadge type={r.type} />
            </TableCell>
            <TableCell className="font-medium">{categoryLabel(r)}</TableCell>
            <TableCell className="max-w-72 truncate" title={r.description}>
              {r.description}
            </TableCell>
            <TableCell>{methodLabel(r.method)}</TableCell>
            <TableCell className="text-right">
              <Amount row={r} />
            </TableCell>
            <TableCell>
              <RowActions row={r} {...actions} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function FinanceCards({ rows, ...actions }: { rows: FinanceRow[] } & Actions) {
  return (
    <ul className="flex flex-col divide-y md:hidden" aria-label="Movimientos">
      {rows.map((r) => (
        <li key={r.id} className="flex flex-col gap-2 p-3">
          <div className="flex items-center justify-between gap-2">
            <TypeBadge type={r.type} />
            <span className="text-xs text-muted-foreground">{formatDate(r.movementDate)}</span>
          </div>
          <div className="min-w-0">
            <p className="font-medium">{categoryLabel(r)}</p>
            <p className="text-sm break-words text-muted-foreground">{r.description}</p>
          </div>
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="text-muted-foreground">{methodLabel(r.method)}</span>
            <Amount row={r} />
          </div>
          <RowActions row={r} {...actions} />
        </li>
      ))}
    </ul>
  )
}

export function FinanceListCard({ rows, ...actions }: { rows: FinanceRow[] } & Actions) {
  return (
    <Card className="gap-0 overflow-hidden p-0">
      <FinanceTable rows={rows} {...actions} />
      <FinanceCards rows={rows} {...actions} />
    </Card>
  )
}
