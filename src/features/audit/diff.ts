import { formatDate, formatDateTime, formatGTQ } from '@/lib/format'
import { STATUS_LABELS, fieldLabel, type AuditAction } from './labels'

/** Claves técnicas que no aportan al detalle. */
const HIDDEN = new Set(['id', 'organization_id', 'created_at', 'updated_at', 'deleted_at'])
const MONEY = /(^|_)(price|cost|amount|total|subtotal|discount_total|amount_paid|balance)$/
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/

type Obj = Record<string, unknown>
export type Change = { key: string; label: string; before: string | null; after: string | null }

function asObject(v: unknown): Obj | null {
  return v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : null
}

const hidden = (k: string) => HIDDEN.has(k) || k.endsWith('_id') || k.endsWith('_by')

export function formatValue(key: string, v: unknown): string {
  if (v === null || v === undefined || v === '') return '—'
  if (typeof v === 'boolean') return v ? 'Sí' : 'No'
  if (typeof v === 'number') return MONEY.test(key) ? formatGTQ(v) : String(v)
  if (typeof v === 'string') {
    if (MONEY.test(key) && v.trim() !== '' && Number.isFinite(Number(v))) return formatGTQ(Number(v))
    if (DATE_TIME.test(v)) return formatDateTime(v)
    if (DATE_ONLY.test(v)) return formatDate(`${v}T12:00:00-06:00`)
    return STATUS_LABELS[v] ?? v
  }
  return JSON.stringify(v)
}

/** update: solo claves que cambian; insert: valores nuevos; delete: valores anteriores. */
export function buildChanges(action: AuditAction, diff: unknown): Change[] {
  const root = asObject(diff) ?? {}
  const oldRow = asObject(root.old) ?? {}
  const newRow = asObject(root.new) ?? {}
  const keys = new Set([...Object.keys(oldRow), ...Object.keys(newRow)])
  const out: Change[] = []
  for (const key of keys) {
    if (hidden(key)) continue
    if (action === 'update') {
      if (JSON.stringify(oldRow[key]) === JSON.stringify(newRow[key])) continue
      out.push({ key, label: fieldLabel(key), before: formatValue(key, oldRow[key]), after: formatValue(key, newRow[key]) })
    } else if (action === 'insert') {
      if (key in newRow) out.push({ key, label: fieldLabel(key), before: null, after: formatValue(key, newRow[key]) })
    } else if (key in oldRow) {
      out.push({ key, label: fieldLabel(key), before: formatValue(key, oldRow[key]), after: null })
    }
  }
  return out.sort((a, b) => a.label.localeCompare(b.label, 'es'))
}

/** Nombre corto del registro para la lista, si el diff lo trae. */
export function recordName(diff: unknown): string | null {
  const root = asObject(diff) ?? {}
  const row = asObject(root.new) ?? asObject(root.old) ?? {}
  for (const k of ['name', 'full_name', 'description', 'email', 'sku', 'category']) {
    const v = row[k]
    if (typeof v === 'string' && v.trim()) return v
  }
  return null
}
