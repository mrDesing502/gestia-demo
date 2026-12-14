import { PlusIcon, SearchIcon, UsersIcon } from 'lucide-react'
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
import { CustomerDialog } from './customer-dialog'
import { CustomerList } from './customer-list'
import { useCustomersQuery } from './customer-queries'
import { LIST_PAGE_SIZE, type CustomerFilter, type CustomerFilters } from './types'

const FILTERS: ReadonlyArray<{ value: CustomerFilter; label: string }> = [
  { value: 'todos', label: 'Todos' },
  { value: 'minorista', label: 'Minorista' },
  { value: 'mayorista', label: 'Mayorista' },
  { value: 'inactivos', label: 'Inactivos' },
]

function readFilters(p: URLSearchParams): CustomerFilters {
  const f = p.get('filtro')
  const filter: CustomerFilter = f === 'minorista' || f === 'mayorista' || f === 'inactivos' ? f : 'todos'
  return { q: p.get('q') ?? '', filter }
}

/** Maestro-detalle: lista a la izquierda y ficha a la derecha; en celular, una vista a la vez. */
export default function CustomersLayout() {
  const { org, role } = useActiveBusiness()
  const canEdit = canManage(role)
  const { id } = useParams()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => readFilters(params), [params])
  const [text, setText] = useState(filters.q)
  const [limit, setLimit] = useState(LIST_PAGE_SIZE)
  const [creating, setCreating] = useState(false)
  const customers = useCustomersQuery(org.id, filters, limit)

  const update = useCallback(
    (patch: Partial<CustomerFilters>) => {
      setLimit(LIST_PAGE_SIZE)
      setParams(
        (prev) => {
          const next = { ...readFilters(prev), ...patch }
          const out = new URLSearchParams()
          if (next.q) out.set('q', next.q)
          if (next.filter !== 'todos') out.set('filtro', next.filter)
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
  const rows = customers.data?.rows ?? []
  const total = customers.data?.total ?? 0
  const hasFilters = Boolean(filters.q || filters.filter !== 'todos')

  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Clientes</h1>
          <p className="text-sm text-muted-foreground">Datos, notas e historial de cada cliente.</p>
        </div>
        {canEdit ? (
          <Button onClick={() => setCreating(true)}>
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            Nuevo cliente
          </Button>
        ) : null}
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-[22.5rem_minmax(0,1fr)]">
        <div className={id ? 'hidden flex-col gap-3 lg:flex' : 'flex flex-col gap-3'}>
          <div className="relative" role="search">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              aria-label="Buscar clientes"
              placeholder="Nombre, NIT o teléfono"
              className="pl-8"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar clientes">
            {FILTERS.map((f) => (
              <FilterChip key={f.value} pressed={filters.filter === f.value} onClick={() => update({ filter: f.value })}>
                {f.label}
              </FilterChip>
            ))}
          </div>
          {customers.error ? <FormAlert message={`No pudimos cargar los clientes. ${errorMessage(customers.error)}`} /> : null}
          {customers.isPending ? (
            <div className="flex flex-col gap-2" role="status" aria-label="Cargando clientes">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : customers.data && rows.length === 0 ? (
            <Card className="items-center gap-2 px-6 py-10 text-center">
              <UsersIcon className="size-8 text-muted-foreground" aria-hidden="true" />
              <p className="font-medium">{hasFilters ? 'No hay clientes con esos filtros' : 'Aún no hay clientes'}</p>
              <p className="text-sm text-muted-foreground">
                {hasFilters ? 'Prueba con otra búsqueda o quita el filtro.' : canEdit ? 'Usa «Nuevo cliente» para crear el primero.' : 'Cuando el equipo los cree, aparecerán aquí.'}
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
          ) : customers.data ? (
            <>
              <CustomerList rows={rows} activeId={id} search={search} />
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
        <CustomerDialog
          orgId={org.id}
          customer={null}
          onClose={() => setCreating(false)}
          onSaved={(newId) => void navigate(`/clientes/${newId}${search}`)}
        />
      ) : null}
    </section>
  )
}
