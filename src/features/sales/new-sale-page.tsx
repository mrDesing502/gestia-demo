import { ArrowLeftIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { FormAlert } from '@/components/form-alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { canManage } from '@/config/roles'
import { useActiveBusiness } from '@/features/business/business-context'
import { useWarehousesQuery } from '@/features/inventory/inventory-queries'
import { saleError } from './errors'
import { NewSaleForm } from './new-sale-form'
import { useDraftQuery, useSaleCustomerQuery } from './sales-queries'

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Nueva venta</h1>
      {children}
    </section>
  )
}

/**
 * Nueva venta en `/ventas/nueva`. Parámetros:
 * - `?cliente=<id>` preselecciona el cliente (ficha de cliente).
 * - `?borrador=<id>` reanuda un borrador guardado (se agrega solo al guardar por primera vez).
 */
export default function NewSalePage() {
  const { org, role } = useActiveBusiness()
  const [params] = useSearchParams()
  // Se leen una sola vez: al guardar se escribe `?borrador=` en la URL y no debe reiniciar el formulario.
  const [draftId] = useState(params.get('borrador'))
  const [presetCustomer] = useState(params.get('cliente'))
  const draft = useDraftQuery(org.id, draftId)
  const customerId = draftId ? (draft.data?.sale.customer_id ?? null) : presetCustomer
  const customer = useSaleCustomerQuery(org.id, customerId)
  const warehouses = useWarehousesQuery(org.id)

  if (!canManage(role)) return <Navigate to="/despacho" replace />

  const error = draft.error ?? customer.error ?? warehouses.error
  if (error) {
    return (
      <Frame>
        <FormAlert message={`No pudimos cargar la pantalla. ${saleError(error)}`} />
      </Frame>
    )
  }
  if (warehouses.isPending || (draftId && draft.isPending) || (customerId && customer.isPending)) {
    return (
      <Frame>
        <Skeleton className="h-64 w-full" role="status" aria-label="Cargando la venta" />
      </Frame>
    )
  }
  if (draftId && (!draft.data || draft.data.sale.status !== 'draft')) {
    return (
      <Frame>
        <FormAlert message={draft.data ? 'Esta venta ya no es un borrador, así que no se puede editar.' : 'No encontramos ese borrador.'} />
        <Button asChild variant="outline" className="self-start">
          <Link to="/ventas">
            <ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
            Volver a ventas
          </Link>
        </Button>
      </Frame>
    )
  }
  const activeWarehouses = (warehouses.data ?? []).filter((w) => w.is_active || w.id === draft.data?.sale.warehouse_id)
  return (
    <NewSaleForm
      orgId={org.id}
      warehouses={activeWarehouses}
      initialCustomer={customer.data?.is_active || draftId ? (customer.data ?? null) : null}
      initialDraft={draft.data ?? null}
    />
  )
}
