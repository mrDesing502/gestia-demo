import { PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { canManage } from '@/config/roles'
import { useActiveBusiness } from '@/features/business/business-context'
import { cn } from '@/lib/utils'
import { MovementSheet } from './movement-sheet'

const TABS = [
  { to: '/inventario', label: 'Existencias', end: true },
  { to: '/inventario/movimientos', label: 'Movimientos', end: false },
  { to: '/inventario/bodegas', label: 'Bodegas', end: false },
] as const

export default function InventoryLayout() {
  const { org, role } = useActiveBusiness()
  const [params] = useSearchParams()
  const [open, setOpen] = useState(false)
  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Inventario</h1>
          <p className="text-sm text-muted-foreground">Existencias por bodega. Se actualizan con ventas, compras y movimientos.</p>
        </div>
        {canManage(role) ? (
          <Button onClick={() => setOpen(true)}>
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            Registrar movimiento
          </Button>
        ) : null}
      </header>
      <nav aria-label="Secciones del inventario" className="flex gap-5 overflow-x-auto border-b">
        {TABS.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) =>
              cn(
                'border-b-2 px-0.5 py-2 text-sm whitespace-nowrap transition-colors',
                isActive ? 'border-primary font-medium text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
              )
            }
          >
            {t.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
      {open ? <MovementSheet orgId={org.id} preferredWarehouseId={params.get('bodega')} onClose={() => setOpen(false)} /> : null}
    </section>
  )
}
