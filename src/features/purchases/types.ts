import type { RowOf } from '@/demo/schema'
import type { PaymentMethod, PaymentStatus } from '@/features/sales/types'

export type PurchaseOrder = RowOf<'purchase_orders'>
export type PurchaseItem = RowOf<'purchase_order_items'>

export type { PaymentMethod, PaymentStatus }

/** Producto o servicio que se puede comprar (variante activa de un producto activo), con su costo actual. */
export type PurchaseVariant = {
  id: string
  name: string
  sku: string | null
  barcode: string | null
  imageUrl: string | null
  productName: string
  isService: boolean
  cost: number
}

/** Línea en pantalla: cantidad y costo quedan como texto mientras se escriben. */
export type PurchaseLine = { variant: PurchaseVariant; qty: string; cost: string }

/** Borrador guardado, con las líneas y sus variantes. */
export type SavedPurchase = { order: PurchaseOrder; items: Array<PurchaseItem & { variant: PurchaseVariant }> }
