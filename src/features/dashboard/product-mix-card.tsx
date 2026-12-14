import { formatQuantity } from '@/lib/format'
import { Legend, Donut, type DonutSlice } from './donut'
import { Panel, PanelEmpty } from './dashboard-ui'
import type { TopSellingItem } from './schemas'

const COLORS: Record<string, string> = { product: 'var(--chart-1)', service: 'var(--chart-2)' }

/** Dona productos vs servicios en unidades, del top de más vendidos. Sin montos: es la vista del staff. */
export function ProductMixCard({ items, days }: { items: TopSellingItem[]; days: number }) {
  const units = (type: string) => items.filter((i) => i.item_type === type).reduce((s, i) => s + i.total_units, 0)
  const total = units('product') + units('service')
  const slices: DonutSlice[] = [
    { key: 'product', label: 'Productos', value: units('product'), color: COLORS.product },
    { key: 'service', label: 'Servicios', value: units('service'), color: COLORS.service },
  ].filter((s) => s.value > 0)
  return (
    <Panel title="Qué se movió" description={`Últimos ${days} días, del top de más vendidos. Sin montos para tu rol.`}>
      {total === 0 ? (
        <PanelEmpty>Todavía no hay ventas confirmadas en este periodo.</PanelEmpty>
      ) : (
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <Donut
            slices={slices}
            centerValue={formatQuantity(total)}
            centerLabel="unidades"
            formatValue={(n) => `${formatQuantity(n)} u.`}
            ariaLabel={`${formatQuantity(total)} unidades vendidas entre productos y servicios`}
          />
          <Legend items={slices.map((s) => ({ key: s.key, color: s.color, label: s.label, detail: `${formatQuantity(s.value)} u. (${Math.round((s.value / total) * 100)} %)` }))} />
        </div>
      )}
    </Panel>
  )
}
