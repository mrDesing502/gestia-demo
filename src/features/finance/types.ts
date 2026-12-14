export const MOVEMENT_TYPES = ['income', 'expense'] as const
export type MovementType = (typeof MOVEMENT_TYPES)[number]
export const MOVEMENT_TYPE_LABELS: Record<MovementType, string> = { income: 'Ingreso', expense: 'Egreso' }

/** `credit` no existe en finanzas: el crédito no mueve dinero hasta que se cobra o se paga. */
export const FINANCE_METHODS = ['cash', 'transfer', 'card'] as const
export type FinanceMethod = (typeof FINANCE_METHODS)[number]
export const FINANCE_METHOD_LABELS: Record<FinanceMethod, string> = { cash: 'Efectivo', transfer: 'Transferencia', card: 'Tarjeta' }

/** Categorías que escriben solo las ventas y las compras. */
export const AUTO_CATEGORY_LABELS: Record<string, string> = {
  ventas: 'Venta',
  anulacion_venta: 'Anulación de venta',
  cobro_credito: 'Cobro de crédito',
  compras_inventario: 'Compra de inventario',
  anulacion_compra: 'Anulación de compra',
  pago_proveedor: 'Pago a proveedor',
}

export function isMovementType(v: string | null): v is MovementType {
  return MOVEMENT_TYPES.some((t) => t === v)
}
export function isFinanceMethod(v: string | null): v is FinanceMethod {
  return FINANCE_METHODS.some((m) => m === v)
}

export const FINANCE_PAGE_SIZE = 25

export type FinanceFilters = {
  type: MovementType | null
  category: string
  method: FinanceMethod | null
  from: string
  to: string
  page: number
}

export type FinanceRow = {
  id: string
  type: MovementType
  category: string
  amount: number
  method: string
  description: string
  referenceType: string
  referenceId: string | null
  movementDate: string
}

export type FinanceTotals = { income: number; expense: number; net: number; count: number }

/** Una fila es editable solo si la creó una persona (no una venta ni una compra). */
export function isManual(row: Pick<FinanceRow, 'referenceType'>): boolean {
  return row.referenceType === 'manual'
}

export function categoryLabel(row: Pick<FinanceRow, 'referenceType' | 'category'>): string {
  return isManual(row) ? row.category : (AUTO_CATEGORY_LABELS[row.category] ?? row.category)
}

/** Enlace al documento de origen de un movimiento automático. */
export function referenceLink(row: Pick<FinanceRow, 'referenceType' | 'referenceId'>): { to: string; label: string } | null {
  if (!row.referenceId) return null
  if (row.referenceType === 'sale') return { to: `/ventas/${row.referenceId}`, label: 'Ver venta' }
  if (row.referenceType === 'purchase_order') return { to: `/compras/${row.referenceId}`, label: 'Ver compra' }
  return null
}
