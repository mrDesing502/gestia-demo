import { FilterChip } from '@/components/filter-chip'
import { Input } from '@/components/ui/input'
import { todayInGuatemala } from '@/lib/format'
import { PERIODS, PERIOD_LABELS, type Period, type PeriodKind } from './period'

type Props = { period: Period; onKind: (k: PeriodKind) => void; onRange: (start: string, end: string) => void }

/** Selector de periodo: este mes, mes anterior o rango de días (hora de Guatemala). */
export function PeriodBar({ period, onKind, onRange }: Props) {
  const today = todayInGuatemala()
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex gap-1.5" role="group" aria-label="Periodo de finanzas">
        {PERIODS.map((k) => (
          <FilterChip key={k} pressed={period.kind === k} onClick={() => onKind(k)}>
            {PERIOD_LABELS[k]}
          </FilterChip>
        ))}
      </div>
      {period.kind === 'rango' ? (
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
            Desde
            <Input type="date" value={period.start} max={period.end} onChange={(e) => e.target.value && onRange(e.target.value, period.end)} className="w-40" />
          </label>
          <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
            Hasta
            <Input type="date" value={period.end} min={period.start} max={today} onChange={(e) => e.target.value && onRange(period.start, e.target.value)} className="w-40" />
          </label>
        </div>
      ) : null}
    </div>
  )
}
