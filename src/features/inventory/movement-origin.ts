import type { StockMovement } from './types'

export type Origin = {
  /** Texto principal: "Venta V-000012", "Compra OC-000003 anulada", "Manual" */
  label: string
  /** Motivo escrito por quien registró el movimiento */
  reason: string | null
  /** Ruta del documento, solo si esa pantalla ya existe */
  href: string | null
}

const KINDS: Record<string, { noun: string; cancelled: boolean; route: string | null }> = {
  sale: { noun: 'Venta', cancelled: false, route: '/ventas' },
  sale_cancel: { noun: 'Venta', cancelled: true, route: '/ventas' },
  purchase_order: { noun: 'Compra', cancelled: false, route: '/compras' },
  purchase_cancel: { noun: 'Compra', cancelled: true, route: '/compras' },
}

/**
 * Origen legible de un movimiento. Ventas y compras se enlazan a `/ventas/:id` y `/compras/:id` solo si el
 * número se pudo leer (owner/admin; staff no lee `sales` ni `purchase_orders` y ve solo «Venta» o «Compra»).
 */
export function describeOrigin(m: StockMovement, documents: Map<string, string>): Origin {
  const kind = m.reference_type ? KINDS[m.reference_type] : undefined
  if (!kind) return { label: 'Manual', reason: m.reason, href: null }
  const number = m.reference_id ? documents.get(m.reference_id) : undefined
  return {
    label: `${kind.noun}${number ? ` ${number}` : ''}${kind.cancelled ? ' anulada' : ''}`,
    reason: m.reason,
    href: kind.route && number && m.reference_id ? `${kind.route}/${m.reference_id}` : null,
  }
}
