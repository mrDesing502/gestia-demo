import type { RowOf } from '@/demo/schema'

export type Warehouse = RowOf<'warehouses'>
export type StockLevel = RowOf<'stock_levels'>
export type StockMovement = RowOf<'stock_movements'>

export type MovementType = 'in' | 'out' | 'transfer'

export function isMovementType(value: string): value is MovementType {
  return value === 'in' || value === 'out' || value === 'transfer'
}

export const MOVEMENT_LABELS: Record<MovementType, string> = { in: 'Entrada', out: 'Salida', transfer: 'Traslado' }

/** Variante de producto (no servicio) lista para mostrar en existencias. */
export type StockVariant = {
  id: string
  name: string
  sku: string | null
  barcode: string | null
  imageUrl: string | null
  productId: string
  productName: string
  categoryId: string | null
}

export type StockStatus = 'ok' | 'low' | 'out'

export type StockRow = StockVariant & {
  quantity: number
  minStock: number
  status: StockStatus
}

export type StockFilter = 'todos' | 'bajo' | 'sin'

export type StockFilters = {
  q: string
  categoryId: string | null
  filter: StockFilter
  /** Id de bodega, o null para todas */
  warehouseId: string | null
  page: number
}

export type MovementFilters = {
  q: string
  type: MovementType | null
  warehouseId: string | null
  variantId: string | null
  from: string
  to: string
  page: number
}

export const PAGE_SIZE = 25

/** Mismo criterio que el backend: alerta cuando hay mínimo y la existencia queda en él o por debajo. */
export function stockStatus(quantity: number, minStock: number): StockStatus {
  if (quantity <= 0) return 'out'
  if (minStock > 0 && quantity <= minStock) return 'low'
  return 'ok'
}
