import type { DemoDb } from '../store'
import { now, round2 } from '../util'
import { updateAudited } from './audit'
import type { Actor } from './context'
import { fail } from './errors'

const q2 = (n: number) => n.toFixed(2)

/**
 * Valida una promoción para una venta y devuelve su descuento sobre `base` (neto de las líneas). Sin promoción,
 * devuelve 0. Con `consume` cuenta un uso (solo al confirmar).
 */
export function applySalePromotion(
  db: DemoDb,
  actor: Actor,
  orgId: string,
  promotionId: string | null,
  segment: string,
  base: number,
  consume: boolean,
): number {
  if (promotionId === null || promotionId === undefined) return 0

  const promo = db.promotions.find((p) => p.id === promotionId && p.organization_id === orgId)
  if (!promo) fail('Promoción no válida para este negocio')
  if (!promo.is_active) fail('La promoción no está activa')

  const t = now().getTime()
  if (new Date(promo.starts_at).getTime() > t || (promo.ends_at !== null && new Date(promo.ends_at).getTime() <= t)) {
    fail('La promoción no está vigente en esta fecha')
  }
  if (promo.target_segment !== 'all' && promo.target_segment !== segment) {
    fail(`La promoción no aplica a clientes de tipo ${segment}`)
  }
  if (base < promo.min_purchase_amount) {
    fail(`La compra no alcanza el monto mínimo de la promoción (Q${q2(promo.min_purchase_amount)})`)
  }
  if (promo.max_uses !== null && promo.uses_count >= promo.max_uses) fail('La promoción alcanzó su límite de usos')

  if (consume) updateAudited(db, actor, 'promotions', promo, { uses_count: promo.uses_count + 1 })

  if (promo.discount_type === 'percentage') return round2((base * promo.discount_value) / 100)
  if (promo.discount_value > base) {
    fail(`El descuento de la promoción (Q${q2(promo.discount_value)}) supera el total de la venta (Q${q2(base)})`)
  }
  return promo.discount_value
}
