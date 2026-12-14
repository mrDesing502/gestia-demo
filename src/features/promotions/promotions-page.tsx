import { PlusIcon, SearchIcon, TagIcon } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FilterChip } from '@/components/filter-chip'
import { FormAlert } from '@/components/form-alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { canManage } from '@/config/roles'
import { useActiveBusiness } from '@/features/business/business-context'
import { errorMessage } from '@/lib/errors'
import { DeletePromotionDialog } from './delete-promotion-dialog'
import { PromotionDialog } from './promotion-dialog'
import { usePromotionsListQuery } from './promotion-queries'
import { PromotionListCard } from './promotion-table'
import { LIST_PAGE_SIZE, type PromotionFilter, type PromotionFilters, type PromotionRow } from './types'

const FILTERS: ReadonlyArray<{ value: PromotionFilter; label: string }> = [
  { value: 'activas', label: 'Activas' },
  { value: 'inactivas', label: 'Inactivas' },
  { value: 'todas', label: 'Todas' },
]

function readFilters(p: URLSearchParams): PromotionFilters {
  const f = p.get('filtro')
  const filter: PromotionFilter = f === 'inactivas' || f === 'todas' ? f : 'activas'
  return { q: (p.get('q') ?? '').slice(0, 120), filter }
}

type DialogState = { kind: 'form'; promotion: PromotionRow | null } | { kind: 'delete'; promotion: PromotionRow } | null

/** Promociones en `/promociones`. Filtros en la URL: `q`, `filtro`. Todos leen; dueño/admin crean, editan, activan y borran. */
export default function PromotionsPage() {
  const { org, role } = useActiveBusiness()
  const canEdit = canManage(role)
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => readFilters(params), [params])
  const [text, setText] = useState(filters.q)
  const [limit, setLimit] = useState(LIST_PAGE_SIZE)
  const [dialog, setDialog] = useState<DialogState>(null)
  const promotions = usePromotionsListQuery(org.id, filters, limit)

  const update = useCallback(
    (patch: Partial<PromotionFilters>) => {
      setLimit(LIST_PAGE_SIZE)
      setParams(
        (prev) => {
          const next = { ...readFilters(prev), ...patch }
          const out = new URLSearchParams()
          if (next.q) out.set('q', next.q)
          if (next.filter !== 'activas') out.set('filtro', next.filter)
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

  const rows = promotions.data?.rows ?? []
  const total = promotions.data?.total ?? 0
  const hasFilters = Boolean(filters.q || filters.filter !== 'activas')
  const closeDialog = () => setDialog(null)

  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Promociones</h1>
          <p className="text-sm text-muted-foreground">Descuentos que se pueden aplicar al vender.</p>
        </div>
        {canEdit ? (
          <Button onClick={() => setDialog({ kind: 'form', promotion: null })}>
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            Nueva promoción
          </Button>
        ) : null}
      </header>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:w-80" role="search">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input type="search" aria-label="Buscar promociones" placeholder="Nombre o código" className="pl-8" value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar promociones">
          {FILTERS.map((f) => (
            <FilterChip key={f.value} pressed={filters.filter === f.value} onClick={() => update({ filter: f.value })}>
              {f.label}
            </FilterChip>
          ))}
        </div>
      </div>
      {promotions.error ? <FormAlert message={`No pudimos cargar las promociones. ${errorMessage(promotions.error)}`} /> : null}
      {promotions.isPending ? (
        <div className="flex flex-col gap-2" role="status" aria-label="Cargando promociones">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : promotions.data && rows.length === 0 ? (
        <Card className="items-center gap-2 px-6 py-14 text-center">
          <TagIcon className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">{hasFilters ? 'No hay promociones con esos filtros' : 'Aún no hay promociones'}</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {hasFilters ? 'Prueba con otra búsqueda o quita el filtro.' : canEdit ? 'Usa «Nueva promoción» para crear la primera.' : 'Cuando el dueño o un admin las cree, aparecerán aquí.'}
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
      ) : promotions.data ? (
        <>
          <PromotionListCard
            orgId={org.id}
            rows={rows}
            canEdit={canEdit}
            now={promotions.dataUpdatedAt}
            onEdit={(promotion) => setDialog({ kind: 'form', promotion })}
            onDelete={(promotion) => setDialog({ kind: 'delete', promotion })}
          />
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
      {dialog?.kind === 'form' ? <PromotionDialog key={dialog.promotion?.id ?? 'new'} orgId={org.id} promotion={dialog.promotion} onClose={closeDialog} /> : null}
      <DeletePromotionDialog orgId={org.id} promotion={dialog?.kind === 'delete' ? dialog.promotion : null} onClose={closeDialog} />
    </section>
  )
}
