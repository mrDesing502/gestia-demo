import { ArrowLeftIcon, BanIcon, HandCoinsIcon, PrinterIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { FormAlert } from '@/components/form-alert'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { canManage } from '@/config/roles'
import { useActiveBusiness } from '@/features/business/business-context'
import { formatDateTime } from '@/lib/format'
import { CancelSaleDialog } from './cancel-sale-dialog'
import type { SaleDetail } from './detail-types'
import { saleError } from './errors'
import { PaymentDialog } from './payment-dialog'
import { PaymentBadge, SaleStatusBadge } from './sale-badges'
import { SaleDetailLines } from './sale-detail-lines'
import { useSaleDetailQuery, useSalePaymentsQuery } from './sale-detail-queries'
import { SaleDetailSummary } from './sale-detail-summary'
import { SalePayments } from './sale-payments'

function BackLink() {
  return (
    <Link to="/ventas" className="inline-flex items-center gap-1 self-start text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeftIcon className="size-4" aria-hidden="true" />
      Ventas
    </Link>
  )
}

function Datum({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 flex-1 basis-48">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm break-words">{children}</dd>
    </div>
  )
}

function Parties({ sale }: { sale: SaleDetail }) {
  return (
    <Card className="p-4">
      <dl className="flex flex-wrap gap-x-8 gap-y-4">
        <Datum label="Cliente">
          {sale.customer ? (
            <Link to={`/clientes/${sale.customer.id}`} className="font-medium text-primary hover:underline">
              {sale.customer.name}
            </Link>
          ) : (
            '—'
          )}
          {sale.customer?.phone ? <span className="block text-xs text-muted-foreground">{sale.customer.phone}</span> : null}
        </Datum>
        <Datum label="Facturar a">
          <span className="font-medium">{sale.billingName}</span>
          <span className="block font-mono text-xs text-muted-foreground">NIT {sale.billingNit}</span>
        </Datum>
        <Datum label="Notas">{sale.notes || <span className="text-muted-foreground">—</span>}</Datum>
      </dl>
    </Card>
  )
}

function subtitle(sale: SaleDetail): string {
  const when = sale.status === 'confirmed' && sale.confirmedAt ? `Confirmada el ${formatDateTime(sale.confirmedAt)}` : `Creada el ${formatDateTime(sale.createdAt)}`
  return [when, `bodega ${sale.warehouseName}`, `precio ${sale.priceTier === 'wholesale' ? 'mayorista' : 'minorista'}`].join(' · ')
}

/** Detalle de venta en `/ventas/:id`. Solo owner/admin (staff va a `/despacho`); el borrador se sigue editando en `/ventas/nueva`. */
export default function SaleDetailPage() {
  const { id = '' } = useParams()
  const { org, role } = useActiveBusiness()
  const manager = canManage(role)
  const detail = useSaleDetailQuery(org.id, id)
  const payments = useSalePaymentsQuery(org.id, id)
  const [paying, setPaying] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  if (!manager) return <Navigate to="/despacho" replace />
  const sale = detail.data
  if (sale?.status === 'draft') return <Navigate to={`/ventas/nueva?borrador=${sale.id}`} replace />

  if (detail.isPending) {
    return (
      <section className="flex flex-col gap-4">
        <BackLink />
        <Skeleton className="h-64 w-full" role="status" aria-label="Cargando la venta" />
      </section>
    )
  }
  if (detail.error || !sale) {
    return (
      <section className="flex flex-col gap-4">
        <BackLink />
        <FormAlert message={detail.error ? `No pudimos cargar la venta. ${saleError(detail.error)}` : 'No encontramos esa venta en este negocio.'} />
      </section>
    )
  }

  const balance = Math.max(0, Math.round((sale.total - sale.paidAmount) * 100) / 100)
  const confirmed = sale.status === 'confirmed'
  const canPay = confirmed && balance > 0

  return (
    <section className="flex flex-col gap-4">
      <BackLink />
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-mono text-xl font-semibold">{sale.saleNumber}</h1>
            <SaleStatusBadge status={sale.status} />
            <PaymentBadge status={sale.paymentStatus} saleStatus={sale.status} />
          </div>
          <p className="text-sm text-muted-foreground">{subtitle(sale)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {confirmed ? (
            <Button variant="outline" className="text-destructive" onClick={() => setCancelling(true)}>
              <BanIcon data-icon="inline-start" aria-hidden="true" />
              Anular venta
            </Button>
          ) : null}
          {sale.status !== 'draft' ? (
            <Button variant="outline" asChild>
              <Link to={`/ventas/${sale.id}/recibo`}>
                <PrinterIcon data-icon="inline-start" aria-hidden="true" />
                Imprimir recibo
              </Link>
            </Button>
          ) : null}
          {canPay ? (
            <Button onClick={() => setPaying(true)}>
              <HandCoinsIcon data-icon="inline-start" aria-hidden="true" />
              Registrar cobro
            </Button>
          ) : null}
        </div>
      </header>
      {sale.status === 'cancelled' ? (
        <Alert variant="destructive">
          <BanIcon aria-hidden="true" />
          <AlertTitle>Venta anulada{sale.cancelledAt ? ` el ${formatDateTime(sale.cancelledAt)}` : ''}</AlertTitle>
          <AlertDescription>{sale.cancellationReason ? `Motivo: ${sale.cancellationReason}` : 'Sin motivo registrado.'}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[999_1_32rem] flex-col gap-4">
          <Parties sale={sale} />
          <SaleDetailLines lines={sale.lines} />
          <SalePayments payments={payments.data} pending={payments.isPending} error={payments.error} />
        </div>
        <div className="min-w-0 flex-[1_1_16rem]">
          <SaleDetailSummary sale={sale} />
        </div>
      </div>
      <PaymentDialog orgId={org.id} saleId={sale.id} saleNumber={sale.saleNumber} balance={balance} open={paying} onOpenChange={setPaying} />
      <CancelSaleDialog orgId={org.id} saleId={sale.id} saleNumber={sale.saleNumber} paidAmount={sale.paidAmount} open={cancelling} onOpenChange={setCancelling} />
    </section>
  )
}
