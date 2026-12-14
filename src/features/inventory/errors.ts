import { errorMessage } from '@/lib/errors'
import { formatQuantity } from '@/lib/format'

function rawMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'object' && error && 'message' in error) return String((error as { message: unknown }).message)
  return ''
}

/** Traduce los mensajes de inventario a frases claras para quien las lee. */
export function inventoryError(error: unknown): string {
  const raw = rawMessage(error)
  const insufficient = /stock insuficiente en bodega \(disponible: ([\d.]+), solicitado: ([\d.]+)\)/i.exec(raw)
  if (insufficient) {
    return `No hay suficientes existencias en esa bodega: disponibles ${formatQuantity(Number(insufficient[1]))}, pediste ${formatQuantity(Number(insufficient[2]))}.`
  }
  const m = raw.toLowerCase()
  if (m.includes('solo owner o admin')) return 'Solo el dueño o un admin pueden hacer este cambio.'
  if (m.includes('no autenticado')) return 'Tu sesión expiró. Vuelve a iniciar sesión.'
  if (m.includes('numeric field overflow') || m.includes('excede el máximo')) return 'La cantidad resultante supera el máximo permitido.'
  if (m.includes('inmutable')) return 'El historial de movimientos no se puede editar ni borrar.'
  if (m.includes('idx_warehouses_org_code') || (m.includes('duplicate key') && m.includes('warehouses'))) {
    return 'Ya existe una bodega con ese código. Usa otro.'
  }
  return errorMessage(error)
}
