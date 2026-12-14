import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate, formatGTQ } from '@/lib/format'
import { PaymentBadge, SaleStatusBadge } from './sale-badges'
import type { SaleListRow } from './list-types'

function balanceOf(r: SaleListRow): number | null {
  if (r.status !== 'confirmed') return null
  const b = r.total - r.paidAmount
  return b > 0 ? b : null
}

function customerLine(r: SaleListRow): string {
  const type = r.customerType === 'wholesale' ? 'Mayorista' : r.customerType === 'retail' ? 'Minorista' : null
  return [type, `NIT ${r.nit}`].filter(Boolean).join(' · ')
}

/** Borrador → reanuda la venta; confirmada y anulada → detalle. */
function NumberCell({ r }: { r: SaleListRow }) {
  const to = r.status === 'draft' ? `/ventas/nueva?borrador=${r.id}` : `/ventas/${r.id}`
  return (
    <Link to={to} className="font-mono text-primary hover:underline">
      {r.saleNumber}
    </Link>
  )
}

export function SaleTable({ rows }: { rows: SaleListRow[] }) {
  return (
    <Table aria-label="Ventas" className="hidden md:table">
      <TableHeader>
        <TableRow>
          <TableHead>Número</TableHead>
          <TableHead>Fecha</TableHead>
          <TableHead>Cliente</TableHead>
          <TableHead>Bodega</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead>Pago</TableHead>
          <TableHead className="text-right">Total</TableHead>
          <TableHead className="text-right">Saldo</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => {
          const balance = balanceOf(r)
          return (
            <TableRow key={r.id}>
              <TableCell>
                <NumberCell r={r} />
              </TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(r.confirmedAt ?? r.createdAt)}</TableCell>
              <TableCell>
                <div className="font-medium">{r.customerName}</div>
                <div className="text-xs text-muted-foreground">{customerLine(r)}</div>
              </TableCell>
              <TableCell>{r.warehouseName}</TableCell>
              <TableCell>
                <SaleStatusBadge status={r.status} />
              </TableCell>
              <TableCell>
                <PaymentBadge status={r.paymentStatus} saleStatus={r.status} />
              </TableCell>
              <TableCell className="text-right font-medium tabular-nums">{formatGTQ(r.total)}</TableCell>
              <TableCell className="text-right tabular-nums">{balance ? formatGTQ(balance) : <span className="text-muted-foreground">—</span>}</TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

export function SaleCards({ rows }: { rows: SaleListRow[] }) {
  return (
    <ul className="flex flex-col divide-y md:hidden" aria-label="Ventas">
      {rows.map((r) => {
        const balance = balanceOf(r)
        return (
          <li key={r.id} className="flex flex-col gap-2 p-3">
            <div className="flex items-center justify-between gap-2">
              <NumberCell r={r} />
              <span className="text-xs text-muted-foreground">{formatDate(r.confirmedAt ?? r.createdAt)}</span>
            </div>
            <div className="min-w-0">
              <p className="truncate font-medium">{r.customerName}</p>
              <p className="truncate text-xs text-muted-foreground">
                {customerLine(r)} · {r.warehouseName}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SaleStatusBadge status={r.status} />
              <PaymentBadge status={r.paymentStatus} saleStatus={r.status} />
            </div>
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-semibold tabular-nums">{formatGTQ(r.total)}</span>
              {balance ? <span className="text-muted-foreground tabular-nums">Saldo {formatGTQ(balance)}</span> : null}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export function SaleListCard({ rows }: { rows: SaleListRow[] }) {
  return (
    <Card className="gap-0 overflow-hidden p-0">
      <SaleTable rows={rows} />
      <SaleCards rows={rows} />
    </Card>
  )
}
