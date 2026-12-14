import { PlusIcon, WarehouseIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { FormAlert } from '@/components/form-alert'
import { StatusBadge } from '@/components/status-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { canManage } from '@/config/roles'
import { useActiveBusiness } from '@/features/business/business-context'
import { errorMessage } from '@/lib/errors'
import { formatQuantity } from '@/lib/format'
import { inventoryError } from './errors'
import { useInventoryMutations, useStockLevelsQuery, useWarehousesQuery } from './inventory-queries'
import { stockStatus, type StockLevel, type Warehouse } from './types'
import { WarehouseDialog } from './warehouse-dialog'

function statsOf(levels: StockLevel[]) {
  let units = 0
  let variants = 0
  let low = 0
  for (const l of levels) {
    units += l.quantity
    if (l.quantity > 0) variants += 1
    if (stockStatus(l.quantity, l.min_stock) === 'low') low += 1
  }
  return { units, variants, low }
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-heading text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

export default function WarehousesPage() {
  const { org, role } = useActiveBusiness()
  const canEdit = canManage(role)
  const warehouses = useWarehousesQuery(org.id)
  const levels = useStockLevelsQuery(org.id)
  const { makeDefault, setWarehouseActive } = useInventoryMutations(org.id)
  const [editing, setEditing] = useState<{ warehouse: Warehouse | null } | null>(null)
  const list = warehouses.data ?? []
  const currentDefaultId = list.find((w) => w.is_default)?.id ?? null
  const byWarehouse = useMemo(() => {
    const map = new Map<string, StockLevel[]>()
    for (const l of levels.data ?? []) map.set(l.warehouse_id, [...(map.get(l.warehouse_id) ?? []), l])
    return map
  }, [levels.data])
  const busy = makeDefault.isPending || setWarehouseActive.isPending

  async function promote(w: Warehouse) {
    try {
      await makeDefault.mutateAsync({ id: w.id, currentDefaultId })
      toast.success(`${w.name} es ahora la bodega principal.`)
    } catch (e) {
      toast.error(inventoryError(e))
    }
  }

  async function toggle(w: Warehouse) {
    try {
      await setWarehouseActive.mutateAsync({ id: w.id, active: !w.is_active })
      toast.success(w.is_active ? 'Bodega desactivada.' : 'Bodega activada.')
    } catch (e) {
      toast.error(inventoryError(e))
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">La principal se usa por defecto en ventas y compras. Una bodega inactiva no recibe movimientos nuevos.</p>
        {canEdit ? (
          <Button onClick={() => setEditing({ warehouse: null })}>
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            Nueva bodega
          </Button>
        ) : null}
      </div>
      {warehouses.error ? <FormAlert message={`No pudimos cargar las bodegas. ${errorMessage(warehouses.error)}`} /> : null}
      {warehouses.isPending ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Cargando bodegas">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : list.length === 0 && !warehouses.error ? (
        <Card className="items-center gap-2 px-6 py-14 text-center">
          <WarehouseIcon className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">Aún no hay bodegas</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {canEdit ? 'Usa «Nueva bodega» para crear la primera.' : 'Cuando el equipo las cree, aparecerán aquí.'}
          </p>
        </Card>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" aria-label="Bodegas">
          {list.map((w) => {
            const s = statsOf(byWarehouse.get(w.id) ?? [])
            return (
              <li key={w.id}>
                <Card className="h-full gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-heading text-base font-semibold break-words">{w.name}</h2>
                      {w.code ? <p className="font-mono text-xs text-muted-foreground">{w.code}</p> : null}
                    </div>
                    <div className="flex shrink-0 flex-wrap justify-end gap-1">
                      {w.is_default ? <Badge className="bg-secondary text-secondary-foreground">Principal</Badge> : null}
                      <StatusBadge active={w.is_active} />
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">{w.address || 'Sin dirección'}</p>
                  <dl className="grid grid-cols-3 gap-2">
                    <Stat label="Unidades" value={formatQuantity(s.units)} />
                    <Stat label="Variantes" value={formatQuantity(s.variants)} />
                    <Stat label="Bajo mínimo" value={formatQuantity(s.low)} />
                  </dl>
                  <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    <Link to={`/inventario?bodega=${w.id}`} className="text-primary hover:underline">
                      Ver existencias
                    </Link>
                    {canEdit ? (
                      <>
                        <button type="button" className="text-primary hover:underline" onClick={() => setEditing({ warehouse: w })}>
                          Editar
                        </button>
                        {!w.is_default && w.is_active ? (
                          <button type="button" disabled={busy} className="text-primary hover:underline disabled:opacity-50" onClick={() => void promote(w)}>
                            Hacer principal
                          </button>
                        ) : null}
                        {w.is_default ? (
                          <span className="text-xs text-muted-foreground">Para desactivarla, haz principal a otra.</span>
                        ) : (
                          <button type="button" disabled={busy} className="text-primary hover:underline disabled:opacity-50" onClick={() => void toggle(w)}>
                            {w.is_active ? 'Desactivar' : 'Activar'}
                          </button>
                        )}
                      </>
                    ) : null}
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}
      {editing ? <WarehouseDialog orgId={org.id} warehouse={editing.warehouse} currentDefaultId={currentDefaultId} onClose={() => setEditing(null)} /> : null}
    </div>
  )
}
