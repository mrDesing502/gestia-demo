import { z } from 'zod'
import { MONEY_PATTERN } from '@/features/catalog/money'
import { parseQuantity } from '@/features/inventory/schemas'
import { PAYMENT_METHODS, PAYMENT_STATUSES } from '@/features/sales/types'

export { parseQuantity }

/** Costo unitario: hasta 2 decimales, 0 o más (se permite). */
export function parseCost(text: string): number | null {
  const t = text.trim().replace(',', '.')
  return MONEY_PATTERN.test(t) ? Number(t) : null
}

export const purchaseHeaderSchema = z
  .object({
    supplierId: z.string().min(1, 'Elige el proveedor.'),
    warehouseId: z.string().min(1, 'Elige la bodega.'),
    paymentMethod: z.enum(PAYMENT_METHODS),
    paymentStatus: z.enum(PAYMENT_STATUSES),
    paidAmount: z.string().trim(),
    updateCost: z.boolean(),
    notes: z.string().trim().max(2000, 'Máximo 2000 caracteres.'),
  })
  .superRefine((v, ctx) => {
    if (v.paymentStatus !== 'partial') return
    if (!MONEY_PATTERN.test(v.paidAmount) || Number(v.paidAmount) <= 0) {
      ctx.addIssue({ code: 'custom', path: ['paidAmount'], message: 'Escribe cuánto se pagó (mayor a 0, hasta 2 decimales).' })
    }
  })
export type PurchaseHeaderValues = z.infer<typeof purchaseHeaderSchema>

/** Respuesta de create_purchase_order / set_* / update_* / receive_purchase_order (jsonb). */
export const purchaseResultSchema = z.object({
  purchase_order_id: z.string(),
  po_number: z.string(),
  status: z.string(),
  total: z.coerce.number(),
  paid_amount: z.coerce.number().optional(),
})
export type PurchaseResult = z.infer<typeof purchaseResultSchema>
