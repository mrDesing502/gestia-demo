import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { byText, includesTerm, newestFirst, run, selectRows } from '@/demo'
import type { SaleRow } from '@/demo/schema'
import { SALES_PAGE_SIZE, type SaleListFilters, type SaleListRow, type SalesKpis } from './list-types'

/** Guatemala no usa horario de verano: siempre UTC-6. */
const GT_OFFSET = '-06:00'

function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

type SearchScope = Pick<SaleListFilters, 'q' | 'from' | 'to'>

/** Ventas que cumplen la búsqueda (número de venta, nombre o NIT del cliente) y el rango de fechas. */
function inScope(scope: SearchScope): SaleRow[] {
  const customers = new Map(selectRows('customers').map((c) => [c.id, c]))
  const fromMs = scope.from ? Date.parse(`${scope.from}T00:00:00${GT_OFFSET}`) : null
  const toMs = scope.to ? Date.parse(`${addDays(scope.to, 1)}T00:00:00${GT_OFFSET}`) : null
  return selectRows('sales').filter((s) => {
    const c = customers.get(s.customer_id)
    if (!includesTerm(scope.q, s.sale_number, c?.name, c?.nit)) return false
    const at = Date.parse(s.created_at)
    if (fromMs !== null && at < fromMs) return false
    if (toMs !== null && at >= toMs) return false
    return true
  })
}

const root = (orgId: string) => ['sales-list', orgId] as const

export type SalesPage = { rows: SaleListRow[]; total: number }

export function useSalesListQuery(orgId: string, filters: SaleListFilters) {
  return useQuery({
    queryKey: [...root(orgId), 'rows', filters],
    placeholderData: keepPreviousData,
    queryFn: (): Promise<SalesPage> =>
      run(() => {
        const customers = new Map(selectRows('customers').map((c) => [c.id, c]))
        const warehouses = new Map(selectRows('warehouses').map((w) => [w.id, w]))
        const matching = inScope(filters)
          .filter((s) => !filters.status || s.status === filters.status)
          .filter((s) => !filters.payment || s.payment_status === filters.payment)
          .toSorted((a, b) => newestFirst(a.created_at, b.created_at) || byText(a.id, b.id))
        const from = (filters.page - 1) * SALES_PAGE_SIZE
        const rows = matching.slice(from, from + SALES_PAGE_SIZE).map((r): SaleListRow => {
          const customer = customers.get(r.customer_id)
          return {
            id: r.id,
            saleNumber: r.sale_number,
            createdAt: r.created_at,
            confirmedAt: r.confirmed_at,
            status: r.status,
            paymentStatus: r.payment_status,
            total: Number(r.total),
            paidAmount: Number(r.paid_amount),
            customerName: customer?.name ?? r.billing_name,
            customerType: customer?.customer_type ?? null,
            nit: customer?.nit ?? r.billing_nit,
            warehouseName: warehouses.get(r.warehouse_id)?.name ?? '—',
          }
        })
        return { rows, total: matching.length }
      }),
  })
}

/** Indicadores del periodo: respetan búsqueda y fechas, no los chips de estado y pago. */
export function useSalesKpisQuery(orgId: string, scope: SearchScope) {
  return useQuery({
    queryKey: [...root(orgId), 'kpis', scope.q, scope.from, scope.to],
    placeholderData: keepPreviousData,
    queryFn: (): Promise<SalesKpis> =>
      run(() => {
        const kpis: SalesKpis = { soldTotal: 0, soldCount: 0, receivable: 0, receivableCount: 0, draftCount: 0, cancelledCount: 0 }
        for (const s of inScope(scope)) {
          if (s.status === 'draft') kpis.draftCount += 1
          else if (s.status === 'cancelled') kpis.cancelledCount += 1
          else if (s.status === 'confirmed') {
            kpis.soldCount += 1
            kpis.soldTotal += Number(s.total)
            if (s.payment_status !== 'paid') {
              const balance = Number(s.total) - Number(s.paid_amount)
              if (balance > 0) {
                kpis.receivable += balance
                kpis.receivableCount += 1
              }
            }
          }
        }
        return kpis
      }),
  })
}
