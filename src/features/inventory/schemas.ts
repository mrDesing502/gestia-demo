import { z } from 'zod'

/** Hasta 14 dígitos en total y 3 decimales, como numeric(14,3). */
const QUANTITY_PATTERN = /^\d{1,11}(\.\d{1,3})?$/

export function parseQuantity(text: string): number | null {
  const t = text.trim().replace(',', '.')
  return QUANTITY_PATTERN.test(t) ? Number(t) : null
}

export const quantityText = z
  .string()
  .trim()
  .min(1, 'Escribe la cantidad.')
  .refine((v) => parseQuantity(v) !== null, 'Usa un número con hasta 3 decimales (por ejemplo 12 o 2.5).')
  .refine((v) => (parseQuantity(v) ?? 1) > 0, 'La cantidad debe ser mayor a 0.')

export const movementSchema = z
  .object({
    type: z.enum(['in', 'out', 'transfer']),
    variantId: z.string().min(1, 'Elige el producto y la variante.'),
    warehouseId: z.string().min(1, 'Elige la bodega.'),
    targetWarehouseId: z.string(),
    quantity: quantityText,
    reason: z.string().trim().max(500, 'Máximo 500 caracteres.'),
  })
  .superRefine((v, ctx) => {
    if (v.type !== 'in' && v.reason.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['reason'], message: 'Escribe el motivo: queda en el historial.' })
    }
    if (v.type === 'transfer') {
      if (!v.targetWarehouseId) ctx.addIssue({ code: 'custom', path: ['targetWarehouseId'], message: 'Elige la bodega de destino.' })
      else if (v.targetWarehouseId === v.warehouseId) ctx.addIssue({ code: 'custom', path: ['targetWarehouseId'], message: 'El destino debe ser otra bodega.' })
    }
  })
export type MovementValues = z.infer<typeof movementSchema>

export const warehouseSchema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre de la bodega.').max(120, 'Máximo 120 caracteres.'),
  code: z.string().trim().max(32, 'Máximo 32 caracteres.'),
  address: z.string().trim().max(500, 'Máximo 500 caracteres.'),
  makeDefault: z.boolean(),
})
export type WarehouseValues = z.infer<typeof warehouseSchema>

/** Mínimo editable: vacío cuenta como 0. */
export function parseMinStock(text: string): number | null {
  const t = text.trim().replace(',', '.')
  return t === '' ? 0 : QUANTITY_PATTERN.test(t) ? Number(t) : null
}
