import { z } from 'zod'

/** Pedido de despacho. No incluye ningún monto: solo productos y cantidades. */
export const dispatchOrderSchema = z.object({
  sale_id: z.string(),
  sale_number: z.string(),
  order_date: z.string(),
  customer_name: z.string(),
  customer_phone: z.string().nullable(),
  customer_email: z.string().nullable(),
  customer_address: z.string().nullable(),
  customer_department: z.string().nullable(),
  warehouse_id: z.string(),
  warehouse_name: z.string(),
  items: z.array(
    z.object({
      sale_item_id: z.string(),
      product_name: z.string(),
      variant_name: z.string().nullable(),
      sku: z.string().nullable(),
      item_type: z.string(),
      quantity: z.coerce.number(),
    }),
  ),
})
export type DispatchOrder = z.infer<typeof dispatchOrderSchema>
export type DispatchItem = DispatchOrder['items'][number]

export type DispatchFilters = {
  warehouseId: string | null
  /** 'YYYY-MM-DD' en hora de Guatemala, o '' para todas las fechas */
  date: string
}

export const DISPATCH_PAGE_SIZE = 50

export function itemName(i: DispatchItem): string {
  return i.variant_name && i.variant_name !== i.product_name ? `${i.product_name} · ${i.variant_name}` : i.product_name
}

/** Cantidad de líneas que salen de bodega (los servicios no se despachan). */
export function physicalLines(o: DispatchOrder): number {
  return o.items.filter((i) => i.item_type !== 'service').length
}
