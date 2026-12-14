import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { formatDayShort, formatGTQ, formatGTQCompact, todayInGuatemala } from '@/lib/format'
import { Panel, PanelEmpty } from './dashboard-ui'
import type { SalesDay } from './schemas'

const config = { total: { label: 'Vendido', color: 'var(--chart-1)' } } satisfies ChartConfig

/** Columnas de ventas confirmadas por día de Guatemala. Hoy (en curso) va con relleno suave y borde discontinuo. */
export function SalesByDayChart({ days, promotionDiscount }: { days: SalesDay[]; promotionDiscount: number }) {
  const today = todayInGuatemala()
  const total = days.reduce((s, d) => s + d.total, 0)
  const best = days.reduce<SalesDay | null>((b, d) => (d.total > (b?.total ?? 0) ? d : b), null)
  const dense = days.length > 16
  return (
    <Panel
      title="Ventas por día"
      description="Ventas confirmadas del periodo, por día de Guatemala."
      action={<p className="text-right text-lg font-semibold tabular-nums">{formatGTQ(total)}</p>}
    >
      {total === 0 ? (
        <PanelEmpty>No hay ventas confirmadas en este periodo.</PanelEmpty>
      ) : (
        <>
          <ChartContainer config={config} className="aspect-auto h-56 w-full justify-start" aria-label="Gráfico de ventas confirmadas por día">
            <BarChart data={days} margin={{ left: 0, right: 4, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                interval={dense ? 'preserveStartEnd' : 0}
                minTickGap={8}
                tickFormatter={(d: string) => String(Number(d.slice(8)))}
              />
              <YAxis width={52} tickLine={false} axisLine={false} tickFormatter={(v: number) => formatGTQCompact(v)} />
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    labelFormatter={(_, payload) => {
                      const date = String(payload?.[0]?.payload?.date ?? '')
                      return `${formatDayShort(date)}${date === today ? ' (en curso)' : ''}`
                    }}
                    formatter={(value, _n, item) => (
                      <div className="flex w-full items-center justify-between gap-4">
                        <span className="text-muted-foreground">{item.payload?.count ?? 0} ventas</span>
                        <span className="font-medium tabular-nums">{formatGTQ(Number(value))}</span>
                      </div>
                    )}
                  />
                }
              />
              <Bar dataKey="total" fill="var(--color-total)" radius={[6, 6, 2, 2]} maxBarSize={34}>
                {days.map((d) => (
                  <Cell key={d.date} fillOpacity={d.date === today ? 0.45 : 1} stroke="var(--chart-1)" strokeDasharray={d.date === today ? '4 3' : undefined} strokeWidth={d.date === today ? 1.5 : 0} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
          <p className="text-xs text-muted-foreground">
            {best ? `Mejor día: ${formatDayShort(best.date)} (${formatGTQ(best.total)}). ` : ''}
            {days.some((d) => d.date === today) ? 'La barra punteada es hoy, aún en curso. ' : ''}
            {promotionDiscount > 0 ? `Descuentos por promoción en el periodo: ${formatGTQ(promotionDiscount)}.` : ''}
          </p>
        </>
      )}
    </Panel>
  )
}
