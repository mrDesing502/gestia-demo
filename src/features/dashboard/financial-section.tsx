import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { formatDayRange, formatGTQ, addDaysToDate, todayInGuatemala } from '@/lib/format'
import { cn } from '@/lib/utils'
import { CashflowCard } from './cashflow-card'
import { useFinancialQuery, useSalesByDayQuery } from './dashboard-queries'
import { PanelError, PanelSkeleton, Stat, StatSkeletons } from './dashboard-ui'
import { PeriodBar } from './period-bar'
import { readPeriod, type PeriodKind } from './period'
import { ProfitabilityCard } from './profitability-card'
import { SalesByDayChart } from './sales-by-day-chart'

/** Finanzas del dashboard (solo owner/admin). El periodo vive en la URL: `periodo`, `desde`, `hasta`. */
export function FinancialSection({ orgId }: { orgId: string }) {
  const [params, setParams] = useSearchParams()
  const period = readPeriod(params)
  const financial = useFinancialQuery(orgId, period.start, period.end)
  const sales = useSalesByDayQuery(orgId, period.start, period.end)

  const setPeriod = useCallback(
    (kind: PeriodKind, start?: string, end?: string) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          next.delete('periodo')
          next.delete('desde')
          next.delete('hasta')
          if (kind !== 'mes') next.set('periodo', kind)
          if (kind === 'rango') {
            const last7 = addDaysToDate(todayInGuatemala(), -6)
            next.set('desde', start ?? last7)
            next.set('hasta', end ?? todayInGuatemala())
          }
          return next
        },
        { replace: true },
      ),
    [setParams],
  )

  const d = financial.data
  const net = d?.net_cashflow ?? 0
  return (
    <section aria-labelledby="finanzas-titulo" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="finanzas-titulo" className="text-base font-semibold">
            Finanzas
          </h2>
          <p className="text-sm text-muted-foreground">{formatDayRange(period.start, period.end)} · solo owner y admin</p>
        </div>
        <PeriodBar period={period} onKind={(k) => setPeriod(k)} onRange={(s, e) => setPeriod('rango', s, e)} />
      </div>

      {financial.isError && !d ? (
        <PanelError error={financial.error} onRetry={() => void financial.refetch()} />
      ) : !d ? (
        <StatSkeletons count={5} className="grid grid-cols-2 gap-3 lg:grid-cols-5" />
      ) : (
        <div className={cn('grid grid-cols-2 gap-3 lg:grid-cols-5', financial.isPlaceholderData && 'opacity-60')}>
          <Stat label="Ingresos" value={formatGTQ(d.total_income)} hint="Ventas, cobros y reintegros" />
          <Stat label="Egresos" value={formatGTQ(d.total_expense)} hint="Compras, pagos y gastos" />
          <Stat label="Flujo neto" value={formatGTQ(net)} hint="Ingresos − egresos" tone={net > 0 ? 'text-success' : net < 0 ? 'text-destructive' : undefined} />
          <Stat label="Por cobrar" value={formatGTQ(d.accounts_receivable)} hint="Saldo de ventas, a la fecha" />
          <Stat label="Por pagar" value={formatGTQ(d.accounts_payable)} hint="Saldo de compras, a la fecha" />
        </div>
      )}

      {sales.isError && !sales.data ? (
        <PanelError error={sales.error} onRetry={() => void sales.refetch()} />
      ) : !sales.data ? (
        <PanelSkeleton height="h-72" />
      ) : (
        <div className={cn(sales.isPlaceholderData && 'opacity-60')}>
          <SalesByDayChart days={sales.data} promotionDiscount={d?.promotion_discount_total ?? 0} />
        </div>
      )}

      {d ? (
        <div className={cn('grid gap-4 lg:grid-cols-2', financial.isPlaceholderData && 'opacity-60')}>
          <CashflowCard data={d} />
          <ProfitabilityCard rows={d.profitability_by_type} />
        </div>
      ) : financial.isError ? null : (
        <PanelSkeleton height="h-64" />
      )}
    </section>
  )
}
