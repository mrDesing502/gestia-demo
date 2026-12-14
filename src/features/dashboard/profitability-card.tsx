import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { formatGTQ, formatGTQCompact, formatPercent } from '@/lib/format'
import { Legend, Donut, type DonutSlice } from './donut'
import { Panel, PanelEmpty } from './dashboard-ui'
import { itemTypeLabel, type ProfitabilityRow } from './schemas'

const TYPE_COLORS: Record<string, string> = { product: 'var(--chart-1)', service: 'var(--chart-2)' }
const barConfig = {
  total_cost: { label: 'Costo', color: 'var(--chart-base)' },
  gross_profit: { label: 'Utilidad', color: 'var(--chart-2)' },
} satisfies ChartConfig

const margin = (profit: number, revenue: number) => (revenue > 0 ? (profit / revenue) * 100 : 0)

/** Dona de % de ingreso por tipo (con margen total al centro) y barras apiladas costo/utilidad por tipo. */
export function ProfitabilityCard({ rows }: { rows: ProfitabilityRow[] }) {
  const revenue = rows.reduce((s, r) => s + r.gross_revenue, 0)
  const cost = rows.reduce((s, r) => s + r.total_cost, 0)
  const profit = rows.reduce((s, r) => s + r.gross_profit, 0)
  const slices: DonutSlice[] = rows
    .filter((r) => r.gross_revenue > 0)
    .map((r) => ({ key: r.item_type, label: itemTypeLabel(r.item_type), value: r.gross_revenue, color: TYPE_COLORS[r.item_type] ?? 'var(--chart-5)' }))
  const bars = rows.map((r) => ({ ...r, label: itemTypeLabel(r.item_type) }))
  return (
    <Panel title="Rentabilidad por tipo" description="Margen = utilidad ÷ ingreso de las ventas confirmadas del periodo.">
      {revenue <= 0 ? (
        <PanelEmpty>No hay ventas confirmadas en este periodo.</PanelEmpty>
      ) : (
        <>
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Donut
              slices={slices}
              centerValue={formatPercent(margin(profit, revenue))}
              centerLabel="margen"
              formatValue={(n) => `${formatGTQ(n)} (${Math.round((n / revenue) * 100)} %)`}
              ariaLabel={`Margen total ${formatPercent(margin(profit, revenue))}`}
            />
            <Legend items={slices.map((s) => ({ key: s.key, color: s.color, label: s.label, detail: `${Math.round((s.value / revenue) * 100)} % del ingreso` }))} />
          </div>
          <ChartContainer config={barConfig} className="aspect-auto h-40 w-full justify-start" aria-label="Costo y utilidad por tipo">
            <BarChart data={bars} layout="vertical" margin={{ left: 0, right: 8 }}>
              <CartesianGrid horizontal={false} />
              <YAxis dataKey="label" type="category" tickLine={false} axisLine={false} width={72} />
              <XAxis type="number" tickLine={false} axisLine={false} tickFormatter={(v: number) => formatGTQCompact(v)} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent formatter={(value, name) => `${barConfig[name as keyof typeof barConfig]?.label ?? String(name)}: ${formatGTQ(Number(value))}`} />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="total_cost" stackId="a" fill="var(--color-total_cost)" radius={[4, 0, 0, 4]} />
              <Bar dataKey="gross_profit" stackId="a" fill="var(--color-gross_profit)" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ChartContainer>
          <ul className="flex flex-col gap-1 text-sm">
            {rows.map((r) => (
              <li key={r.item_type} className="flex flex-wrap justify-between gap-x-3 text-muted-foreground">
                <span className="font-medium text-foreground">{itemTypeLabel(r.item_type)}</span>
                <span className="tabular-nums">
                  Ingreso {formatGTQ(r.gross_revenue)} · utilidad {formatGTQ(r.gross_profit)} · margen {formatPercent(margin(r.gross_profit, r.gross_revenue))}
                </span>
              </li>
            ))}
            <li className="flex flex-wrap justify-between gap-x-3 border-t pt-1 font-medium">
              <span>Total</span>
              <span className="tabular-nums">
                Ingreso {formatGTQ(revenue)} · costo {formatGTQ(cost)} · utilidad {formatGTQ(profit)}
              </span>
            </li>
          </ul>
        </>
      )}
    </Panel>
  )
}
