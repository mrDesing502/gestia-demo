import { ArrowRightIcon } from 'lucide-react'
import { useMemo } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatDateTime } from '@/lib/format'
import { ActionBadge } from './audit-table'
import { buildChanges } from './diff'
import { tableLabel } from './labels'
import type { AuditRow } from './types'

type Props = { row: AuditRow | null; onClose: () => void }

export function AuditDetailDialog({ row, onClose }: Props) {
  const changes = useMemo(() => (row ? buildChanges(row.action, row.diff) : []), [row])
  return (
    <Dialog open={row !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        {row ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ActionBadge action={row.action} />
                {tableLabel(row.table)}
              </DialogTitle>
              <DialogDescription>
                {row.author} · {formatDateTime(row.createdAt)}
              </DialogDescription>
            </DialogHeader>
            {changes.length === 0 ? (
              <p className="text-sm text-muted-foreground">Este cambio no modificó datos visibles.</p>
            ) : (
              <dl className="flex flex-col divide-y">
                {changes.map((c) => (
                  <div key={c.key} className="flex flex-col gap-1 py-2 text-sm sm:flex-row sm:items-baseline sm:gap-4">
                    <dt className="text-muted-foreground sm:w-40 sm:shrink-0">{c.label}</dt>
                    <dd className="flex min-w-0 flex-wrap items-center gap-1.5 break-words">
                      {c.before !== null && c.after !== null ? (
                        <>
                          <span className="text-muted-foreground line-through">{c.before}</span>
                          <ArrowRightIcon className="size-3.5 text-muted-foreground" aria-label="cambió a" />
                          <span className="font-medium">{c.after}</span>
                        </>
                      ) : (
                        <span className={c.after === null ? 'text-destructive' : 'font-medium'}>{c.after ?? c.before}</span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
