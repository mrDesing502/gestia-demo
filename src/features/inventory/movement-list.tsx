import { ArrowDownToLineIcon, ArrowLeftRightIcon, ArrowUpFromLineIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime, formatQuantity } from '@/lib/format'
import { describeOrigin, type Origin } from './movement-origin'
import type { MovementsResult } from './inventory-queries'
import { isMovementType, MOVEMENT_LABELS, type StockMovement, type Warehouse } from './types'

type Props = { data: MovementsResult; warehouses: Warehouse[] }

export function TypeBadge({ type }: { type: string }) {
  if (!isMovementType(type)) return <Badge variant="outline">{type}</Badge>
  const tone = { in: 'bg-success-subtle text-success', out: 'bg-destructive-subtle text-destructive', transfer: 'bg-info-subtle text-info' }[type]
  const Icon = { in: ArrowDownToLineIcon, out: ArrowUpFromLineIcon, transfer: ArrowLeftRightIcon }[type]
  return (
    <Badge className={tone}>
      <Icon aria-hidden="true" />
      {MOVEMENT_LABELS[type]}
    </Badge>
  )
}

function signed(m: StockMovement): string {
  const q = formatQuantity(m.quantity)
  return m.movement_type === 'in' ? `+${q}` : m.movement_type === 'out' ? `−${q}` : q
}

type View = { m: StockMovement; product: string; variant: string; warehouse: string; origin: Origin; author: string }

function toViews({ data, warehouses }: Props): View[] {
  const wh = (id: string | null) => warehouses.find((w) => w.id === id)?.name ?? 'Bodega'
  return data.rows.map((m) => {
    const v = data.variants.get(m.variant_id)
    return {
      m,
      product: v?.productName ?? 'Producto',
      variant: v ? [v.variantName, v.sku].filter(Boolean).join(' · ') : '',
      warehouse: m.target_warehouse_id ? `${wh(m.warehouse_id)} → ${wh(m.target_warehouse_id)}` : wh(m.warehouse_id),
      origin: describeOrigin(m, data.documents),
      author: m.created_by ? (data.authors.get(m.created_by) ?? 'Sin nombre') : 'Sistema',
    }
  })
}

function OriginText({ origin }: { origin: Origin }) {
  const label = origin.href ? (
    <Link to={origin.href} className="text-primary hover:underline">
      {origin.label}
    </Link>
  ) : (
    <span>{origin.label}</span>
  )
  return (
    <div className="min-w-0">
      {label}
      {origin.reason ? <p className="text-xs break-words text-muted-foreground">{origin.reason}</p> : null}
    </div>
  )
}

export function MovementTable(props: Props) {
  return (
    <Table aria-label="Movimientos" className="hidden md:table">
      <TableHeader>
        <TableRow>
          <TableHead>Fecha</TableHead>
          <TableHead>Tipo</TableHead>
          <TableHead>Producto</TableHead>
          <TableHead className="text-right">Cantidad</TableHead>
          <TableHead>Bodega</TableHead>
          <TableHead>Origen</TableHead>
          <TableHead>Por</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {toViews(props).map((v) => (
          <TableRow key={v.m.id}>
            <TableCell className="text-xs whitespace-nowrap text-muted-foreground">{formatDateTime(v.m.created_at)}</TableCell>
            <TableCell>
              <TypeBadge type={v.m.movement_type} />
            </TableCell>
            <TableCell>
              <div className="font-medium">{v.product}</div>
              <div className="text-xs text-muted-foreground">{v.variant}</div>
            </TableCell>
            <TableCell className="text-right font-semibold tabular-nums">{signed(v.m)}</TableCell>
            <TableCell>{v.warehouse}</TableCell>
            <TableCell className="max-w-64">
              <OriginText origin={v.origin} />
            </TableCell>
            <TableCell className="text-xs text-muted-foreground">{v.author}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function MovementCards(props: Props) {
  return (
    <ul className="flex flex-col divide-y md:hidden" aria-label="Movimientos">
      {toViews(props).map((v) => (
        <li key={v.m.id} className="flex flex-col gap-1.5 p-3">
          <div className="flex items-center justify-between gap-2">
            <TypeBadge type={v.m.movement_type} />
            <span className="text-xs text-muted-foreground">{formatDateTime(v.m.created_at)}</span>
          </div>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium">{v.product}</p>
              <p className="text-xs text-muted-foreground">{v.variant}</p>
            </div>
            <p className="font-semibold tabular-nums">{signed(v.m)}</p>
          </div>
          <p className="text-xs text-muted-foreground">{v.warehouse}</p>
          <OriginText origin={v.origin} />
          <p className="text-xs text-muted-foreground">Por {v.author}</p>
        </li>
      ))}
    </ul>
  )
}
