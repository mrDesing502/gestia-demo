import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { listDispatchOrders, run } from '@/demo'
import { guatemalaDayRange } from '@/lib/format'
import { DISPATCH_PAGE_SIZE, dispatchOrderSchema, type DispatchFilters, type DispatchOrder } from './dispatch-schema'

/** Pedidos confirmados (el personal también los ve, aunque no lea las ventas). Más recientes primero, de 50 en 50. */
export function useDispatchOrdersQuery(orgId: string, filters: DispatchFilters) {
  return useInfiniteQuery({
    queryKey: ['dispatch', orgId, filters],
    placeholderData: keepPreviousData,
    initialPageParam: 0,
    queryFn: ({ pageParam }): Promise<DispatchOrder[]> =>
      run(() => {
        const range = filters.date ? guatemalaDayRange(filters.date) : null
        const data = listDispatchOrders({
          orgId,
          status: 'confirmed',
          limit: DISPATCH_PAGE_SIZE,
          offset: pageParam,
          warehouseId: filters.warehouseId ?? null,
          from: range?.from ?? null,
          to: range?.to ?? null,
        })
        return z.array(dispatchOrderSchema).parse(data)
      }),
    getNextPageParam: (last, pages) => (last.length < DISPATCH_PAGE_SIZE ? undefined : pages.length * DISPATCH_PAGE_SIZE),
  })
}
