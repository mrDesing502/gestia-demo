import { ChevronRightIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { recordName } from './diff'
import { ACTION_LABELS, tableLabel } from './labels'
import type { AuditRow } from './types'

const ACTION_STYLE: Record<AuditRow['action'], string> = {
  insert: 'bg-success-subtle text-success',
  update: 'bg-muted text-foreground',
  delete: 'bg-destructive-subtle text-destructive',
}

export function ActionBadge({ action }: { action: AuditRow['action'] }) {
  return <Badge className={cn(ACTION_STYLE[action])}>{ACTION_LABELS[action]}</Badge>
}

type Props = { rows: AuditRow[]; onOpen: (row: AuditRow) => void }

export function AuditListCard({ rows, onOpen }: Props) {
  return (
    <Card className="gap-0 overflow-hidden p-0">
      <Table aria-label="Historial de cambios" className="hidden md:table">
        <TableHeader>
          <TableRow>
            <TableHead>Fecha</TableHead>
            <TableHead>Usuario</TableHead>
            <TableHead>Acción</TableHead>
            <TableHead>Módulo</TableHead>
            <TableHead>Registro</TableHead>
            <TableHead className="text-right">
              <span className="sr-only">Detalle</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(r.createdAt)}</TableCell>
              <TableCell className={cn('font-medium', r.userId === null && 'text-muted-foreground')}>{r.author}</TableCell>
              <TableCell>
                <ActionBadge action={r.action} />
              </TableCell>
              <TableCell>{tableLabel(r.table)}</TableCell>
              <TableCell className="max-w-64 truncate text-muted-foreground" title={recordName(r.diff) ?? undefined}>
                {recordName(r.diff) ?? '—'}
              </TableCell>
              <TableCell className="text-right">
                <button type="button" className="text-sm text-primary hover:underline" onClick={() => onOpen(r)}>
                  Ver detalle<span className="sr-only">: {ACTION_LABELS[r.action]} en {tableLabel(r.table)}, {formatDateTime(r.createdAt)}</span>
                </button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <ul className="flex flex-col divide-y md:hidden" aria-label="Historial de cambios">
        {rows.map((r) => (
          <li key={r.id}>
            <button type="button" className="flex w-full items-center gap-3 p-3 text-left" onClick={() => onOpen(r)}>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex items-center justify-between gap-2">
                  <ActionBadge action={r.action} />
                  <span className="text-xs text-muted-foreground">{formatDateTime(r.createdAt)}</span>
                </span>
                <span className="font-medium">{tableLabel(r.table)}</span>
                <span className="truncate text-sm text-muted-foreground">{recordName(r.diff) ?? '—'}</span>
                <span className="text-sm text-muted-foreground">{r.author}</span>
              </span>
              <ChevronRightIcon className="text-muted-foreground" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </Card>
  )
}
