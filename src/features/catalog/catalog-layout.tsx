import { PlusIcon } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { canManage } from '@/config/roles'
import { useActiveBusiness } from '@/features/business/business-context'
import { cn } from '@/lib/utils'
import { useTotalsQuery } from './catalog-queries'

const TABS = [
  { to: '/catalogo', label: 'Productos', end: true },
  { to: '/catalogo/categorias', label: 'Categorías', end: false },
  { to: '/catalogo/marcas', label: 'Marcas', end: false },
] as const

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`
}

export default function CatalogLayout() {
  const { org, role } = useActiveBusiness()
  const totals = useTotalsQuery(org.id)
  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Catálogo</h1>
          <p className="text-sm text-muted-foreground">
            {totals.data ? `${plural(totals.data.products, 'producto', 'productos')} · ${plural(totals.data.variants, 'variante', 'variantes')}` : 'Productos, variantes, categorías y marcas'}
          </p>
        </div>
        {canManage(role) ? (
          <Button asChild>
            <Link to="/catalogo/nuevo">
              <PlusIcon data-icon="inline-start" aria-hidden="true" />
              Nuevo producto
            </Link>
          </Button>
        ) : null}
      </header>
      <nav aria-label="Secciones del catálogo" className="flex gap-5 overflow-x-auto border-b">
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
    </section>
  )
}
