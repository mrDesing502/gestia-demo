import type { FinancialMovementRow } from '../schema'
import type { DemoDb } from '../store'
import { newId, nowIso } from '../util'
import { insertAudited } from './audit'
import type { Actor } from './context'

/**
 * Movimiento financiero automático de una venta o compra. El método `credit` (o cualquier otro que no sea de caja)
 * se registra con el método por defecto indicado. No hace nada si el monto no es positivo.
 */
export function recordDocumentMovement(
  db: DemoDb,
  actor: Actor,
  m: {
    type: 'income' | 'expense'
    category: string
    amount: number
    paymentMethod: string
    defaultMethod: 'cash' | 'transfer'
    description: string
    referenceType: 'sale' | 'purchase_order'
    referenceId: string
  },
): FinancialMovementRow | null {
  if (!(m.amount > 0)) return null
  const now = nowIso()
  const method = ['cash', 'transfer', 'card'].includes(m.paymentMethod) ? m.paymentMethod : m.defaultMethod
  const row: FinancialMovementRow = {
    id: newId(),
    organization_id: actor.orgId,
    movement_type: m.type,
    category: m.category,
    amount: m.amount,
    payment_method: method as FinancialMovementRow['payment_method'],
    description: m.description.slice(0, 500),
    reference_type: m.referenceType,
    reference_id: m.referenceId,
    movement_date: now,
    created_by: actor.userId,
    created_at: now,
    updated_at: now,
  }
  return insertAudited(db, actor, 'financial_movements', row)
}
