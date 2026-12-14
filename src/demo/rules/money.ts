import { hasMaxDecimals } from '../util'
import { fail } from './errors'

/** Importe de dinero: no NaN, no negativo, menor a 10^10 y como máximo 2 decimales. */
export function checkMoney(value: number, label: string): void {
  if (Number.isNaN(value)) fail(`${label} no es un número válido`)
  if (value < 0) fail(`${label} no puede ser negativo`)
  if (value >= 10_000_000_000) fail(`${label} excede el máximo permitido`)
  if (!hasMaxDecimals(value, 2)) fail(`${label} admite como máximo 2 decimales`)
}

/** Número que viene de la entrada: acepta número o texto numérico; null si falta. */
export function toNumeric(value: unknown, label: string): number | null {
  if (value === null || value === undefined) return null
  if (typeof value === 'number') return value
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value)
  return fail(`${label} no es un número válido`)
}

/** Cantidad de una línea o un movimiento (hasta 3 decimales, positiva, menor a 10^11). */
export function checkQuantity(q: number, nonPositive: string): void {
  if (Number.isNaN(q)) fail('La cantidad no es un número válido')
  if (q <= 0) fail(nonPositive)
  if (q >= 100_000_000_000) fail('La cantidad excede el máximo permitido')
  if (!hasMaxDecimals(q, 3)) fail('La cantidad admite como máximo 3 decimales')
}

/**
 * Monto pagado coherente con el estado de pago y el total. `document` ('venta' o 'compra') solo cambia los mensajes.
 */
export function resolvePaidAmount(
  paymentStatus: string | null,
  paidAmount: number | null,
  total: number,
  document: 'venta' | 'compra' = 'venta',
): number {
  if (paymentStatus === null || !['paid', 'pending', 'partial'].includes(paymentStatus)) fail('Estado de pago inválido')

  if (paidAmount !== null) checkMoney(paidAmount, 'El monto pagado')

  if (paymentStatus === 'paid') {
    if (paidAmount !== null && paidAmount !== total) fail(`Una ${document} pagada debe registrar el total como monto pagado`)
    return total
  }
  if (paymentStatus === 'pending') {
    if (paidAmount !== null && paidAmount !== 0) fail(`Una ${document} pendiente de pago no puede tener monto pagado`)
    return 0
  }
  if (paidAmount === null) fail('Indica el monto pagado de un pago parcial')
  if (paidAmount <= 0 || paidAmount >= total) fail('El pago parcial debe ser mayor a 0 y menor al total')
  return paidAmount
}
