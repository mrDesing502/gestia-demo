import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { dateInGuatemala, guatemalaNoon, todayInGuatemala } from '@/lib/format'
import { byText, deleteRow, insertRow, newestFirst, run, selectRows, updateRow } from '@/demo'
import type { RowOf } from '@/demo/schema'
import { MovementGoneError } from './errors'
import type { MovementValues } from './schemas'
import { FINANCE_PAGE_SIZE, isMovementType, type FinanceFilters, type FinanceRow, type FinanceTotals } from './types'

/** Guatemala no usa horario de verano: siempre UTC-6. */
const GT_OFFSET = '-06:00'

function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

type Scope = Pick<FinanceFilters, 'category' | 'method' | 'from' | 'to'>

type Movement = RowOf<'financial_movements'>

function inScope(scope: Scope): Movement[] {
  const fromMs = scope.from ? Date.parse(`${scope.from}T00:00:00${GT_OFFSET}`) : null
  const toMs = scope.to ? Date.parse(`${addDays(scope.to, 1)}T00:00:00${GT_OFFSET}`) : null
  return selectRows('financial_movements').filter((m) => {
    if (scope.category && m.category !== scope.category) return false
    if (scope.method && m.payment_method !== scope.method) return false
    const at = Date.parse(m.movement_date)
    if (fromMs !== null && at < fromMs) return false
    if (toMs !== null && at >= toMs) return false
    return true
  })
}

function toRow(r: Movement): FinanceRow[] {
  return isMovementType(r.movement_type)
    ? [
        {
          id: r.id,
          type: r.movement_type,
          category: r.category,
          amount: Number(r.amount),
          method: r.payment_method,
          description: r.description,
          referenceType: r.reference_type,
          referenceId: r.reference_id,
          movementDate: r.movement_date,
        },
      ]
    : []
}

const newestFirstById = (a: Movement, b: Movement) => newestFirst(a.movement_date, b.movement_date) || byText(a.id, b.id)

/** Raíz de las consultas de finanzas; compras y ventas la invalidan con este prefijo. */
const root = (orgId: string) => ['finance', orgId] as const

export type FinancePage = { rows: FinanceRow[]; total: number }

export function useFinanceListQuery(orgId: string, filters: FinanceFilters) {
  return useQuery({
    queryKey: [...root(orgId), 'rows', filters],
    placeholderData: keepPreviousData,
    queryFn: (): Promise<FinancePage> =>
      run(() => {
        const matching = inScope(filters)
          .filter((m) => !filters.type || m.movement_type === filters.type)
          .toSorted(newestFirstById)
        const from = (filters.page - 1) * FINANCE_PAGE_SIZE
        return { rows: matching.slice(from, from + FINANCE_PAGE_SIZE).flatMap(toRow), total: matching.length }
      }),
  })
}

/** Totales del periodo: respetan categoría, método y fechas, no el chip de tipo (así se ven ingresos y egresos a la vez). */
export function useFinanceTotalsQuery(orgId: string, scope: Scope) {
  return useQuery({
    queryKey: [...root(orgId), 'totals', scope.category, scope.method, scope.from, scope.to],
    placeholderData: keepPreviousData,
    queryFn: (): Promise<FinanceTotals> =>
      run(() => {
        let incomeCents = 0
        let expenseCents = 0
        let count = 0
        for (const r of inScope(scope)) {
          const cents = Math.round(Number(r.amount) * 100)
          count += 1
          if (r.movement_type === 'income') incomeCents += cents
          else if (r.movement_type === 'expense') expenseCents += cents
        }
        return { income: incomeCents / 100, expense: expenseCents / 100, net: (incomeCents - expenseCents) / 100, count }
      }),
  })
}

/** Todos los movimientos que cumplen los filtros (sin paginar), del más antiguo al más reciente, para exportar. */
export function fetchAllMovements(orgId: string, filters: Omit<FinanceFilters, 'page'>): Promise<FinanceRow[]> {
  void orgId
  return run(() =>
    inScope(filters)
      .filter((m) => !filters.type || m.movement_type === filters.type)
      .toSorted((a, b) => -newestFirstById(a, b))
      .flatMap(toRow),
  )
}

/** Categorías manuales usadas antes (las más recientes primero), para sugerir y filtrar. */
export function useManualCategoriesQuery(orgId: string) {
  return useQuery({
    queryKey: [...root(orgId), 'categories'],
    queryFn: (): Promise<string[]> =>
      run(() => [
        ...new Set(
          selectRows('financial_movements')
            .filter((m) => m.reference_type === 'manual')
            .toSorted(newestFirstById)
            .map((m) => m.category),
        ),
      ]),
  })
}

export function useFinanceMutations(orgId: string) {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: root(orgId) })

  /** Hoy conserva la hora actual (la fija el sistema); otro día queda al mediodía de Guatemala. Al editar sin cambiar el día, no se toca. */
  function dateField(date: string, current: string | null): { movement_date?: string } {
    if (current !== null && date === current) return {}
    if (current === null && date === todayInGuatemala()) return {}
    return { movement_date: guatemalaNoon(date) }
  }

  /** Falla con MovementGoneError si el movimiento manual ya no existe. */
  function assertManual(id: string): void {
    if (!selectRows('financial_movements').some((m) => m.id === id && m.reference_type === 'manual')) throw new MovementGoneError()
  }

  const save = useMutation({
    mutationFn: ({ values, editing }: { values: MovementValues; editing: { id: string; movementDate: string } | null }) =>
      run(() => {
        const fields = {
          movement_type: values.type,
          category: values.category,
          amount: Number(values.amount),
          payment_method: values.method,
          description: values.description,
        }
        if (!editing) {
          insertRow('financial_movements', { ...fields, reference_type: 'manual', ...dateField(values.date, null) })
          return
        }
        assertManual(editing.id)
        updateRow('financial_movements', editing.id, { ...fields, ...dateField(values.date, dateInGuatemala(editing.movementDate)) })
      }),
    onSettled: refresh,
  })

  const remove = useMutation({
    mutationFn: (id: string) =>
      run(() => {
        assertManual(id)
        deleteRow('financial_movements', id)
      }),
    onSettled: refresh,
  })

  return { save, remove }
}
