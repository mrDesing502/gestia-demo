import { errorMessage } from '@/lib/errors'
import { formatQuantity } from '@/lib/format'

function rawMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'object' && error && 'message' in error) return String((error as { message: unknown }).message)
  return ''
}

/** Traduce los mensajes de las reglas de compras a frases claras. */
export function purchaseError(error: unknown): string {
  const raw = rawMessage(error)
  const m = raw.toLowerCase()
  const short = /el stock de .* ya no alcanza \(disponible: ([\d.]+), a retirar: ([\d.]+)\)/i.exec(raw)
  if (short) return `Ya no hay existencias para retirar: disponibles ${formatQuantity(Number(short[1]))}, a retirar ${formatQuantity(Number(short[2]))}.`
  if (m.includes('no autenticado')) return 'Tu sesión expiró. Vuelve a iniciar sesión.'
  if (m.includes('solo owner o admin')) return 'Solo el dueño o un admin pueden registrar compras.'
  if (m.includes('orden de compra no encontrada')) return 'No encontramos la compra o no tienes acceso.'
  if (m.includes('ya está anulada')) return 'Esta compra ya estaba anulada.'
  if (m.includes('sin permisos financieros')) return 'No encontramos la compra o no tienes permiso para registrar pagos.'
  if (m.includes('solo se pueden registrar pagos')) return 'Solo se pueden registrar pagos en compras recibidas.'
  if (m.includes('ya está pagada')) return 'Esta compra ya está pagada en su totalidad.'
  if (m.includes('supera el saldo')) return 'El pago supera el saldo pendiente de la compra.'
  if (m.includes('monto del pago')) return 'El monto del pago debe ser mayor a 0, con hasta 2 decimales.'
  if (m.includes('motivo de anulación')) return 'El motivo admite hasta 500 caracteres.'
  if (m.includes('solo se pueden editar compras en borrador') || m.includes('solo se pueden recibir compras en borrador')) {
    return 'Esta compra ya no es un borrador: no se puede cambiar desde aquí.'
  }
  if (m.includes('estado inicial inválido')) return 'La compra solo puede empezar como borrador o recibida.'
  if (m.includes('método de pago inválido')) return 'Elige efectivo, transferencia, tarjeta o crédito.'
  if (m.includes('proveedor no válido')) return 'El proveedor no existe o está inactivo. Elige otro.'
  if (m.includes('bodega no válida')) return 'La bodega no existe o está inactiva. Elige otra.'
  if (m.includes('variante de producto no válida')) return 'Alguno de los productos está inactivo o ya no existe. Quítalo de la lista.'
  if (m.includes('solo puede aparecer una vez')) return 'Un producto aparece repetido en la compra. Deja una sola línea.'
  if (m.includes('al menos un producto')) return 'Agrega al menos un producto o servicio.'
  if (m.includes('máximo 500 líneas') || m.includes('admite como máximo 500')) return 'Una compra admite hasta 500 líneas.'
  if (m.includes('notas admiten')) return 'Las notas admiten hasta 2000 caracteres.'
  if (m.includes('costo unitario')) return 'El costo unitario debe ser 0 o más, con hasta 2 decimales.'
  if (m.includes('3 decimales') || m.includes('cantidad')) return 'Revisa las cantidades: deben ser mayores a 0 y con hasta 3 decimales.'
  if (m.includes('pago parcial debe')) return 'El pago parcial debe ser mayor a 0 y menor al total de la compra.'
  if (m.includes('indica el monto pagado')) return 'Escribe cuánto se pagó.'
  if (m.includes('pagada debe registrar') || m.includes('pendiente de pago no puede')) return 'El estado de pago no coincide con el monto pagado.'
  if (m.includes('monto pagado')) return 'El monto pagado debe ser 0 o más, con hasta 2 decimales.'
  if (m.includes('excede el máximo') || m.includes('numeric field overflow')) return 'Un importe supera el máximo permitido.'
  return errorMessage(error)
}
