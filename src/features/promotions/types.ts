import type { RowOf } from '@/demo/schema'
import { formatDate, formatGTQ } from '@/lib/format'

export type PromotionRow = RowOf<'promotions'>

export const DISCOUNT_TYPES = ['percentage', 'fixed'] as const
export type DiscountType = (typeof DISCOUNT_TYPES)[number]
export const DISCOUNT_TYPE_LABELS: Record<DiscountType, string> = { percentage: 'Porcentaje (%)', fixed: 'Monto fijo (Q)' }

export const SEGMENTS = ['all', 'retail', 'wholesale'] as const
export type Segment = (typeof SEGMENTS)[number]
export const SEGMENT_LABELS: Record<Segment, string> = { all: 'Todos los clientes', retail: 'Minoristas', wholesale: 'Mayoristas' }

export type PromotionFilter = 'activas' | 'inactivas' | 'todas'
export type PromotionFilters = { q: string; filter: PromotionFilter }

export const LIST_PAGE_SIZE = 50

export type PromotionStatus = 'active' | 'scheduled' | 'expired' | 'exhausted' | 'inactive'
export const STATUS_LABELS: Record<PromotionStatus, string> = {
  active: 'Activa',
  scheduled: 'Programada',
  expired: 'Vencida',
  exhausted: 'Agotada',
  inactive: 'Inactiva',
}

export function isSegment(v: string): v is Segment {
  return (SEGMENTS as readonly string[]).includes(v)
}
export function isDiscountType(v: string): v is DiscountType {
  return (DISCOUNT_TYPES as readonly string[]).includes(v)
}

/** Estado visible de una promoción en el instante `now` (ms). La desactivación manda sobre el resto. */
export function promotionStatus(p: PromotionRow, now: number = Date.now()): PromotionStatus {
  if (!p.is_active) return 'inactive'
  if (p.max_uses !== null && p.uses_count >= p.max_uses) return 'exhausted'
  if (p.ends_at !== null && new Date(p.ends_at).getTime() <= now) return 'expired'
  if (new Date(p.starts_at).getTime() > now) return 'scheduled'
  return 'active'
}

export function discountLabel(p: Pick<PromotionRow, 'discount_type' | 'discount_value'>): string {
  const v = Number(p.discount_value)
  return p.discount_type === 'percentage' ? `${+v.toFixed(2)} %` : formatGTQ(v)
}

export function usesLabel(p: Pick<PromotionRow, 'uses_count' | 'max_uses'>): string {
  return p.max_uses === null ? String(p.uses_count) : `${p.uses_count} / ${p.max_uses}`
}

export function validityLabel(p: Pick<PromotionRow, 'starts_at' | 'ends_at'>): string {
  return p.ends_at === null ? `Desde ${formatDate(p.starts_at)}` : `${formatDate(p.starts_at)} – ${formatDate(p.ends_at)}`
}

export function minimumLabel(p: Pick<PromotionRow, 'min_purchase_amount'>): string {
  return Number(p.min_purchase_amount) > 0 ? formatGTQ(Number(p.min_purchase_amount)) : 'Sin mínimo'
}

export function segmentLabel(v: string): string {
  return isSegment(v) ? SEGMENT_LABELS[v] : v
}
