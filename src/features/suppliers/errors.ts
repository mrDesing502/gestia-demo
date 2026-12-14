import { errorMessage } from '@/lib/errors'

/** Traduce los errores de proveedores (duplicados y permisos). */
export function supplierError(error: unknown): string {
  const raw = error instanceof Error ? error.message : typeof error === 'object' && error && 'message' in error ? String((error as { message: unknown }).message) : ''
  const code = typeof error === 'object' && error && 'code' in error ? String((error as { code: unknown }).code) : ''
  const m = raw.toLowerCase()
  if (m.includes('idx_suppliers_org_unique_nit') || (code === '23505' && m.includes('suppliers'))) {
    return 'Ya existe un proveedor con ese NIT. Búscalo en la lista o usa otro.'
  }
  if (m.includes('no tienes permiso')) return 'Solo el dueño o un admin pueden hacer este cambio.'
  if (m.includes('suppliers_email_check')) return 'El correo no tiene un formato válido.'
  if (m.includes('suppliers_nit_check')) return 'El NIT debe tener entre 1 y 20 caracteres.'
  if (m.includes('suppliers_name_check')) return 'El nombre debe tener entre 1 y 200 caracteres.'
  return errorMessage(error)
}
