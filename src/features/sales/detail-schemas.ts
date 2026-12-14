import { z } from 'zod'
import { MONEY_PATTERN } from '@/features/catalog/money'

export const PAYMENT_ENTRY_METHODS = ['cash', 'transfer', 'card'] as const

/** El abono no puede ser mayor al saldo (la regla lo rechaza igual). Se compara en centavos. */
export function makePaymentSchema(balance: number) {
  return z.object({
    amount: z
      .string()
      .trim()
      .refine((v) => MONEY_PATTERN.test(v) && Number(v) > 0, 'Escribe un monto mayor a 0, con hasta 2 decimales.')
      .refine((v) => !MONEY_PATTERN.test(v) || Math.round(Number(v) * 100) <= Math.round(balance * 100), 'El monto no puede ser mayor al saldo.'),
    method: z.enum(PAYMENT_ENTRY_METHODS),
    notes: z.string().trim().max(500, 'Máximo 500 caracteres.'),
  })
}
export type PaymentValues = z.infer<ReturnType<typeof makePaymentSchema>>

export const cancelSchema = z.object({
  reason: z.string().trim().min(3, 'Escribe el motivo de la anulación.').max(500, 'Máximo 500 caracteres.'),
})
export type CancelValues = z.infer<typeof cancelSchema>

/** Respuestas de las reglas de venta y compra. */
export const paymentResultSchema = z.object({
  paid_amount: z.coerce.number(),
  remaining_balance: z.coerce.number(),
  payment_status: z.string(),
})
export const cancelResultSchema = z.object({
  sale_number: z.string(),
  stock_restored: z.boolean(),
})
