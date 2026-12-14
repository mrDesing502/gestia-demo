/** Convierte los errores de la demo en mensajes claros en español. */
export function errorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : typeof error === 'object' && error && 'message' in error ? String((error as { message: unknown }).message) : ''
  const m = raw.toLowerCase()
  if (!raw) return 'Ocurrió un error inesperado. Intenta de nuevo.'
  if (m.includes('duplicate key') || m.includes('already exists')) return 'Ya existe un registro con esos datos.'
  if (m.includes('no tienes permiso')) return 'No tienes permiso para hacer esto.'
  return raw
}

export function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && (error as { code: unknown }).code === '23505'
}
