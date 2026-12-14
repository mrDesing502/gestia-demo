import type { Category } from '@/features/catalog/types'
import { descendantIds } from '@/features/catalog/category-tree'
import { stockStatus, type MovementType, type StockFilters, type StockLevel, type StockRow, type StockVariant, type Warehouse } from './types'

export type StockSummary = { total: number; withStock: number; low: number; out: number; units: number }

/** Minúsculas y sin tildes, para buscar "tonico" y encontrar "Tónico". */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

/** Une variantes y niveles. Con una bodega usa su nivel; con todas suma cantidades y mínimos. */
export function buildRows(variants: StockVariant[], levels: StockLevel[], warehouseId: string | null): StockRow[] {
  const byVariant = new Map<string, { quantity: number; minStock: number }>()
  for (const l of levels) {
    if (warehouseId && l.warehouse_id !== warehouseId) continue
    const cur = byVariant.get(l.variant_id) ?? { quantity: 0, minStock: 0 }
    cur.quantity += l.quantity
    cur.minStock += l.min_stock
    byVariant.set(l.variant_id, cur)
  }
  return variants.map((v) => {
    const l = byVariant.get(v.id) ?? { quantity: 0, minStock: 0 }
    return { ...v, quantity: l.quantity, minStock: l.minStock, status: stockStatus(l.quantity, l.minStock) }
  })
}

export function summarize(rows: StockRow[]): StockSummary {
  let withStock = 0
  let low = 0
  let out = 0
  let units = 0
  for (const r of rows) {
    units += r.quantity
    if (r.status === 'out') out += 1
    else withStock += 1
    if (r.status === 'low') low += 1
  }
  return { total: rows.length, withStock, low, out, units }
}

export function filterRows(rows: StockRow[], f: StockFilters, categories: Category[]): StockRow[] {
  const term = normalize(f.q.trim())
  const cats = f.categoryId ? descendantIds(categories, f.categoryId) : null
  return rows
    .filter((r) => {
      if (cats && (!r.categoryId || !cats.has(r.categoryId))) return false
      if (f.filter === 'bajo' && r.status !== 'low') return false
      if (f.filter === 'sin' && r.status !== 'out') return false
      if (!term) return true
      return normalize(`${r.productName} ${r.name} ${r.sku ?? ''} ${r.barcode ?? ''}`).includes(term)
    })
    .toSorted((a, b) => a.productName.localeCompare(b.productName, 'es') || a.name.localeCompare(b.name, 'es'))
}

/** Porcentaje de la barra: el mínimo marca la mitad; sin mínimo, hay o no hay. */
export function levelPercent(quantity: number, minStock: number): number {
  if (quantity <= 0) return 0
  if (minStock <= 0) return 100
  return Math.min(100, Math.round((quantity / (minStock * 2)) * 100))
}

export function levelOf(levels: StockLevel[], warehouseId: string | undefined) {
  const l = levels.find((x) => x.warehouse_id === warehouseId)
  return { quantity: l?.quantity ?? 0, min: l?.min_stock ?? 0 }
}

/** Existencias que hay si el movimiento pide más de lo disponible; null si alcanza o es una entrada. */
export function previewShortfall(type: MovementType, quantity: number | null, source: Warehouse | undefined, levels: StockLevel[]): number | null {
  if (type === 'in' || quantity === null || !source) return null
  const before = levelOf(levels, source.id).quantity
  return quantity > before ? before : null
}
