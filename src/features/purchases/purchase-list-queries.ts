import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { byText, includesTerm, newestFirst, run, selectRows } from '@/demo'
import { PURCHASES_PAGE_SIZE, type PurchaseListFilters, type PurchaseListRow } from './list-types'

/** Guatemala no usa horario de verano: siempre UTC-6. */
const GT_OFFSET = '-06:00'

function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

export type PurchasesPage = { rows: PurchaseListRow[]; total: number }

export function usePurchasesListQuery(orgId: string, filters: PurchaseListFilters) {
  return useQuery({
    queryKey: ['purchases-list', orgId, 'rows', filters],
    placeholderData: keepPreviousData,
    queryFn: (): Promise<PurchasesPage> =>
      run(() => {
        const suppliers = new Map(selectRows('suppliers').map((s) => [s.id, s]))
        const warehouses = new Map(selectRows('warehouses').map((w) => [w.id, w]))
        const fromMs = filters.from ? Date.parse(`${filters.from}T00:00:00${GT_OFFSET}`) : null
        const toMs = filters.to ? Date.parse(`${addDays(filters.to, 1)}T00:00:00${GT_OFFSET}`) : null
        const matching = selectRows('purchase_orders')
          .filter((o) => {
            const s = suppliers.get(o.supplier_id)
            if (!includesTerm(filters.q, o.po_number, s?.name, s?.nit)) return false
            const at = Date.parse(o.created_at)
            if (fromMs !== null && at < fromMs) return false
            if (toMs !== null && at >= toMs) return false
            if (filters.status && o.status !== filters.status) return false
            if (filters.payment && o.payment_status !== filters.payment) return false
            return true
          })
          .toSorted((a, b) => newestFirst(a.created_at, b.created_at) || byText(a.id, b.id))
        const from = (filters.page - 1) * PURCHASES_PAGE_SIZE
        const rows = matching.slice(from, from + PURCHASES_PAGE_SIZE).map(
          (r): PurchaseListRow => ({
            id: r.id,
            poNumber: r.po_number,
            createdAt: r.created_at,
            receivedAt: r.received_at,
            status: r.status,
            paymentStatus: r.payment_status,
            total: Number(r.total),
            paidAmount: Number(r.paid_amount),
            supplierName: suppliers.get(r.supplier_id)?.name ?? '—',
            supplierNit: suppliers.get(r.supplier_id)?.nit ?? '',
            warehouseName: warehouses.get(r.warehouse_id)?.name ?? '—',
          }),
        )
        return { rows, total: matching.length }
      }),
  })
}
