import { z } from 'zod'
import { MONEY_PATTERN } from '@/features/catalog/money'
import { DISCOUNT_TYPES, SEGMENTS } from './types'

const DATE = /^\d{4}-\d{2}-\d{2}$/

/** Espejo de las CHECK de `promotions`. `usesCount`: el máximo de usos no puede quedar por debajo de los ya consumidos. */
export function makePromotionSchema(usesCount: number) {
  return z
    .object({
      name: z.string().trim().min(1, 'Escribe el nombre de la promoción.').max(120, 'Máximo 120 caracteres.'),
      code: z.string().trim().max(40, 'Máximo 40 caracteres.'),
      description: z.string().trim().max(500, 'Máximo 500 caracteres.'),
      discountType: z.enum(DISCOUNT_TYPES),
      discountValue: z.string().trim(),
      segment: z.enum(SEGMENTS),
      minPurchase: z.string().trim(),
      maxUses: z.string().trim(),
      startsAt: z.string().regex(DATE, 'Elige la fecha de inicio.'),
      endsAt: z.string().refine((v) => v === '' || DATE.test(v), 'Elige una fecha válida.'),
      isActive: z.boolean(),
    })
    .superRefine((v, ctx) => {
      const issue = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message })
      if (!MONEY_PATTERN.test(v.discountValue) || Number(v.discountValue) <= 0) {
        issue('discountValue', 'Escribe un descuento mayor a 0, con hasta 2 decimales.')
      } else if (v.discountType === 'percentage' && Number(v.discountValue) > 100) {
        issue('discountValue', 'El porcentaje no puede pasar de 100.')
      }
      if (!MONEY_PATTERN.test(v.minPurchase)) issue('minPurchase', 'Escribe 0 o un monto con hasta 2 decimales.')
      if (v.maxUses !== '') {
        const n = Number(v.maxUses)
        if (!/^\d{1,9}$/.test(v.maxUses) || n < 1) issue('maxUses', 'Escribe un número entero mayor a 0, o déjalo vacío.')
        else if (n < usesCount) issue('maxUses', `Ya se usó ${usesCount} ${usesCount === 1 ? 'vez' : 'veces'}: el máximo no puede ser menor.`)
      }
      if (v.endsAt !== '' && DATE.test(v.startsAt) && v.endsAt < v.startsAt) issue('endsAt', 'La fecha final no puede ser anterior al inicio.')
    })
}
export type PromotionValues = z.infer<ReturnType<typeof makePromotionSchema>>
