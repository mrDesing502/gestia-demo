import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteRow, includesTerm, insertRow, newestFirst, run, selectRows, updateRow } from '@/demo'
import { dateInGuatemala, guatemalaDayRange } from '@/lib/format'
import { PromotionGoneError } from './errors'
import type { PromotionValues } from './schemas'
import type { PromotionFilters, PromotionRow } from './types'

const root = (orgId: string) => ['promotions', orgId] as const

/** Falla con PromotionGoneError si la promoción ya no existe (otra pestaña la borró). */
function assertExists(id: string): void {
  if (!selectRows('promotions').some((p) => p.id === id)) throw new PromotionGoneError()
}

export function usePromotionsListQuery(orgId: string, filters: PromotionFilters, limit: number) {
  return useQuery({
    queryKey: [...root(orgId), 'list', filters, limit],
    placeholderData: keepPreviousData,
    queryFn: (): Promise<{ rows: PromotionRow[]; total: number }> =>
      run(() => {
        const rows = selectRows('promotions')
          .filter((p) => filters.filter === 'todas' || p.is_active === (filters.filter === 'activas'))
          .filter((p) => includesTerm(filters.q, p.name, p.code))
          .toSorted((a, b) => newestFirst(a.created_at, b.created_at))
        return { rows: rows.slice(0, limit), total: rows.length }
      }),
  })
}

export function usePromotionMutations(orgId: string) {
  const qc = useQueryClient()
  // Lista de promociones y selector de promoción en ventas (`['sales', orgId, 'promotions']`).
  const refresh = () =>
    Promise.all([qc.invalidateQueries({ queryKey: root(orgId) }), qc.invalidateQueries({ queryKey: ['sales', orgId, 'promotions'] })])

  const save = useMutation({
    mutationFn: (v: { values: PromotionValues; editing: PromotionRow | null }) =>
      run(() => {
        const { values, editing } = v
        const row = {
          name: values.name,
          code: values.code || null,
          description: values.description || null,
          discount_type: values.discountType,
          discount_value: Number(values.discountValue),
          target_segment: values.segment,
          min_purchase_amount: Number(values.minPurchase),
          max_uses: values.maxUses === '' ? null : Number(values.maxUses),
          is_active: values.isActive,
        }
        const startsAt = guatemalaDayRange(values.startsAt).from
        const endsAt = values.endsAt === '' ? null : guatemalaDayRange(values.endsAt).to
        if (!editing) {
          insertRow('promotions', { ...row, starts_at: startsAt, ends_at: endsAt })
          return
        }
        // Las fechas solo se envían si cambió el día: así se conserva la hora exacta con que se guardaron.
        const patch: typeof row & { starts_at?: string; ends_at?: string | null } = { ...row }
        if (values.startsAt !== dateInGuatemala(editing.starts_at)) patch.starts_at = startsAt
        if (values.endsAt !== (editing.ends_at ? dateInGuatemala(editing.ends_at) : '')) patch.ends_at = endsAt
        assertExists(editing.id)
        updateRow('promotions', editing.id, patch)
      }),
    onSettled: refresh,
  })

  const setActive = useMutation({
    mutationFn: (v: { id: string; active: boolean }) =>
      run(() => {
        assertExists(v.id)
        updateRow('promotions', v.id, { is_active: v.active })
      }),
    onSettled: refresh,
  })

  const remove = useMutation({
    mutationFn: (id: string) =>
      run(() => {
        assertExists(id)
        deleteRow('promotions', id)
      }),
    onSettled: refresh,
  })

  return { save, setActive, remove }
}
