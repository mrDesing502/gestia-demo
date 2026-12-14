import { formatQuantity } from '@/lib/format'
import { parseQuantity } from './schemas'
import type { SaleLine } from './types'

/** Existencias de la variante en la bodega (0 si aún no tiene nivel); null si no aplica (servicio) o no se ha cargado. */
export function availableFor(line: SaleLine, stock: Map<string, number> | undefined): number | null {
  if (line.variant.isService || !stock) return null
  return stock.get(line.variant.id) ?? 0
}

/** Mensaje de lo que impide vender la línea, o null si está bien. */
export function lineProblem(line: SaleLine, stock: Map<string, number> | undefined, warehouseName: string): string | null {
  const qty = parseQuantity(line.qty)
  if (qty === null || qty <= 0) return `${line.variant.productName}: escribe una cantidad mayor a 0 (hasta 3 decimales).`
  const available = availableFor(line, stock)
  if (available !== null && qty > available) {
    return `${line.variant.productName}: pides ${formatQuantity(qty)} y hay ${formatQuantity(available)} en ${warehouseName}. Ajusta la cantidad o elige otra bodega.`
  }
  return null
}
