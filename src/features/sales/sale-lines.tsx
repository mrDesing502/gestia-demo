import { PackageSearchIcon, Trash2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatGTQ, formatQuantity } from '@/lib/format'
import { cn } from '@/lib/utils'
import { availableFor, lineProblem } from './line-checks'
import { parseQuantity } from './schemas'
import { tariffOf, type PriceTier, type SaleLine } from './types'

type Props = {
  lines: SaleLine[]
  tier: PriceTier
  stock: Map<string, number> | undefined
  warehouseName: string
  onQty: (variantId: string, qty: string) => void
  onRemove: (variantId: string) => void
}

function importe(line: SaleLine, tier: PriceTier): number | null {
  const qty = parseQuantity(line.qty)
  return qty === null ? null : Math.round(qty * tariffOf(line.variant, tier) * 100) / 100
}

function QtyInput({ line, invalid, onQty }: { line: SaleLine; invalid: boolean; onQty: Props['onQty'] }) {
  return (
    <Input
      inputMode="decimal"
      autoComplete="off"
      aria-label={`Cantidad de ${line.variant.productName} ${line.variant.name}`}
      aria-invalid={invalid ? true : undefined}
      value={line.qty}
      onChange={(e) => onQty(line.variant.id, e.target.value)}
      className="h-8 w-20 text-right tabular-nums"
    />
  )
}

function Avail({ line, stock, className }: { line: SaleLine; stock: Props['stock']; className?: string }) {
  const available = availableFor(line, stock)
  const qty = parseQuantity(line.qty)
  const short = available !== null && qty !== null && qty > available
  if (line.variant.isService) return <span className={cn('text-muted-foreground', className)}>Servicio</span>
  if (available === null) return <span className={cn('text-muted-foreground', className)}>…</span>
  return (
    <span className={cn('tabular-nums', short && 'font-medium text-destructive', className)}>
      {formatQuantity(available)}
      {short ? <span className="sr-only"> (insuficiente)</span> : null}
    </span>
  )
}

function Name({ line }: { line: SaleLine }) {
  return (
    <span className="min-w-0">
      <span className="block font-medium break-words">{line.variant.productName}</span>
      <span className="block text-xs text-muted-foreground">{line.variant.name}</span>
    </span>
  )
}

export function SaleLines({ lines, tier, stock, warehouseName, onQty, onRemove }: Props) {
  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed bg-card px-6 py-12 text-center">
        <PackageSearchIcon className="size-8 text-muted-foreground" aria-hidden="true" />
        <p className="font-medium">Aún no hay productos</p>
        <p className="max-w-sm text-sm text-muted-foreground">Busca por nombre, SKU o código de barras (F2) y agrégalos a la venta.</p>
      </div>
    )
  }
  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border bg-card shadow-card md:block dark:shadow-none">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-32">SKU</TableHead>
              <TableHead>Producto</TableHead>
              <TableHead className="text-right">Disp.</TableHead>
              <TableHead className="text-right">Cant.</TableHead>
              <TableHead className="text-right">Precio</TableHead>
              <TableHead className="text-right">Importe</TableHead>
              <TableHead className="w-10">
                <span className="sr-only">Quitar</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lines.map((l) => {
              const total = importe(l, tier)
              return (
                <TableRow key={l.variant.id}>
                  <TableCell className="font-mono text-xs text-muted-foreground">{l.variant.sku ?? '—'}</TableCell>
                  <TableCell className="whitespace-normal">
                    <Name line={l} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Avail line={l} stock={stock} />
                  </TableCell>
                  <TableCell className="text-right">
                    <QtyInput line={l} invalid={lineProblem(l, stock, warehouseName) !== null} onQty={onQty} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatGTQ(tariffOf(l.variant, tier))}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{total === null ? '—' : formatGTQ(total)}</TableCell>
                  <TableCell>
                    <Button type="button" variant="ghost" size="icon-sm" onClick={() => onRemove(l.variant.id)} aria-label={`Quitar ${l.variant.productName} ${l.variant.name}`}>
                      <Trash2Icon aria-hidden="true" />
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
      <ul className="flex flex-col gap-2 md:hidden" aria-label="Productos de la venta">
        {lines.map((l) => {
          const total = importe(l, tier)
          return (
            <li key={l.variant.id} className="flex flex-col gap-2 rounded-xl border bg-card p-3 shadow-card dark:shadow-none">
              <div className="flex items-start justify-between gap-2">
                <Name line={l} />
                <Button type="button" variant="ghost" size="icon-sm" onClick={() => onRemove(l.variant.id)} aria-label={`Quitar ${l.variant.productName} ${l.variant.name}`}>
                  <Trash2Icon aria-hidden="true" />
                </Button>
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground">
                  Disp. <Avail line={l} stock={stock} />
                </span>
                <QtyInput line={l} invalid={lineProblem(l, stock, warehouseName) !== null} onQty={onQty} />
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground tabular-nums">{formatGTQ(tariffOf(l.variant, tier))} c/u</span>
                <span className="font-medium tabular-nums">{total === null ? '—' : formatGTQ(total)}</span>
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}
