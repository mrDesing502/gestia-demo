import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate, formatGTQ } from '@/lib/format'
import type { PurchaseListRow } from './list-types'
import { PurchasePaymentBadge, PurchaseStatusBadge } from './purchase-badges'

function balanceOf(r: PurchaseListRow): number | null {
  if (r.status !== 'received') return null
  const b = r.total - r.paidAmount
  return b > 0 ? b : null
}

/** Borrador → reanuda la compra; recibida y anulada → detalle. */
function NumberCell({ r }: { r: PurchaseListRow }) {
  const to = r.status === 'draft' ? `/compras/nueva?borrador=${r.id}` : `/compras/${r.id}`
  return (
    <Link to={to} className="font-mono text-primary hover:underline">
      {r.poNumber}
    </Link>
  )
}

function PurchaseTable({ rows }: { rows: PurchaseListRow[] }) {
  return (
    <Table aria-label="Compras" className="hidden md:table">
      <TableHeader>
        <TableRow>
          <TableHead>Número</TableHead>
          <TableHead>Fecha</TableHead>
          <TableHead>Proveedor</TableHead>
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
              <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(r.receivedAt ?? r.createdAt)}</TableCell>
              <TableCell>
                <div className="font-medium">{r.supplierName}</div>
                {r.supplierNit ? <div className="text-xs text-muted-foreground">NIT {r.supplierNit}</div> : null}
              </TableCell>
              <TableCell>{r.warehouseName}</TableCell>
              <TableCell>
                <PurchaseStatusBadge status={r.status} />
              </TableCell>
              <TableCell>
                <PurchasePaymentBadge status={r.paymentStatus} purchaseStatus={r.status} />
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

function PurchaseCards({ rows }: { rows: PurchaseListRow[] }) {
  return (
    <ul className="flex flex-col divide-y md:hidden" aria-label="Compras">
      {rows.map((r) => {
        const balance = balanceOf(r)
        return (
          <li key={r.id} className="flex flex-col gap-2 p-3">
            <div className="flex items-center justify-between gap-2">
              <NumberCell r={r} />
              <span className="text-xs text-muted-foreground">{formatDate(r.receivedAt ?? r.createdAt)}</span>
            </div>
            <div className="min-w-0">
              <p className="truncate font-medium">{r.supplierName}</p>
              <p className="truncate text-xs text-muted-foreground">{[r.supplierNit && `NIT ${r.supplierNit}`, r.warehouseName].filter(Boolean).join(' · ')}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PurchaseStatusBadge status={r.status} />
              <PurchasePaymentBadge status={r.paymentStatus} purchaseStatus={r.status} />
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

export function PurchaseListCard({ rows }: { rows: PurchaseListRow[] }) {
  return (
    <Card className="gap-0 overflow-hidden p-0">
      <PurchaseTable rows={rows} />
      <PurchaseCards rows={rows} />
    </Card>
  )
}
