import { formatGTQ } from '@/lib/format'

export const MONEY_PATTERN = /^\d{1,10}(\.\d{1,2})?$/

export function toAmount(text: string): number {
  const trimmed = text.trim()
  return trimmed === '' ? 0 : Number(trimmed)
}

export function amountToText(n: number): string {
  return n === 0 ? '' : String(n)
}

/** Rango "Q 45.00 – Q 85.00" (o un solo valor si coinciden). */
export function formatRange(values: number[]): string {
  if (values.length === 0) return '—'
  const min = Math.min(...values)
  const max = Math.max(...values)
  return min === max ? formatGTQ(min) : `${formatGTQ(min)} – ${formatGTQ(max)}`
}

/** Margen sobre el precio de venta: ganancia en quetzales y porcentaje, o null si no hay precio. */
export function margin(cost: number, price: number): { amount: number; percent: number } | null {
  if (!(price > 0)) return null
  return { amount: price - cost, percent: Math.round(((price - cost) / price) * 100) }
}
