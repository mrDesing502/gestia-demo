import { ArrowLeftIcon, PrinterIcon } from 'lucide-react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { FilterChip } from '@/components/filter-chip'
import { FormAlert } from '@/components/form-alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { canManage } from '@/config/roles'
import { useActiveBusiness } from '@/features/business/business-context'
import { saleError } from './errors'
import { ReceiptDocument, type ReceiptFormat } from './receipt-document'
import { useReceiptQuery } from './receipt-queries'

const PAGE_SIZES: Record<ReceiptFormat, string> = {
  carta: '@page { size: letter; margin: 16mm; }',
  ticket: '@page { size: 80mm 297mm; margin: 4mm; }',
}

/**
 * Recibo imprimible en `/ventas/:id/recibo` (fuera del shell: al imprimir solo sale la hoja).
 * Formato en la URL: `?formato=ticket` (por defecto carta). Solo owner/admin: el recibo trae montos.
 */
export default function ReceiptPage() {
  const { id = '' } = useParams()
  const { org, role } = useActiveBusiness()
  const [params, setParams] = useSearchParams()
  const receipt = useReceiptQuery(org.id, id)
  const format: ReceiptFormat = params.get('formato') === 'ticket' ? 'ticket' : 'carta'

  if (!canManage(role)) return <Navigate to="/despacho" replace />

  const setFormat = (f: ReceiptFormat) => setParams(f === 'carta' ? {} : { formato: f }, { replace: true })
  const back = `/ventas/${id}`

  return (
    <div className="min-h-svh bg-muted print:min-h-0 print:bg-transparent">
      <style>{PAGE_SIZES[format]}</style>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-card px-4 py-3 print:hidden lg:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <Link to={back} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeftIcon className="size-4" aria-hidden="true" />
            {receipt.data?.receipt_number ?? 'Venta'}
          </Link>
          <span className="text-sm font-medium">Vista de impresión</span>
          <div role="group" aria-label="Formato de impresión" className="flex gap-2">
            <FilterChip pressed={format === 'carta'} onClick={() => setFormat('carta')}>
              Carta
            </FilterChip>
            <FilterChip pressed={format === 'ticket'} onClick={() => setFormat('ticket')}>
              Ticket 80 mm
            </FilterChip>
          </div>
        </div>
        <Button onClick={() => window.print()} disabled={!receipt.data}>
          <PrinterIcon data-icon="inline-start" aria-hidden="true" />
          Imprimir
        </Button>
      </div>
      <main className="flex justify-center p-4 lg:p-8 print:p-0">
        {receipt.isPending ? (
          <Skeleton className="h-96 w-full max-w-2xl" role="status" aria-label="Cargando el recibo" />
        ) : receipt.error ? (
          <div className="w-full max-w-2xl">
            <FormAlert message={`No pudimos cargar el recibo. ${saleError(receipt.error)}`} />
          </div>
        ) : (
          <ReceiptDocument receipt={receipt.data} format={format} />
        )}
      </main>
    </div>
  )
}
