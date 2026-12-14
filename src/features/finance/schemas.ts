import { z } from 'zod'
import { MONEY_PATTERN } from '@/features/catalog/money'
import { FINANCE_METHODS, MOVEMENT_TYPES } from './types'

/** Espejo de las CHECK de `financial_movements` para movimientos manuales. */
export const movementSchema = z.object({
  type: z.enum(MOVEMENT_TYPES),
  category: z.string().trim().min(1, 'Escribe una categoría.').max(60, 'Máximo 60 caracteres.'),
  amount: z.string().trim().refine((v) => MONEY_PATTERN.test(v) && Number(v) > 0, 'Escribe un monto mayor a 0, con hasta 2 decimales.'),
  method: z.enum(FINANCE_METHODS),
  description: z.string().trim().min(1, 'Escribe una descripción.').max(500, 'Máximo 500 caracteres.'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Elige la fecha del movimiento.'),
})
export type MovementValues = z.infer<typeof movementSchema>
