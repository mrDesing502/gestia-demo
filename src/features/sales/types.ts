import type { RowOf } from '@/demo/schema'

export type Sale = RowOf<'sales'>
export type SaleItem = RowOf<'sale_items'>
export type Promotion = RowOf<'promotions'>
/** Promoción activa, con `current` = vigente en el momento de consultarla */
export type PromotionOption = Promotion & { current: boolean }

export const PAYMENT_METHODS = ['cash', 'transfer', 'card', 'credit'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Efectivo',
  transfer: 'Transferencia',
  card: 'Tarjeta',
  credit: 'Crédito',
}

export const PAYMENT_STATUSES = ['paid', 'pending', 'partial'] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]
export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  paid: 'Pagada',
  pending: 'Pendiente de pago',
  partial: 'Pago parcial',
}

export function isPaymentMethod(value: string): value is PaymentMethod {
  return PAYMENT_METHODS.some((m) => m === value)
}
export function isPaymentStatus(value: string): value is PaymentStatus {
  return PAYMENT_STATUSES.some((s) => s === value)
}

/** Producto o servicio vendible (variante activa de un producto activo). */
export type SaleVariant = {
  id: string
  name: string
  sku: string | null
  barcode: string | null
  imageUrl: string | null
  productName: string
  /** Los servicios no llevan existencias */
  isService: boolean
  price: number
  wholesalePrice: number
}

/** Línea en pantalla: la cantidad queda como texto mientras se escribe. */
export type SaleLine = { variant: SaleVariant; qty: string }

/** Borrador guardado, con las líneas y sus variantes. */
export type SavedDraft = { sale: Sale; items: Array<SaleItem & { variant: SaleVariant }> }

export type PriceTier = 'retail' | 'wholesale'

/** Precio de tarifa que se aplicará según el tipo de cliente (solo para mostrar). */
export function tariffOf(v: SaleVariant, tier: PriceTier): number {
  return tier === 'wholesale' ? v.wholesalePrice : v.price
}
