import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { byText, includesTerm, insertRow, newestFirst, round2, run, selectRows, updateRow } from '@/demo'
import type { CustomerValues, NoteValues } from './schemas'
import type { Customer, CustomerFilters, JourneyEvent } from './types'

const root = (orgId: string) => ['customers', orgId] as const

export function useCustomersQuery(orgId: string, filters: CustomerFilters, limit: number) {
  return useQuery({
    queryKey: [...root(orgId), 'list', filters, limit],
    placeholderData: keepPreviousData,
    queryFn: (): Promise<{ rows: Customer[]; total: number }> =>
      run(() => {
        const rows = selectRows('customers')
          .filter((c) => c.is_active === (filters.filter !== 'inactivos'))
          .filter((c) => filters.filter !== 'minorista' || c.customer_type === 'retail')
          .filter((c) => filters.filter !== 'mayorista' || c.customer_type === 'wholesale')
          .filter((c) => includesTerm(filters.q, c.name, c.nit, c.phone))
          .toSorted((a, b) => byText(a.name, b.name))
        return { rows: rows.slice(0, limit), total: rows.length }
      }),
  })
}

export function useCustomerQuery(orgId: string, id: string) {
  return useQuery({
    queryKey: [...root(orgId), 'one', id],
    queryFn: (): Promise<Customer | null> => run(() => selectRows('customers').find((c) => c.id === id) ?? null),
  })
}

export type CustomerTotals = { count: number; total: number; balance: number }

/** Ventas confirmadas del cliente. Solo dueño y admin pueden leer las ventas. */
export function useCustomerTotalsQuery(orgId: string, customerId: string, enabled: boolean) {
  return useQuery({
    queryKey: [...root(orgId), 'totals', customerId],
    enabled,
    queryFn: (): Promise<CustomerTotals> =>
      run(() => {
        const sales = selectRows('sales').filter((s) => s.customer_id === customerId && s.status === 'confirmed')
        let total = 0
        let paid = 0
        for (const s of sales) {
          total += Number(s.total)
          paid += Number(s.paid_amount)
        }
        return { count: sales.length, total: round2(total), balance: round2(total - paid) }
      }),
  })
}

export function useJourneyQuery(orgId: string, customerId: string, category: 'note' | 'sale' | null, limit: number) {
  return useQuery({
    queryKey: [...root(orgId), 'journey', customerId, category, limit],
    placeholderData: keepPreviousData,
    queryFn: (): Promise<{ rows: JourneyEvent[]; total: number }> =>
      run(() => {
        const notes: JourneyEvent[] = selectRows('customer_notes')
          .filter((n) => n.customer_id === customerId)
          .map((n) => ({
            amount: null,
            created_at: n.created_at,
            created_by: n.created_by,
            customer_id: n.customer_id,
            event_category: 'note',
            event_id: n.id,
            event_subtype: n.interaction_type,
            organization_id: n.organization_id,
            status: null,
            summary: n.note,
          }))
        const sales: JourneyEvent[] = selectRows('sales')
          .filter((s) => s.customer_id === customerId && s.status !== 'draft')
          .map((s) => ({
            amount: s.total,
            created_at: s.confirmed_at ?? s.created_at,
            created_by: s.created_by,
            customer_id: s.customer_id,
            event_category: 'sale',
            event_id: s.id,
            event_subtype: s.payment_method,
            organization_id: s.organization_id,
            status: s.status,
            summary: `Venta ${s.sale_number} (${s.status})`,
          }))
        const all = [...notes, ...sales]
          .filter((e) => category === null || e.event_category === category)
          .toSorted((a, b) => newestFirst(a.created_at ?? '', b.created_at ?? ''))
        return { rows: all.slice(0, limit), total: all.length }
      }),
  })
}

export function useCustomerMutations(orgId: string) {
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: root(orgId) })

  const saveCustomer = useMutation({
    mutationFn: (v: { id?: string; values: CustomerValues }): Promise<string> =>
      run(() => {
        const row = {
          name: v.values.name,
          nit: v.values.nit,
          customer_type: v.values.customerType,
          phone: v.values.phone || null,
          email: v.values.email || null,
          address: v.values.address || null,
          department: v.values.department || null,
        }
        if (v.id) {
          updateRow('customers', v.id, row)
          return v.id
        }
        return insertRow('customers', row).id
      }),
    onSettled: refresh,
  })

  const setActive = useMutation({
    mutationFn: (v: { id: string; active: boolean }) => run(() => void updateRow('customers', v.id, { is_active: v.active })),
    onSettled: refresh,
  })

  const addNote = useMutation({
    mutationFn: (v: { customerId: string; values: NoteValues }) =>
      run(() => void insertRow('customer_notes', { customer_id: v.customerId, note: v.values.note, interaction_type: v.values.type })),
    onSettled: refresh,
  })

  return { saveCustomer, setActive, addNote }
}
