import { z } from 'zod'

export const orgDataSchema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre del negocio.').max(120, 'Máximo 120 caracteres.'),
  businessType: z.string().trim().min(1, 'Escribe el tipo de negocio.').max(60, 'Máximo 60 caracteres.'),
})
export type OrgDataValues = z.infer<typeof orgDataSchema>

export const inviteSchema = z.object({
  email: z.string().trim().min(1, 'Escribe el correo de la persona.').pipe(z.email('Escribe un correo válido.')),
  role: z.enum(['staff', 'admin']),
})
export type InviteValues = z.infer<typeof inviteSchema>
