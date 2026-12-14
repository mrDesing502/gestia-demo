import { ArrowLeftIcon, BanIcon, HandCoinsIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { FormAlert } from '@/components/form-alert'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { canManage } from '@/config/roles'
import { useActiveBusiness } from '@/features/business/business-context'
import { formatDateTime } from '@/lib/format'
import { CancelPurchaseDialog } from './cancel-purchase-dialog'
import { usePurchaseDetailQuery, usePurchasePaymentsQuery } from './detail-queries'
import { purchaseBalance, type PurchaseDetail } from './detail-types'
import { purchaseError } from './errors'
import { PurchasePaymentBadge, PurchaseStatusBadge } from './purchase-badges'
import { PurchaseDetailLines, PurchaseDetailSummary, PurchaseParties, PurchasePayments } from './purchase-detail-parts'
import { PurchasePaymentDialog } from './purchase-payment-dialog'

function BackLink() {
  return (
    <Link to="/compras" className="inline-flex items-center gap-1 self-start text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeftIcon className="size-4" aria-hidden="true" />
      Compras
    </Link>
  )
}

function subtitle(po: PurchaseDetail): string {
  const when = po.status === 'received' && po.receivedAt ? `Recibida el ${formatDateTime(po.receivedAt)}` : `Creada el ${formatDateTime(po.createdAt)}`
  return [when, `bodega ${po.warehouseName}`].join(' · ')
}

/** Detalle de compra en `/compras/:id`. Solo owner/admin; el borrador se sigue editando en `/compras/nueva`. */
export default function PurchaseDetailPage() {
  const { id = '' } = useParams()
  const { org, role } = useActiveBusiness()
  const detail = usePurchaseDetailQuery(org.id, id)
  const payments = usePurchasePaymentsQuery(org.id, id)
  const [paying, setPaying] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  if (!canManage(role)) return <Navigate to="/" replace />
  const po = detail.data
  if (po?.status === 'draft') return <Navigate to={`/compras/nueva?borrador=${po.id}`} replace />

  if (detail.isPending) {
    return (
      <section className="flex flex-col gap-4">
        <BackLink />
        <Skeleton className="h-64 w-full" role="status" aria-label="Cargando la compra" />
      </section>
    )
  }
  if (detail.error || !po) {
    return (
      <section className="flex flex-col gap-4">
        <BackLink />
        <FormAlert message={detail.error ? `No pudimos cargar la compra. ${purchaseError(detail.error)}` : 'No encontramos esa compra en este negocio.'} />
      </section>
    )
  }

  const balance = purchaseBalance(po.total, po.paidAmount)
  const received = po.status === 'received'

  return (
    <section className="flex flex-col gap-4">
      <BackLink />
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-mono text-xl font-semibold">{po.poNumber}</h1>
            <PurchaseStatusBadge status={po.status} />
            <PurchasePaymentBadge status={po.paymentStatus} purchaseStatus={po.status} />
          </div>
          <p className="text-sm text-muted-foreground">{subtitle(po)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {received ? (
            <Button variant="outline" className="text-destructive" onClick={() => setCancelling(true)}>
              <BanIcon data-icon="inline-start" aria-hidden="true" />
              Anular compra
            </Button>
          ) : null}
          {received && balance > 0 ? (
            <Button onClick={() => setPaying(true)}>
              <HandCoinsIcon data-icon="inline-start" aria-hidden="true" />
              Registrar pago
            </Button>
          ) : null}
        </div>
      </header>
      {po.status === 'cancelled' ? (
        <Alert variant="destructive">
          <BanIcon aria-hidden="true" />
          <AlertTitle>Compra anulada{po.cancelledAt ? ` el ${formatDateTime(po.cancelledAt)}` : ''}</AlertTitle>
          <AlertDescription>{po.cancellationReason ? `Motivo: ${po.cancellationReason}` : 'Sin motivo registrado.'}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[999_1_32rem] flex-col gap-4">
          <PurchaseParties po={po} />
          <PurchaseDetailLines lines={po.lines} />
          <PurchasePayments payments={payments.data} pending={payments.isPending} error={payments.error} />
        </div>
        <div className="min-w-0 flex-[1_1_16rem]">
          <PurchaseDetailSummary po={po} />
        </div>
      </div>
      <PurchasePaymentDialog orgId={org.id} poId={po.id} poNumber={po.poNumber} balance={balance} open={paying} onOpenChange={setPaying} />
      <CancelPurchaseDialog orgId={org.id} poId={po.id} poNumber={po.poNumber} paidAmount={po.paidAmount} open={cancelling} onOpenChange={setCancelling} />
    </section>
  )
}
