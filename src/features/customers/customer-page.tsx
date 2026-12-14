import { ArrowLeftIcon, PencilIcon, ShoppingCartIcon, UserRoundSearchIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { FormAlert } from '@/components/form-alert'
import { StatusBadge } from '@/components/status-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { parseModules } from '@/config/modules'
import { canManage } from '@/config/roles'
import { useActiveBusiness } from '@/features/business/business-context'
import { errorMessage } from '@/lib/errors'
import { formatGTQ } from '@/lib/format'
import { CustomerDialog } from './customer-dialog'
import { CustomerJourney } from './customer-journey'
import { useCustomerMutations, useCustomerQuery, useCustomerTotalsQuery } from './customer-queries'
import { customerError } from './errors'
import { NoteComposer } from './note-composer'
import { typeLabel, type Customer } from './types'

function Datum({ label, value, mono }: { label: string; value: string | null; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={mono ? 'font-mono text-sm break-words' : 'text-sm break-words'}>{value || '—'}</dd>
    </div>
  )
}

function Totals({ orgId, customerId }: { orgId: string; customerId: string }) {
  const totals = useCustomerTotalsQuery(orgId, customerId, true)
  if (totals.error) return <FormAlert message={`No pudimos calcular los totales. ${errorMessage(totals.error)}`} />
  const d = totals.data
  const stats = [
    { label: 'Compras confirmadas', value: d ? String(d.count) : null },
    { label: 'Total comprado', value: d ? formatGTQ(d.total) : null },
    { label: 'Saldo por cobrar', value: d ? formatGTQ(d.balance) : null },
  ]
  return (
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {stats.map((s) => (
        <Card key={s.label} className="gap-1 p-4">
          <dt className="text-xs text-muted-foreground">{s.label}</dt>
          <dd className="font-heading text-xl font-semibold tabular-nums">{s.value ?? <Skeleton className="h-7 w-24" />}</dd>
        </Card>
      ))}
    </dl>
  )
}

function Header({ customer, canEdit, salesEnabled, orgId, search, onEdit }: { customer: Customer; canEdit: boolean; salesEnabled: boolean; orgId: string; search: string; onEdit: () => void }) {
  const { setActive } = useCustomerMutations(orgId)
  async function toggle() {
    try {
      await setActive.mutateAsync({ id: customer.id, active: !customer.is_active })
      toast.success(customer.is_active ? 'Cliente desactivado.' : 'Cliente activado.')
    } catch (e) {
      toast.error(customerError(e))
    }
  }
  return (
    <Card className="gap-4 p-4">
      <Link to={`/clientes${search}`} className="inline-flex w-fit items-center gap-1 text-sm text-primary hover:underline lg:hidden">
        <ArrowLeftIcon className="size-4" aria-hidden="true" />
        Clientes
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-heading text-lg font-semibold break-words">{customer.name}</h2>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <Badge variant="secondary">{typeLabel(customer.customer_type)}</Badge>
            <StatusBadge active={customer.is_active} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit && customer.is_active && salesEnabled ? (
            <Button asChild>
              <Link to={`/ventas/nueva?cliente=${customer.id}`}>
                <ShoppingCartIcon data-icon="inline-start" aria-hidden="true" />
                Nueva venta
              </Link>
            </Button>
          ) : null}
          {canEdit ? (
            <>
              <Button variant="outline" onClick={onEdit}>
                <PencilIcon data-icon="inline-start" aria-hidden="true" />
                Editar
              </Button>
              <Button variant="outline" disabled={setActive.isPending} onClick={() => void toggle()}>
                {customer.is_active ? 'Desactivar' : 'Activar'}
              </Button>
            </>
          ) : null}
        </div>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        <Datum label="NIT" value={customer.nit} mono />
        <Datum label="Teléfono" value={customer.phone} />
        <Datum label="Correo" value={customer.email} />
        <Datum label="Departamento" value={customer.department} />
        <div className="sm:col-span-2">
          <Datum label="Dirección" value={customer.address} />
        </div>
      </dl>
    </Card>
  )
}

/** Ficha: staff ve datos y notas (solo lectura); montos y ventas son de dueño/admin (las ventas son solo para ellos). */
export default function CustomerPage() {
  const { id = '' } = useParams()
  const { search } = useOutletContext<{ search: string }>()
  const { org, role } = useActiveBusiness()
  const canEdit = canManage(role)
  const customer = useCustomerQuery(org.id, id)
  const [editing, setEditing] = useState(false)

  if (customer.isPending) {
    return (
      <div className="flex flex-col gap-3" role="status" aria-label="Cargando cliente">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }
  if (customer.error) return <FormAlert message={`No pudimos cargar el cliente. ${errorMessage(customer.error)}`} />
  if (!customer.data) {
    return (
      <Card className="items-center gap-2 px-6 py-14 text-center">
        <UserRoundSearchIcon className="size-8 text-muted-foreground" aria-hidden="true" />
        <p className="font-medium">No encontramos este cliente</p>
        <Button asChild variant="outline">
          <Link to={`/clientes${search}`}>Volver a clientes</Link>
        </Button>
      </Card>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      <Header customer={customer.data} canEdit={canEdit} salesEnabled={parseModules(org.modules).ventas} orgId={org.id} search={search} onEdit={() => setEditing(true)} />
      {canEdit ? <Totals orgId={org.id} customerId={customer.data.id} /> : null}
      {/* Cualquier miembro crea notas (backend fix/staff-notas); editar y borrar es de dueño/admin. */}
      <NoteComposer orgId={org.id} customerId={customer.data.id} />
      <CustomerJourney orgId={org.id} customerId={customer.data.id} showSales={canEdit} />
      {editing ? <CustomerDialog orgId={org.id} customer={customer.data} onClose={() => setEditing(false)} /> : null}
    </div>
  )
}
