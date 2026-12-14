import { errorMessage } from '@/lib/errors'
import { formatQuantity } from '@/lib/format'

function rawMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'object' && error && 'message' in error) return String((error as { message: unknown }).message)
  return ''
}

/** Traduce los mensajes de las reglas de ventas a frases claras. */
export function saleError(error: unknown): string {
  const raw = rawMessage(error)
  const insufficient = /stock insuficiente en bodega \(disponible: ([\d.]+), solicitado: ([\d.]+)\)/i.exec(raw)
  if (insufficient) {
    return `No hay suficientes existencias en la bodega: disponibles ${formatQuantity(Number(insufficient[1]))}, pediste ${formatQuantity(Number(insufficient[2]))}. Ajusta la cantidad o elige otra bodega.`
  }
  const minimum = /monto mínimo de la promoción \(q([\d.]+)\)/i.exec(raw)
  if (minimum) return `La compra no alcanza el monto mínimo de la promoción (Q ${minimum[1]}).`
  const segment = /no aplica a clientes de tipo (\w+)/i.exec(raw)
  if (segment) return `La promoción no aplica a clientes ${segment[1] === 'wholesale' ? 'mayoristas' : 'minoristas'}.`
  const m = raw.toLowerCase()
  if (m.includes('solo owner o admin pueden anular')) return 'Solo el dueño o un admin pueden anular ventas.'
  if (m.includes('sin permisos financieros')) return 'Solo el dueño o un admin pueden registrar cobros.'
  if (m.includes('solo se pueden registrar abonos')) return 'Solo se pueden cobrar ventas confirmadas.'
  if (m.includes('ya está pagada')) return 'Esta venta ya está pagada en su totalidad.'
  if (m.includes('abono supera el saldo')) return 'El monto supera el saldo pendiente de la venta. Actualiza la pantalla e inténtalo de nuevo.'
  if (m.includes('monto del abono')) return 'El monto debe ser mayor a 0, con hasta 2 decimales.'
  if (m.includes('método de pago inválido')) return 'Elige efectivo, transferencia o tarjeta.'
  if (m.includes('ya está anulada')) return 'La venta ya estaba anulada.'
  if (m.includes('motivo de anulación')) return 'El motivo admite hasta 500 caracteres.'
  if (m.includes('notas admiten')) return 'La nota admite hasta 500 caracteres.'
  if (m.includes('solo owner o admin')) return 'Solo el dueño o un admin pueden registrar ventas.'
  if (m.includes('no autenticado')) return 'Tu sesión expiró. Vuelve a iniciar sesión.'
  if (m.includes('cliente no válido')) return 'El cliente no existe o está inactivo. Elige otro.'
  if (m.includes('bodega no válida')) return 'La bodega no existe o está inactiva. Elige otra.'
  if (m.includes('variante de producto no válida')) return 'Alguno de los productos está inactivo o ya no existe. Quítalo de la lista.'
  if (m.includes('al menos un producto')) return 'Agrega al menos un producto o servicio.'
  if (m.includes('máximo 500 líneas') || m.includes('admite como máximo 500')) return 'Una venta admite hasta 500 líneas.'
  if (m.includes('requieren un nit válido')) return 'Las ventas mayores a Q 2,500.00 necesitan un cliente con NIT válido (no CF). Edita el cliente o elige otro.'
  if (m.includes('promoción no válida')) return 'La promoción ya no existe en este negocio.'
  if (m.includes('promoción no está activa')) return 'La promoción está desactivada.'
  if (m.includes('no está vigente')) return 'La promoción no está vigente hoy.'
  if (m.includes('límite de usos')) return 'La promoción alcanzó su límite de usos.'
  if (m.includes('supera el total de la venta')) return 'El descuento de la promoción supera el total de la venta.'
  if (m.includes('pago parcial debe')) return 'El pago parcial debe ser mayor a 0 y menor al total de la venta.'
  if (m.includes('indica el monto pagado')) return 'Escribe cuánto pagó el cliente.'
  if (m.includes('pagada debe registrar') || m.includes('pendiente de pago no puede')) return 'El estado de pago no coincide con el monto pagado.'
  if (m.includes('solo se pueden editar') || m.includes('solo se pueden confirmar')) return 'Esta venta ya no es un borrador: no se puede cambiar desde aquí.'
  if (m.includes('descuento no puede superar')) return 'El descuento supera el subtotal de una línea.'
  if (m.includes('3 decimales') || m.includes('cantidad')) return 'Revisa las cantidades: deben ser mayores a 0 y con hasta 3 decimales.'
  if (m.includes('excede el máximo') || m.includes('numeric field overflow')) return 'Un importe supera el máximo permitido.'
  if (m.includes('venta no encontrada')) return 'No encontramos la venta o no tienes acceso.'
  return errorMessage(error)
}
