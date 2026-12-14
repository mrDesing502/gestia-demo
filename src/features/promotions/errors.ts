import { errorMessage } from '@/lib/errors'

function parts(error: unknown): { m: string; code: string } {
  const raw = error instanceof Error ? error.message : typeof error === 'object' && error && 'message' in error ? String((error as { message: unknown }).message) : ''
  const code = typeof error === 'object' && error && 'code' in error ? String((error as { code: unknown }).code) : ''
  return { m: raw.toLowerCase(), code }
}

/** Traduce los errores de `promotions` (duplicados, uso en ventas y permisos). */
export function promotionError(error: unknown): string {
  const { m, code } = parts(error)
  if (code === '23505' || m.includes('idx_promotions_org_unique_code')) return 'Ya existe una promoción con ese código. Usa otro o déjalo vacío.'
  if (code === '23503' || m.includes('foreign key')) return 'Esta promoción ya se usó en ventas y no se puede borrar. Desactívala para que deje de ofrecerse.'
  if (m.includes('no tienes permiso')) return 'Solo el dueño o un admin pueden hacer este cambio.'
  if (m.includes('uses_count')) return 'El máximo de usos no puede ser menor a los usos que ya tiene.'
  if (m.includes('ends_at')) return 'La fecha final debe ser posterior al inicio.'
  if (m.includes('discount_value')) return 'El descuento debe ser mayor a 0 (y de 100 como máximo si es porcentaje).'
  if (m.includes('min_purchase_amount')) return 'El monto mínimo no puede ser negativo.'
  if (m.includes('max_uses')) return 'El máximo de usos debe ser mayor a 0.'
  if (m.includes('promotions_name_check')) return 'El nombre debe tener entre 1 y 120 caracteres.'
  if (m.includes('promotions_code_check')) return 'El código debe tener entre 1 y 40 caracteres.'
  if (m.includes('promotions_description_check')) return 'La descripción admite hasta 500 caracteres.'
  return errorMessage(error)
}

/** Una actualización o borrado que no tocó filas (ya no existe o sin permiso). */
export class PromotionGoneError extends Error {
  constructor() {
    super('La promoción ya no existe. Actualiza la lista.')
  }
}
