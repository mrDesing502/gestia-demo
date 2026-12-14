import { Card } from '@/components/ui/card'
import { formatGTQ, formatQuantity } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { SaleDetail } from './detail-types'

function Row({ label, value, tone, strong }: { label: string; value: string; tone?: string; strong?: boolean }) {
  return (
    <div className={cn('flex items-baseline justify-between gap-3', strong && 'text-base font-semibold')}>
      <dt>{label}</dt>
      <dd className={cn('tabular-nums', tone)}>{value}</dd>
    </div>
  )
}

/** Totales de la venta. `discount_total` incluye la promoción, así que los descuentos de línea son la diferencia. */
export function SaleDetailSummary({ sale }: { sale: SaleDetail }) {
  const lineDiscount = Math.max(0, sale.discountTotal - sale.promotionDiscount)
  const units = sale.lines.reduce((sum, l) => sum + l.quantity, 0)
  const balance = Math.max(0, Math.round((sale.total - sale.paidAmount) * 100) / 100)
  const confirmed = sale.status === 'confirmed'
  return (
    <Card className="gap-3 p-4">
      <h2 className="font-heading text-base font-semibold">Resumen</h2>
      <p className="text-sm text-muted-foreground">
        {sale.lines.length} {sale.lines.length === 1 ? 'línea' : 'líneas'} · {formatQuantity(units)} {units === 1 ? 'unidad' : 'unidades'}
      </p>
      <dl className="flex flex-col gap-2 text-sm">
        <Row label="Subtotal" value={formatGTQ(sale.subtotal)} />
        {lineDiscount > 0 ? <Row label="Descuentos de línea" value={`− ${formatGTQ(lineDiscount)}`} tone="text-success" /> : null}
        {sale.promotionDiscount > 0 ? <Row label={`Promoción${sale.promotionName ? ` «${sale.promotionName}»` : ''}`} value={`− ${formatGTQ(sale.promotionDiscount)}`} tone="text-success" /> : null}
        <div className="border-t pt-2">
          <Row label="Total" value={formatGTQ(sale.total)} strong />
        </div>
        {confirmed ? (
          <>
            <Row label="Cobrado" value={formatGTQ(sale.paidAmount)} />
            <div className={cn('flex items-baseline justify-between gap-3 rounded-lg px-2.5 py-2 font-semibold', balance > 0 ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success')}>
              <dt>Saldo</dt>
              <dd className="tabular-nums">{formatGTQ(balance)}</dd>
            </div>
          </>
        ) : null}
      </dl>
      <p className="text-xs text-muted-foreground">
        Sin IVA.{confirmed ? ' Anular devuelve las existencias a la bodega.' : null}
      </p>
    </Card>
  )
}
