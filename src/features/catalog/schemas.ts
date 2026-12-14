import { z } from 'zod'
import { parseOptions } from './options'
import { MONEY_PATTERN } from './money'
import { SLUG_PATTERN } from './slug'

const money = (label: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === '' || MONEY_PATTERN.test(v), `Escribe un monto válido en ${label} (por ejemplo 45.50).`)

const imageUrl = z
  .string()
  .trim()
  .max(512, 'El enlace es demasiado largo (máximo 512 caracteres).')
  .refine((v) => v === '' || /^https:\/\/\S+$/.test(v), 'El enlace debe empezar con https://')

export const productSchema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre del producto.').max(200, 'Máximo 200 caracteres.'),
  itemType: z.enum(['product', 'service']),
  categoryId: z.string(),
  brandId: z.string(),
  description: z.string().trim().max(5000, 'Máximo 5000 caracteres.'),
  slug: z
    .string()
    .trim()
    .min(1, 'Escribe la dirección web.')
    .max(120, 'Máximo 120 caracteres.')
    .regex(SLUG_PATTERN, 'Usa solo minúsculas, números y guiones (por ejemplo: serum-hialuronico).'),
  imageUrl,
  isActive: z.boolean(),
})
export type ProductValues = z.infer<typeof productSchema>

/** Al crear: datos de la primera variante ("Estándar"), todos opcionales. */
export const productCreateSchema = productSchema.extend({
  sku: z.string().trim().max(64, 'Máximo 64 caracteres.'),
  cost: money('el costo'),
  price: money('el precio'),
  wholesalePrice: money('el mayorista'),
})
export type ProductCreateValues = z.infer<typeof productCreateSchema>

export const variantSchema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre de la variante.').max(120, 'Máximo 120 caracteres.'),
  options: z
    .string()
    .max(3000, 'Hay demasiadas opciones.')
    .refine((v) => parseOptions(v).ok, 'Escribe una opción por línea con el formato clave: valor (por ejemplo, Tamaño: 30 ml).'),
  sku: z.string().trim().max(64, 'Máximo 64 caracteres.'),
  barcode: z.string().trim().max(64, 'Máximo 64 caracteres.'),
  cost: money('el costo'),
  price: money('el precio'),
  wholesalePrice: money('el mayorista'),
  imageUrl,
  isActive: z.boolean(),
})
export type VariantValues = z.infer<typeof variantSchema>

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre de la categoría.').max(120, 'Máximo 120 caracteres.'),
  parentId: z.string(),
  description: z.string().trim().max(500, 'Máximo 500 caracteres.'),
  isActive: z.boolean(),
})
export type CategoryValues = z.infer<typeof categorySchema>

export const brandSchema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre de la marca.').max(120, 'Máximo 120 caracteres.'),
  isActive: z.boolean(),
})
export type BrandValues = z.infer<typeof brandSchema>

export const NONE = '__none'
