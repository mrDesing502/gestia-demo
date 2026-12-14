import { FilterChip } from '@/components/filter-chip'
import { formatQuantity } from '@/lib/format'
import { Badge } from '@/components/ui/badge'
import { Panel, PanelEmpty } from './dashboard-ui'
import { TOP_DAYS, itemTypeLabel, type TopDays, type TopSellingItem } from './schemas'

export function TopSellingCard({ items, days, onDays }: { items: TopSellingItem[]; days: TopDays; onDays: (d: TopDays) => void }) {
  const max = Math.max(1, ...items.map((i) => i.total_units))
  return (
    <Panel
      title="Más vendidos"
      description={`Top ${items.length || 10} en unidades de ventas confirmadas.`}
      action={
        <div className="flex gap-1.5" role="group" aria-label="Periodo de más vendidos">
          {TOP_DAYS.map((d) => (
            <FilterChip key={d} pressed={d === days} onClick={() => onDays(d)}>
              {`${d} días`}
            </FilterChip>
          ))}
        </div>
      }
    >
      {items.length === 0 ? (
        <PanelEmpty>{`Sin ventas confirmadas en los últimos ${days} días.`}</PanelEmpty>
      ) : (
        <ol className="flex flex-col gap-2.5">
          {items.map((i, idx) => (
            <li key={i.variant_id} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <p className="min-w-0 truncate">
                  <span className="mr-2 tabular-nums text-muted-foreground">{idx + 1}</span>
                  <span className="font-medium">{i.product_name}</span>
                  {i.variant_name ? <span className="text-muted-foreground"> · {i.variant_name}</span> : null}
                  {i.item_type === 'service' ? (
                    <Badge variant="secondary" className="ml-2">
                      {itemTypeLabel(i.item_type).slice(0, -1)}
                    </Badge>
                  ) : null}
                </p>
                <p className="shrink-0 tabular-nums">{formatQuantity(i.total_units)} u.</p>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-chart-base" aria-hidden="true">
                <div className="h-full rounded-full bg-chart-1" style={{ width: `${(i.total_units / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}
