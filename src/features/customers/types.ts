import type { RowOf } from '@/demo/schema'

export type Customer = RowOf<'customers'>
export type CustomerNote = RowOf<'customer_notes'>
/** Evento del historial de un cliente: una venta o una nota. */
export type JourneyEvent = {
  amount: number | null
  created_at: string | null
  created_by: string | null
  customer_id: string | null
  event_category: 'sale' | 'note' | null
  event_id: string | null
  event_subtype: string | null
  organization_id: string | null
  status: string | null
  summary: string | null
}

export type CustomerType = 'retail' | 'wholesale'

export const CUSTOMER_TYPE_LABELS: Record<CustomerType, string> = { retail: 'Minorista', wholesale: 'Mayorista' }

export function typeLabel(value: string): string {
  return value === 'wholesale' ? CUSTOMER_TYPE_LABELS.wholesale : CUSTOMER_TYPE_LABELS.retail
}

/** Todos = activos de cualquier tipo. */
export type CustomerFilter = 'todos' | 'minorista' | 'mayorista' | 'inactivos'

export type CustomerFilters = { q: string; filter: CustomerFilter }

export const NOTE_TYPES = ['note', 'call', 'whatsapp', 'visit', 'claim'] as const
export type NoteType = (typeof NOTE_TYPES)[number]

export const NOTE_TYPE_LABELS: Record<NoteType, string> = {
  note: 'Nota',
  call: 'Llamada',
  whatsapp: 'WhatsApp',
  visit: 'Visita',
  claim: 'Reclamo',
}

export function isNoteType(value: string | null): value is NoteType {
  return NOTE_TYPES.some((t) => t === value)
}

export const SALE_STATUS_LABELS: Record<string, string> = { draft: 'Borrador', confirmed: 'Confirmada', cancelled: 'Anulada' }

export const LIST_PAGE_SIZE = 50
export const JOURNEY_PAGE_SIZE = 30
