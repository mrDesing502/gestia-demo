import { errorMessage, isUniqueViolation } from '@/lib/errors'

/** Mensajes claros para errores de unicidad (23505) del catálogo; el resto pasa por `errorMessage`. */
export function catalogError(error: unknown, entity: 'producto' | 'categoría' | 'marca' | 'variante' = 'producto'): string {
  if (isUniqueViolation(error)) {
    const m = (error instanceof Error ? error.message : String((error as { message?: unknown }).message ?? '')).toLowerCase()
    if (m.includes('sku')) return 'Ya existe otra variante con ese SKU. Usa uno distinto (no importan las mayúsculas).'
    if (m.includes('barcode')) return 'Ya existe otra variante con ese código de barras.'
    if (m.includes('slug')) {
      if (entity === 'producto') return 'Ya existe un producto con esa dirección web. Cámbiala un poco.'
      return `Ya existe ${entity === 'marca' ? 'una marca' : 'una categoría'} con ese nombre.`
    }
    return 'Ya existe un registro con esos datos.'
  }
  return errorMessage(error)
}
