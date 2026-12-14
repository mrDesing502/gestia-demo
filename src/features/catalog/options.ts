/** Opciones de variante: líneas "clave: valor" <-> objeto JSON. */
export function parseOptions(text: string): { ok: true; value: Record<string, string> } | { ok: false } {
  const value: Record<string, string> = {}
  for (const line of text.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed) continue
    const i = trimmed.indexOf(':')
    const key = i > 0 ? trimmed.slice(0, i).trim() : ''
    const val = i > 0 ? trimmed.slice(i + 1).trim() : ''
    if (!key || !val || key.length > 40 || val.length > 120) return { ok: false }
    value[key] = val
  }
  return { ok: true, value }
}

export function optionsToText(options: unknown): string {
  if (typeof options !== 'object' || options === null || Array.isArray(options)) return ''
  return Object.entries(options)
    .map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`)
    .join('\n')
}

export function optionsSummary(options: unknown): string {
  return optionsToText(options).split('\n').filter(Boolean).join(' · ')
}
