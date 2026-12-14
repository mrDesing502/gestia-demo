import { Link } from 'react-router-dom'
import { formatQuantity } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Panel, PanelEmpty } from './dashboard-ui'
import type { LowStockItem } from './schemas'

/** Barra hay/mín: roja por debajo del 50 % del mínimo, ámbar el resto. */
export function LowStockCard({ items, inventoryHref }: { items: LowStockItem[]; inventoryHref?: string }) {
  return (
    <Panel
      title="Bajo mínimo"
      description={items.length > 0 ? 'Existencias en o por debajo del mínimo, de mayor faltante a menor.' : undefined}
      action={
        inventoryHref ? (
          <Link to={inventoryHref} className="rounded text-sm font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
            Ver inventario
          </Link>
        ) : null
      }
    >
      {items.length === 0 ? (
        <PanelEmpty>Ningún producto está por debajo de su mínimo.</PanelEmpty>
      ) : (
        <ul className="flex flex-col divide-y">
          {items.map((i) => {
            const pct = i.min_stock > 0 ? Math.min(100, Math.max(0, (i.quantity / i.min_stock) * 100)) : 0
            const critical = pct < 50
            return (
              <li key={`${i.warehouse_id}-${i.variant_id}`} className="flex flex-col gap-1.5 py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {i.product_name}
                      {i.variant_name ? <span className="font-normal text-muted-foreground"> {i.variant_name}</span> : null}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {i.sku ? `${i.sku} · ` : ''}
                      {i.warehouse_name}
                    </p>
                  </div>
                  <p className="shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                    Hay {formatQuantity(i.quantity)} de {formatQuantity(i.min_stock)} ({Math.round(pct)} %)
                    <span className={cn('block font-medium', critical ? 'text-destructive' : 'text-warning')}>−{formatQuantity(i.shortfall)}</span>
                  </p>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${Math.round(pct)} % del mínimo`}>
                  <div className={cn('h-full rounded-full', critical ? 'bg-destructive' : 'bg-warning')} style={{ width: `${pct}%` }} />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}
