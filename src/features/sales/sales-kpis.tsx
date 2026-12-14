import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatGTQ } from '@/lib/format'
import type { SalesKpis } from './list-types'

function Kpi({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <Card className="gap-1 px-4 py-3">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-xl font-semibold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </Card>
  )
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export function SalesKpiCards({ kpis }: { kpis: SalesKpis | undefined }) {
  if (!kpis) {
    return (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" role="status" aria-label="Cargando indicadores">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
    )
  }
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Kpi label="Vendido en el periodo" value={formatGTQ(kpis.soldTotal)} hint={plural(kpis.soldCount, 'venta confirmada', 'ventas confirmadas')} />
      <Kpi label="Por cobrar" value={formatGTQ(kpis.receivable)} hint={plural(kpis.receivableCount, 'venta con saldo', 'ventas con saldo')} />
      <Kpi label="Borradores abiertos" value={String(kpis.draftCount)} hint="Sin confirmar" />
      <Kpi label="Anuladas" value={String(kpis.cancelledCount)} hint="En el periodo" />
    </div>
  )
}
