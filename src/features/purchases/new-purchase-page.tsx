import { ArrowLeftIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { FormAlert } from '@/components/form-alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { canManage } from '@/config/roles'
import { useActiveBusiness } from '@/features/business/business-context'
import { useWarehousesQuery } from '@/features/inventory/inventory-queries'
import { purchaseError } from './errors'
import { usePurchaseDraftQuery, usePurchaseSupplierQuery } from './purchase-queries'
import { NewPurchaseForm } from './new-purchase-form'

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Nueva compra</h1>
      {children}
    </section>
  )
}

/**
 * Nueva compra en `/compras/nueva`. `?borrador=<id>` reanuda un borrador guardado
 * (se agrega solo al guardar por primera vez).
 */
export default function NewPurchasePage() {
  const { org, role } = useActiveBusiness()
  const [params] = useSearchParams()
  // Se lee una sola vez: al guardar se escribe `?borrador=` en la URL y no debe reiniciar el formulario.
  const [draftId] = useState(params.get('borrador'))
  const draft = usePurchaseDraftQuery(org.id, draftId)
  const supplierId = draftId ? (draft.data?.order.supplier_id ?? null) : null
  const supplier = usePurchaseSupplierQuery(org.id, supplierId)
  const warehouses = useWarehousesQuery(org.id)

  if (!canManage(role)) return <Navigate to="/" replace />

  const error = draft.error ?? supplier.error ?? warehouses.error
  if (error) {
    return (
      <Frame>
        <FormAlert message={`No pudimos cargar la pantalla. ${purchaseError(error)}`} />
      </Frame>
    )
  }
  if (warehouses.isPending || (draftId && draft.isPending) || (supplierId && supplier.isPending)) {
    return (
      <Frame>
        <Skeleton className="h-64 w-full" role="status" aria-label="Cargando la compra" />
      </Frame>
    )
  }
  if (draftId && (!draft.data || draft.data.order.status !== 'draft')) {
    return (
      <Frame>
        <FormAlert message={draft.data ? 'Esta compra ya no es un borrador, así que no se puede editar.' : 'No encontramos ese borrador.'} />
        <Button asChild variant="outline" className="self-start">
          <Link to="/compras">
            <ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
            Volver a compras
          </Link>
        </Button>
      </Frame>
    )
  }
  const activeWarehouses = (warehouses.data ?? []).filter((w) => w.is_active || w.id === draft.data?.order.warehouse_id)
  return <NewPurchaseForm orgId={org.id} warehouses={activeWarehouses} initialSupplier={supplier.data ?? null} initialDraft={draft.data ?? null} />
}
