import { formatGTQ } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Panel } from './dashboard-ui'
import type { FinancialDashboard } from './schemas'

function Bar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className="font-medium tabular-nums">{formatGTQ(value)}</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className={cn('h-full rounded-full', color)} style={{ width: `${max > 0 ? (Math.max(0, value) / max) * 100 : 0}%` }} />
      </div>
    </div>
  )
}

/** Ingresos vs egresos del periodo, flujo neto, y por cobrar vs por pagar (a la fecha). */
export function CashflowCard({ data }: { data: FinancialDashboard }) {
  const max = Math.max(data.total_income, data.total_expense)
  const net = data.net_cashflow
  const owedTotal = data.accounts_receivable + data.accounts_payable
  const diff = data.accounts_payable - data.accounts_receivable
  const receivablePct = owedTotal > 0 ? (data.accounts_receivable / owedTotal) * 100 : 0
  return (
    <Panel title="Ingresos vs. egresos" description="Dinero que entró y salió en el periodo.">
      <Bar label="Ingresos" value={data.total_income} max={max} color="bg-chart-1" />
      <Bar label="Egresos" value={data.total_expense} max={max} color="bg-chart-3" />
      <div className="flex items-baseline justify-between gap-3 border-t pt-3 text-sm">
        <span className="font-medium">Flujo neto</span>
        <span className={cn('text-base font-semibold tabular-nums', net > 0 && 'text-success', net < 0 && 'text-destructive')}>
          {net > 0 ? '+ ' : ''}
          {formatGTQ(net)}
        </span>
      </div>
      <div className="flex flex-col gap-1.5 border-t pt-3">
        <div className="flex justify-between gap-3 text-sm">
          <span>Por cobrar <span className="font-medium tabular-nums">{formatGTQ(data.accounts_receivable)}</span></span>
          <span>Por pagar <span className="font-medium tabular-nums">{formatGTQ(data.accounts_payable)}</span></span>
        </div>
        <div className="flex h-3 overflow-hidden rounded-full bg-muted" role="img" aria-label={`Por cobrar ${formatGTQ(data.accounts_receivable)} y por pagar ${formatGTQ(data.accounts_payable)}`}>
          <div className="h-full bg-chart-2" style={{ width: `${receivablePct}%` }} />
          <div className="h-full bg-chart-4" style={{ width: owedTotal > 0 ? `${100 - receivablePct}%` : '0%' }} />
        </div>
        <p className="text-xs text-muted-foreground">
          {owedTotal === 0
            ? 'No hay saldos pendientes.'
            : diff > 0
              ? `Debes ${formatGTQ(diff)} más de lo que te deben.`
              : diff < 0
                ? `Te deben ${formatGTQ(-diff)} más de lo que debes.`
                : 'Lo que debes y lo que te deben está a la par.'}
        </p>
      </div>
    </Panel>
  )
}
