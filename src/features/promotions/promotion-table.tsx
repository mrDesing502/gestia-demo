import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PromotionActions } from './promotion-actions'
import { PromotionStatusBadge } from './promotion-badges'
import { discountLabel, minimumLabel, promotionStatus, segmentLabel, usesLabel, validityLabel, type PromotionRow } from './types'

type Props = {
  orgId: string
  rows: PromotionRow[]
  canEdit: boolean
  /** Instante con que se evalúa el estado (el de la última carga de datos) */
  now: number
  onEdit: (row: PromotionRow) => void
  onDelete: (row: PromotionRow) => void
}

function Name({ row }: { row: PromotionRow }) {
  return (
    <div className="min-w-0">
      <p className="font-medium break-words">{row.name}</p>
      {row.code ? <p className="font-mono text-xs text-muted-foreground">{row.code}</p> : null}
    </div>
  )
}

function Table768({ orgId, rows, canEdit, now, onEdit, onDelete }: Props) {
  return (
    <Table aria-label="Promociones" className="hidden md:table">
      <TableHeader>
        <TableRow>
          <TableHead>Promoción</TableHead>
          <TableHead className="text-right">Descuento</TableHead>
          <TableHead>Aplica a</TableHead>
          <TableHead>Vigencia</TableHead>
          <TableHead className="text-right">Usos</TableHead>
          <TableHead>Estado</TableHead>
          {canEdit ? (
            <TableHead className="text-right">
              <span className="sr-only">Acciones</span>
            </TableHead>
          ) : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.id}>
            <TableCell className="max-w-64 whitespace-normal">
              <Name row={r} />
            </TableCell>
            <TableCell className="text-right font-medium tabular-nums">{discountLabel(r)}</TableCell>
            <TableCell>
              <p>{segmentLabel(r.target_segment)}</p>
              <p className="text-xs text-muted-foreground">Mínimo: {minimumLabel(r)}</p>
            </TableCell>
            <TableCell className="whitespace-nowrap text-muted-foreground">{validityLabel(r)}</TableCell>
            <TableCell className="text-right tabular-nums">{usesLabel(r)}</TableCell>
            <TableCell>
              <PromotionStatusBadge status={promotionStatus(r, now)} />
            </TableCell>
            {canEdit ? (
              <TableCell>
                <PromotionActions orgId={orgId} row={r} onEdit={onEdit} onDelete={onDelete} />
              </TableCell>
            ) : null}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function CardsMobile({ orgId, rows, canEdit, now, onEdit, onDelete }: Props) {
  return (
    <ul className="flex flex-col divide-y md:hidden" aria-label="Promociones">
      {rows.map((r) => (
        <li key={r.id} className="flex flex-col gap-2 p-3">
          <div className="flex items-start justify-between gap-2">
            <Name row={r} />
            <PromotionStatusBadge status={promotionStatus(r, now)} />
          </div>
          <p className="text-lg font-semibold tabular-nums">{discountLabel(r)}</p>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Aplica a</dt>
            <dd className="text-right">{segmentLabel(r.target_segment)}</dd>
            <dt className="text-muted-foreground">Mínimo</dt>
            <dd className="text-right tabular-nums">{minimumLabel(r)}</dd>
            <dt className="text-muted-foreground">Vigencia</dt>
            <dd className="text-right">{validityLabel(r)}</dd>
            <dt className="text-muted-foreground">Usos</dt>
            <dd className="text-right tabular-nums">{usesLabel(r)}</dd>
          </dl>
          {canEdit ? <PromotionActions orgId={orgId} row={r} onEdit={onEdit} onDelete={onDelete} /> : null}
        </li>
      ))}
    </ul>
  )
}

export function PromotionListCard(props: Props) {
  return (
    <Card className="gap-0 overflow-hidden p-0">
      <Table768 {...props} />
      <CardsMobile {...props} />
    </Card>
  )
}
