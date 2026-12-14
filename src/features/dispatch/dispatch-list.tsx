import { ChevronRightIcon } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { physicalLines, type DispatchOrder } from './dispatch-schema'

type Props = {
  orders: DispatchOrder[]
  selectedId: string | null
  onSelect: (id: string) => void
}

/** Pedidos: tabla desde 768 px y tarjetas en celular. Cada pedido es un botón que abre su detalle. */
export function DispatchList({ orders, selectedId, onSelect }: Props) {
  return (
    <Card className="gap-0 overflow-hidden p-0">
      <Table aria-label="Pedidos por despachar" className="hidden md:table">
        <TableHeader>
          <TableRow>
            <TableHead>Pedido</TableHead>
            <TableHead>Cliente</TableHead>
            <TableHead>Bodega</TableHead>
            <TableHead className="text-right">Líneas</TableHead>
            <TableHead>Confirmado</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((o) => {
            const selected = o.sale_id === selectedId
            return (
              <TableRow key={o.sale_id} data-state={selected ? 'selected' : undefined} className={cn(selected && 'bg-accent')}>
                <TableCell className="font-mono text-xs">
                  <button
                    type="button"
                    aria-current={selected ? 'true' : undefined}
                    onClick={() => onSelect(o.sale_id)}
                    className="rounded-sm font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {o.sale_number}
                  </button>
                </TableCell>
                <TableCell className="font-medium">{o.customer_name}</TableCell>
                <TableCell className="text-muted-foreground">{o.warehouse_name}</TableCell>
                <TableCell className="text-right tabular-nums">{physicalLines(o)}</TableCell>
                <TableCell className="text-muted-foreground">{formatDateTime(o.order_date)}</TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
      <ul className="flex flex-col divide-y md:hidden" aria-label="Pedidos por despachar">
        {orders.map((o) => (
          <li key={o.sale_id}>
            <button
              type="button"
              onClick={() => onSelect(o.sale_id)}
              className="flex min-h-14 w-full items-center gap-3 p-3 text-left focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-xs font-medium">{o.sale_number}</span>
                  <span className="text-xs text-muted-foreground">{formatDateTime(o.order_date)}</span>
                </span>
                <span className="font-medium break-words">{o.customer_name}</span>
                <span className="text-xs text-muted-foreground">
                  {o.warehouse_name} · {physicalLines(o)} {physicalLines(o) === 1 ? 'línea' : 'líneas'}
                </span>
              </span>
              <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </Card>
  )
}
