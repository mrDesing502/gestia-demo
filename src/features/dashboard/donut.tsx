import { Cell, Pie, PieChart } from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'

export type DonutSlice = { key: string; label: string; value: number; color: string }

/** Dona con cifra al centro. `formatValue` da formato a la porción en el tooltip. */
export function Donut({ slices, centerValue, centerLabel, formatValue, ariaLabel }: { slices: DonutSlice[]; centerValue: string; centerLabel: string; formatValue: (n: number) => string; ariaLabel: string }) {
  const config: ChartConfig = Object.fromEntries(slices.map((s) => [s.key, { label: s.label, color: s.color }]))
  return (
    <div className="relative mx-auto size-40 shrink-0" role="img" aria-label={ariaLabel}>
      <ChartContainer config={config} className="aspect-square size-40">
        <PieChart>
          <ChartTooltip content={<ChartTooltipContent hideLabel formatter={(value, _name, item) => `${String(item.payload?.label ?? '')}: ${formatValue(Number(value))}`} />} />
          <Pie data={slices} dataKey="value" nameKey="label" innerRadius={52} outerRadius={76} strokeWidth={2} paddingAngle={slices.length > 1 ? 2 : 0}>
            {slices.map((s) => (
              <Cell key={s.key} fill={s.color} />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-lg font-semibold tabular-nums">{centerValue}</span>
        <span className="text-xs text-muted-foreground">{centerLabel}</span>
      </div>
    </div>
  )
}

export function Legend({ items }: { items: Array<{ key: string; color: string; label: string; detail: string }> }) {
  return (
    <ul className="flex flex-col gap-1.5 text-sm">
      {items.map((i) => (
        <li key={i.key} className="flex items-center gap-2">
          <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: i.color }} aria-hidden="true" />
          <span className="font-medium">{i.label}</span>
          <span className="text-muted-foreground">{i.detail}</span>
        </li>
      ))}
    </ul>
  )
}
