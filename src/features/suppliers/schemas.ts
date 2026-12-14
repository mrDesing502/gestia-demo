import { z } from 'zod'

export const supplierSchema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre del proveedor.').max(200, 'Máximo 200 caracteres.'),
  nit: z.string().trim().min(1, 'Escribe el NIT o CF.').max(20, 'Máximo 20 caracteres.'),
  contactName: z.string().trim().max(200, 'Máximo 200 caracteres.'),
  phone: z.string().trim().max(30, 'Máximo 30 caracteres.'),
  email: z
    .string()
    .trim()
    .max(254, 'Máximo 254 caracteres.')
    .refine((v) => v === '' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), 'Escribe un correo válido.'),
  address: z.string().trim().max(500, 'Máximo 500 caracteres.'),
  notes: z.string().trim().max(2000, 'Máximo 2000 caracteres.'),
})
export type SupplierValues = z.infer<typeof supplierSchema>
