import { errorMessage } from '@/lib/errors'

/** Traduce los errores de clientes y notas (duplicados y permisos). */
export function customerError(error: unknown): string {
  const raw = error instanceof Error ? error.message : typeof error === 'object' && error && 'message' in error ? String((error as { message: unknown }).message) : ''
  const m = raw.toLowerCase()
  if (m.includes('idx_customers_org_unique_nit') || (m.includes('duplicate key') && m.includes('customers'))) {
    return 'Ya existe un cliente con ese NIT. Búscalo en la lista o usa otro.'
  }
  if (m.includes('no tienes permiso')) return 'Solo el dueño o un admin pueden hacer este cambio.'
  if (m.includes('customers_email_check')) return 'El correo no tiene un formato válido.'
  return errorMessage(error)
}
