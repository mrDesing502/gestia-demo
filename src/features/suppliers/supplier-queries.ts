import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { byText, includesTerm, insertRow, run, selectRows, updateRow } from '@/demo'
import type { SupplierValues } from './schemas'
import type { Supplier, SupplierFilters } from './types'

const root = (orgId: string) => ['suppliers', orgId] as const

export function useSuppliersQuery(orgId: string, filters: SupplierFilters, limit: number) {
  return useQuery({
    queryKey: [...root(orgId), 'list', filters, limit],
    placeholderData: keepPreviousData,
    queryFn: (): Promise<{ rows: Supplier[]; total: number }> =>
      run(() => {
        const rows = selectRows('suppliers')
          .filter((s) => filters.filter === 'todos' || s.is_active === (filters.filter === 'activos'))
          .filter((s) => includesTerm(filters.q, s.name, s.nit, s.phone))
          .toSorted((a, b) => byText(a.name, b.name))
        return { rows: rows.slice(0, limit), total: rows.length }
      }),
  })
}

export function useSupplierQuery(orgId: string, id: string) {
  return useQuery({
    queryKey: [...root(orgId), 'one', id],
    queryFn: (): Promise<Supplier | null> => run(() => selectRows('suppliers').find((s) => s.id === id) ?? null),
  })
}

export function useSupplierMutations(orgId: string) {
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: root(orgId) })

  const saveSupplier = useMutation({
    mutationFn: (v: { id?: string; values: SupplierValues }): Promise<string> =>
      run(() => {
        const row = {
          name: v.values.name,
          nit: v.values.nit,
          contact_name: v.values.contactName || null,
          phone: v.values.phone || null,
          email: v.values.email || null,
          address: v.values.address || null,
          notes: v.values.notes || null,
        }
        if (v.id) {
          updateRow('suppliers', v.id, row)
          return v.id
        }
        return insertRow('suppliers', row).id
      }),
    onSettled: refresh,
  })

  const setActive = useMutation({
    mutationFn: (v: { id: string; active: boolean }) => run(() => void updateRow('suppliers', v.id, { is_active: v.active })),
    onSettled: refresh,
  })

  return { saveSupplier, setActive }
}
