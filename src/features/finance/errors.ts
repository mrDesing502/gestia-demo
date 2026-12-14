import { errorMessage } from '@/lib/errors'

function rawMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'object' && error && 'message' in error) return String((error as { message: unknown }).message)
  return ''
}

/** Traduce los errores de `financial_movements` a frases claras. */
export function financeError(error: unknown): string {
  const m = rawMessage(error).toLowerCase()
  if (m.includes('no autenticado') || m.includes('jwt')) return 'Tu sesión expiró. Vuelve a iniciar sesión.'
  if (m.includes('vinculados a ventas o compras')) return 'Este movimiento viene de una venta o compra: anula el documento de origen para revertirlo.'
  if (m.includes('movement_type')) return 'Elige si es un ingreso o un egreso.'
  if (m.includes('category')) return 'La categoría debe tener entre 1 y 60 caracteres.'
  if (m.includes('payment_method')) return 'Elige efectivo, transferencia o tarjeta.'
  if (m.includes('description')) return 'La descripción debe tener entre 1 y 500 caracteres.'
  if (m.includes('amount') || m.includes('numeric field overflow')) return 'El monto debe ser mayor a 0, con hasta 2 decimales y dentro del máximo permitido.'
  if (m.includes('no tienes permiso')) return 'Solo el dueño o un admin pueden registrar movimientos.'
  return errorMessage(error)
}

/** Error de una actualización o borrado que no tocó ninguna fila (ya no existe o no es manual). */
export class MovementGoneError extends Error {
  constructor() {
    super('El movimiento ya no existe o no se puede modificar. Actualiza la lista.')
  }
}
