import { ArrowLeftIcon, PencilIcon, SearchXIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { FormAlert } from '@/components/form-alert'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { canManage } from '@/config/roles'
import { useActiveBusiness } from '@/features/business/business-context'
import { errorMessage } from '@/lib/errors'
import { formatDate } from '@/lib/format'
import { supplierError } from './errors'
import { SupplierDialog } from './supplier-dialog'
import { SupplierPurchases } from './supplier-purchases'
import { useSupplierMutations, useSupplierQuery } from './supplier-queries'
import type { Supplier } from './types'

function Datum({ label, value, mono }: { label: string; value: string | null; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={mono ? 'font-mono text-sm break-words' : 'text-sm break-words'}>{value || '—'}</dd>
    </div>
  )
}

function Header({ supplier, canEdit, orgId, search, onEdit }: { supplier: Supplier; canEdit: boolean; orgId: string; search: string; onEdit: () => void }) {
  const { setActive } = useSupplierMutations(orgId)
  async function toggle() {
    try {
      await setActive.mutateAsync({ id: supplier.id, active: !supplier.is_active })
      toast.success(supplier.is_active ? 'Proveedor desactivado.' : 'Proveedor activado.')
    } catch (e) {
      toast.error(supplierError(e))
    }
  }
  return (
    <Card className="gap-4 p-4">
      <Link to={`/proveedores${search}`} className="inline-flex w-fit items-center gap-1 text-sm text-primary hover:underline lg:hidden">
        <ArrowLeftIcon className="size-4" aria-hidden="true" />
        Proveedores
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-heading text-lg font-semibold break-words">{supplier.name}</h2>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <StatusBadge active={supplier.is_active} />
          </div>
        </div>
        {canEdit ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={onEdit}>
              <PencilIcon data-icon="inline-start" aria-hidden="true" />
              Editar
            </Button>
            <Button variant="outline" disabled={setActive.isPending} onClick={() => void toggle()}>
              {supplier.is_active ? 'Desactivar' : 'Activar'}
            </Button>
          </div>
        ) : null}
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        <Datum label="NIT" value={supplier.nit} mono />
        <Datum label="Contacto" value={supplier.contact_name} />
        <Datum label="Teléfono" value={supplier.phone} />
        <Datum label="Correo" value={supplier.email} />
        <div className="sm:col-span-2">
          <Datum label="Dirección" value={supplier.address} />
        </div>
        <Datum label="Creado" value={formatDate(supplier.created_at)} />
      </dl>
    </Card>
  )
}

/** Ficha: todos los miembros leen; editar y activar/desactivar es de dueño/admin. */
export default function SupplierPage() {
  const { id = '' } = useParams()
  const { search } = useOutletContext<{ search: string }>()
  const { org, role } = useActiveBusiness()
  const canEdit = canManage(role)
  const supplier = useSupplierQuery(org.id, id)
  const [editing, setEditing] = useState(false)

  if (supplier.isPending) {
    return (
      <div className="flex flex-col gap-3" role="status" aria-label="Cargando proveedor">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }
  if (supplier.error) return <FormAlert message={`No pudimos cargar el proveedor. ${errorMessage(supplier.error)}`} />
  if (!supplier.data) {
    return (
      <Card className="items-center gap-2 px-6 py-14 text-center">
        <SearchXIcon className="size-8 text-muted-foreground" aria-hidden="true" />
        <p className="font-medium">No encontramos este proveedor</p>
        <Button asChild variant="outline">
          <Link to={`/proveedores${search}`}>Volver a proveedores</Link>
        </Button>
      </Card>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      <Header supplier={supplier.data} canEdit={canEdit} orgId={org.id} search={search} onEdit={() => setEditing(true)} />
      <Card className="gap-2 p-4">
        <h3 className="text-sm font-medium">Notas</h3>
        <p className="text-sm break-words whitespace-pre-wrap text-muted-foreground">{supplier.data.notes || 'Sin notas.'}</p>
      </Card>
      {canEdit ? <SupplierPurchases orgId={org.id} supplierId={supplier.data.id} /> : null}
      {editing ? <SupplierDialog orgId={org.id} supplier={supplier.data} onClose={() => setEditing(false)} /> : null}
    </div>
  )
}
