import { z } from 'zod'

const money = z.coerce.number()

/** Respuesta jsonb de `get_sale_receipt`. Sin IVA; las fechas vienen como texto ISO sin zona (ya en la hora del negocio). */
export const receiptSchema = z.object({
  receipt_number: z.string(),
  organization: z.object({ name: z.string(), currency: z.string() }),
  sale: z.object({
    id: z.string(),
    status: z.string(),
    created_at: z.string().nullable(),
    confirmed_at: z.string().nullable(),
    cancelled_at: z.string().nullable(),
    cancellation_reason: z.string().nullable(),
    payment_method: z.string().nullable(),
    payment_status: z.string().nullable(),
    billing_name: z.string().nullable(),
    billing_nit: z.string().nullable(),
    notes: z.string().nullable(),
    subtotal: money,
    discount_total: money,
    total: money,
    paid_amount: money,
    balance: money,
  }),
  customer: z
    .object({
      name: z.string(),
      nit: z.string().nullable(),
      phone: z.string().nullable(),
      email: z.string().nullable(),
      address: z.string().nullable(),
    })
    .nullable(),
  items: z.array(
    z.object({
      product_name: z.string(),
      variant_name: z.string().nullable(),
      sku: z.string().nullable(),
      quantity: money,
      unit_price: money,
      discount: money,
      line_total: money,
    }),
  ),
})
export type Receipt = z.infer<typeof receiptSchema>
export type ReceiptLine = Receipt['items'][number]

export function receiptLineName(l: ReceiptLine): string {
  return l.variant_name && l.variant_name !== l.product_name ? `${l.product_name} · ${l.variant_name}` : l.product_name
}
