import { parseCost, parseQuantity } from './schemas'
import type { PurchaseLine } from './types'

/** Importe de la línea (cantidad × costo, redondeado a centavos); null si falta o es inválido algún dato. */
export function lineAmount(line: PurchaseLine): number | null {
  const qty = parseQuantity(line.qty)
  const cost = parseCost(line.cost)
  return qty === null || cost === null ? null : Math.round(qty * cost * 100) / 100
}

export function purchaseTotal(lines: PurchaseLine[]): number {
  return Math.round(lines.reduce((sum, l) => sum + (lineAmount(l) ?? 0), 0) * 100) / 100
}

export type LineIssue = { qty: boolean; cost: boolean }

export function lineIssue(line: PurchaseLine): LineIssue {
  const qty = parseQuantity(line.qty)
  return { qty: qty === null || qty <= 0, cost: parseCost(line.cost) === null }
}

/** Mensaje de lo que impide guardar la línea, o null si está bien. */
export function lineProblem(line: PurchaseLine): string | null {
  const issue = lineIssue(line)
  const name = line.variant.productName
  if (issue.qty) return `${name}: escribe una cantidad mayor a 0 (hasta 3 decimales).`
  if (issue.cost) return `${name}: escribe el costo unitario (0 o más, hasta 2 decimales).`
  return null
}
