import { PlusIcon, SearchIcon, FactoryIcon } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Outlet, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { FilterChip } from '@/components/filter-chip'
import { FormAlert } from '@/components/form-alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { canManage } from '@/config/roles'
import { useActiveBusiness } from '@/features/business/business-context'
import { errorMessage } from '@/lib/errors'
import { SupplierDialog } from './supplier-dialog'
import { SupplierList } from './supplier-list'
import { useSuppliersQuery } from './supplier-queries'
import { LIST_PAGE_SIZE, type SupplierFilter, type SupplierFilters } from './types'

const FILTERS: ReadonlyArray<{ value: SupplierFilter; label: string }> = [
  { value: 'activos', label: 'Activos' },
  { value: 'inactivos', label: 'Inactivos' },
  { value: 'todos', label: 'Todos' },
]

function readFilters(p: URLSearchParams): SupplierFilters {
  const f = p.get('filtro')
  const filter: SupplierFilter = f === 'inactivos' || f === 'todos' ? f : 'activos'
  return { q: p.get('q') ?? '', filter }
}

/** Maestro-detalle: lista a la izquierda y ficha a la derecha; en celular, una vista a la vez. */
export default function SuppliersLayout() {
  const { org, role } = useActiveBusiness()
  const canEdit = canManage(role)
  const { id } = useParams()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => readFilters(params), [params])
  const [text, setText] = useState(filters.q)
  const [limit, setLimit] = useState(LIST_PAGE_SIZE)
  const [creating, setCreating] = useState(false)
  const suppliers = useSuppliersQuery(org.id, filters, limit)

  const update = useCallback(
    (patch: Partial<SupplierFilters>) => {
      setLimit(LIST_PAGE_SIZE)
      setParams(
        (prev) => {
          const next = { ...readFilters(prev), ...patch }
          const out = new URLSearchParams()
          if (next.q) out.set('q', next.q)
          if (next.filter !== 'activos') out.set('filtro', next.filter)
          return out
        },
        { replace: true },
      )
    },
    [setParams],
  )

  useEffect(() => {
    if (text === filters.q) return
    const t = setTimeout(() => update({ q: text }), 300)
    return () => clearTimeout(t)
  }, [text, filters.q, update])

  const search = params.toString() ? `?${params.toString()}` : ''
  const rows = suppliers.data?.rows ?? []
  const total = suppliers.data?.total ?? 0
  const hasFilters = Boolean(filters.q || filters.filter !== 'activos')

  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Proveedores</h1>
          <p className="text-sm text-muted-foreground">Contacto y datos de quienes te surten.</p>
        </div>
        {canEdit ? (
          <Button onClick={() => setCreating(true)}>
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            Nuevo proveedor
          </Button>
        ) : null}
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-[22.5rem_minmax(0,1fr)]">
        <div className={id ? 'hidden flex-col gap-3 lg:flex' : 'flex flex-col gap-3'}>
          <div className="relative" role="search">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              aria-label="Buscar proveedores"
              placeholder="Nombre, NIT o teléfono"
              className="pl-8"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar proveedores">
            {FILTERS.map((f) => (
              <FilterChip key={f.value} pressed={filters.filter === f.value} onClick={() => update({ filter: f.value })}>
                {f.label}
              </FilterChip>
            ))}
          </div>
          {suppliers.error ? <FormAlert message={`No pudimos cargar los proveedores. ${errorMessage(suppliers.error)}`} /> : null}
          {suppliers.isPending ? (
            <div className="flex flex-col gap-2" role="status" aria-label="Cargando proveedores">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : suppliers.data && rows.length === 0 ? (
            <Card className="items-center gap-2 px-6 py-10 text-center">
              <FactoryIcon className="size-8 text-muted-foreground" aria-hidden="true" />
              <p className="font-medium">{hasFilters ? 'No hay proveedores con esos filtros' : 'Aún no hay proveedores'}</p>
              <p className="text-sm text-muted-foreground">
                {hasFilters ? 'Prueba con otra búsqueda o quita el filtro.' : canEdit ? 'Usa «Nuevo proveedor» para crear el primero.' : 'Cuando el dueño o un admin los cree, aparecerán aquí.'}
              </p>
              {hasFilters ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setText('')
                    setParams(new URLSearchParams(), { replace: true })
                  }}
                >
                  Quitar filtros
                </Button>
              ) : null}
            </Card>
          ) : suppliers.data ? (
            <>
              <SupplierList rows={rows} activeId={id} search={search} />
              <div className="flex items-center justify-between gap-2 text-sm">
                <p className="text-muted-foreground" aria-live="polite">
                  {rows.length} de {total}
                </p>
                {rows.length < total ? (
                  <Button variant="outline" size="sm" onClick={() => setLimit((l) => l + LIST_PAGE_SIZE)}>
                    Mostrar más
                  </Button>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
        <div className={id ? 'min-w-0' : 'hidden min-w-0 lg:block'}>
          <Outlet context={{ search }} />
        </div>
      </div>
      {creating ? (
        <SupplierDialog
          orgId={org.id}
          supplier={null}
          onClose={() => setCreating(false)}
          onSaved={(newId) => void navigate(`/proveedores/${newId}${search}`)}
        />
      ) : null}
    </section>
  )
}
