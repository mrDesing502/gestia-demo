import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getFinancialDashboard, getOperationalDashboard, run, selectRows } from '@/demo'
import { dateInGuatemala, eachDay, guatemalaRangeBounds } from '@/lib/format'
import { financialSchema, operationalSchema, type FinancialDashboard, type OperationalDashboard, type SalesDay } from './schemas'

/** Raíz de las consultas del dashboard; ventas, compras y finanzas pueden invalidarla con este prefijo. */
const root = (orgId: string) => ['dashboard', orgId] as const

export function useOperationalQuery(orgId: string, days: number) {
  return useQuery({
    queryKey: [...root(orgId), 'operational', days],
    placeholderData: keepPreviousData,
    queryFn: (): Promise<OperationalDashboard> => run(() => operationalSchema.parse(getOperationalDashboard({ orgId, days }))),
  })
}

export function useFinancialQuery(orgId: string, start: string, end: string) {
  return useQuery({
    queryKey: [...root(orgId), 'financial', start, end],
    placeholderData: keepPreviousData,
    queryFn: (): Promise<FinancialDashboard> =>
      run(() => {
        const { from, to } = guatemalaRangeBounds(start, end)
        return financialSchema.parse(getFinancialDashboard({ orgId, startDate: from, endDate: to }))
      }),
  })
}

/** Ventas confirmadas del periodo agrupadas por día de Guatemala (las anuladas ya no tienen estado «confirmed»). Todos los días del rango, con 0 si no hubo ventas. */
export function useSalesByDayQuery(orgId: string, start: string, end: string) {
  return useQuery({
    queryKey: [...root(orgId), 'sales-by-day', start, end],
    placeholderData: keepPreviousData,
    queryFn: (): Promise<SalesDay[]> =>
      run(() => {
        const { from, to } = guatemalaRangeBounds(start, end)
        const fromMs = Date.parse(from)
        const toMs = Date.parse(to)
        const byDay = new Map<string, SalesDay>(eachDay(start, end).map((date) => [date, { date, total: 0, count: 0 }]))
        for (const row of selectRows('sales')) {
          if (row.status !== 'confirmed' || !row.confirmed_at) continue
          const at = Date.parse(row.confirmed_at)
          if (at < fromMs || at > toMs) continue
          const day = byDay.get(dateInGuatemala(row.confirmed_at))
          if (!day) continue
          day.total += Number(row.total)
          day.count += 1
        }
        return [...byDay.values()]
      }),
  })
}
