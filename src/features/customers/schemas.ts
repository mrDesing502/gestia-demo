import { z } from 'zod'
import { NOTE_TYPES } from './types'

export const customerSchema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre del cliente.').max(200, 'Máximo 200 caracteres.'),
  nit: z.string().trim().min(1, 'Escribe el NIT o CF.').max(20, 'Máximo 20 caracteres.'),
  customerType: z.enum(['retail', 'wholesale']),
  phone: z.string().trim().max(30, 'Máximo 30 caracteres.'),
  email: z
    .string()
    .trim()
    .max(254, 'Máximo 254 caracteres.')
    .refine((v) => v === '' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), 'Escribe un correo válido.'),
  address: z.string().trim().max(500, 'Máximo 500 caracteres.'),
  department: z.string().trim().max(60, 'Máximo 60 caracteres.'),
})
export type CustomerValues = z.infer<typeof customerSchema>

export const noteSchema = z.object({
  type: z.enum(NOTE_TYPES),
  note: z.string().trim().min(1, 'Escribe la nota.').max(5000, 'Máximo 5000 caracteres.'),
})
export type NoteValues = z.infer<typeof noteSchema>
