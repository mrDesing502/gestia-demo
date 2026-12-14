import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatGTQ, formatQuantity } from '@/lib/format'
import type { SaleDetailLine } from './detail-types'

function lineName(l: SaleDetailLine): string {
  return l.variantName && l.variantName !== l.productName ? `${l.productName} · ${l.variantName}` : l.productName
}

/** Líneas de la venta: tabla desde 768 px, tarjetas en celular. */
export function SaleDetailLines({ lines }: { lines: SaleDetailLine[] }) {
  return (
    <Card className="gap-0 overflow-hidden p-0">
      <Table aria-label="Líneas de la venta" className="hidden md:table">
        <TableHeader>
          <TableRow>
            <TableHead>SKU</TableHead>
            <TableHead>Producto</TableHead>
            <TableHead className="text-right">Cant.</TableHead>
            <TableHead className="text-right">Precio</TableHead>
            <TableHead className="text-right">Desc.</TableHead>
            <TableHead className="text-right">Importe</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {lines.map((l) => (
            <TableRow key={l.id}>
              <TableCell className="font-mono text-xs text-muted-foreground">{l.sku ?? '—'}</TableCell>
              <TableCell className="font-medium">{lineName(l)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatQuantity(l.quantity)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatGTQ(l.unitPrice)}</TableCell>
              <TableCell className="text-right tabular-nums text-success">{l.discount > 0 ? `− ${formatGTQ(l.discount)}` : <span className="text-muted-foreground">—</span>}</TableCell>
              <TableCell className="text-right font-medium tabular-nums">{formatGTQ(l.subtotal)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <ul className="flex flex-col divide-y md:hidden" aria-label="Líneas de la venta">
        {lines.map((l) => (
          <li key={l.id} className="flex flex-col gap-1 p-3">
            <p className="font-medium break-words">{lineName(l)}</p>
            {l.sku ? <p className="font-mono text-xs text-muted-foreground">{l.sku}</p> : null}
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="text-muted-foreground tabular-nums">
                {formatQuantity(l.quantity)} × {formatGTQ(l.unitPrice)}
                {l.discount > 0 ? <span className="text-success"> · − {formatGTQ(l.discount)}</span> : null}
              </span>
              <span className="font-semibold tabular-nums">{formatGTQ(l.subtotal)}</span>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}
