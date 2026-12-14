import { z } from 'zod'
import { MONEY_PATTERN } from '@/features/catalog/money'
import { parseQuantity } from '@/features/inventory/schemas'
import { PAYMENT_METHODS, PAYMENT_STATUSES } from './types'

export { parseQuantity }

export const saleHeaderSchema = z
  .object({
    customerId: z.string().min(1, 'Elige el cliente.'),
    warehouseId: z.string().min(1, 'Elige la bodega.'),
    promotionId: z.string(),
    paymentMethod: z.enum(PAYMENT_METHODS),
    paymentStatus: z.enum(PAYMENT_STATUSES),
    paidAmount: z.string().trim(),
    notes: z.string().trim().max(2000, 'Máximo 2000 caracteres.'),
  })
  .superRefine((v, ctx) => {
    if (v.paymentStatus !== 'partial') return
    if (!MONEY_PATTERN.test(v.paidAmount) || Number(v.paidAmount) <= 0) {
      ctx.addIssue({ code: 'custom', path: ['paidAmount'], message: 'Escribe cuánto pagó el cliente (mayor a 0, hasta 2 decimales).' })
    }
  })
export type SaleHeaderValues = z.infer<typeof saleHeaderSchema>

/** Respuesta de crear, editar y confirmar una venta. */
const lowStockAlert = z.object({
  product_name: z.string(),
  variant_name: z.string().nullish(),
  new_quantity: z.coerce.number(),
  min_stock: z.coerce.number(),
})
export const saleResultSchema = z.object({
  sale_id: z.string(),
  sale_number: z.string(),
  total: z.coerce.number(),
  promotion_discount: z.coerce.number().optional(),
  low_stock_alerts: z.array(lowStockAlert).optional(),
})
export type SaleResult = z.infer<typeof saleResultSchema>
