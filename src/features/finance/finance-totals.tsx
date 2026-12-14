import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatGTQ } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { FinanceTotals } from './types'

function Total({ label, value, hint, tone }: { label: string; value: string; hint: string; tone?: string }) {
  return (
    <Card className="gap-1 px-4 py-3">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={cn('text-xl font-semibold tabular-nums', tone)}>{value}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </Card>
  )
}

export function FinanceTotalsCards({ totals }: { totals: FinanceTotals | undefined }) {
  if (!totals) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" role="status" aria-label="Cargando totales">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
    )
  }
  const netTone = totals.net > 0 ? 'text-success' : totals.net < 0 ? 'text-destructive' : undefined
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <Total label="Ingresos" value={formatGTQ(totals.income)} hint="Dinero que entró en el periodo" tone="text-success" />
      <Total label="Egresos" value={formatGTQ(totals.expense)} hint="Dinero que salió en el periodo" tone="text-destructive" />
      <Total label="Neto" value={formatGTQ(totals.net)} hint={`${totals.count} ${totals.count === 1 ? 'movimiento' : 'movimientos'}`} tone={netTone} />
    </div>
  )
}
