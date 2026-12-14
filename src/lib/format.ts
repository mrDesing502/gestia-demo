const TZ = 'America/Guatemala'

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

const numberFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const dateParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

type DateInput = Date | string | number

function parts(input: DateInput) {
  const d = input instanceof Date ? input : new Date(input)
  if (Number.isNaN(d.getTime())) return null
  const p: Record<string, string> = {}
  for (const { type, value } of dateParts.formatToParts(d)) p[type] = value
  return p
}

/** Moneda GTQ: "Q 1,234.50"; negativos "-Q 120.00". Formato manual para no depender del ICU. */
export function formatGTQ(n: number): string {
  if (!Number.isFinite(n)) return '—'
  const abs = numberFormat.format(Math.abs(n))
  return `${n < 0 && abs !== '0.00' ? '-' : ''}Q ${abs}`
}

/** "10 dic 2026" en America/Guatemala. */
export function formatDate(input: DateInput): string {
  const p = parts(input)
  if (!p) return '—'
  return `${Number(p.day)} ${MESES[Number(p.month) - 1]} ${p.year}`
}

/** "10 dic 2026, 14:30" (24 h) en America/Guatemala. */
export function formatDateTime(input: DateInput): string {
  const p = parts(input)
  if (!p) return '—'
  return `${formatDate(input)}, ${p.hour}:${p.minute}`
}

const quantityFormat = new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 3 })

/** Cantidades de inventario: "12,480" o "2.5" (hasta 3 decimales, sin ceros sobrantes). */
export function formatQuantity(n: number): string {
  return Number.isFinite(n) ? quantityFormat.format(n) : '—'
}

/**
 * Fecha local sin zona, como la entrega el recibo ("2026-12-10T09:40:00", ya en la zona del negocio):
 * "10 dic 2026, 09:40". No convierte zonas horarias.
 */
export function formatLocalDateTime(iso: string | null): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso ?? '')
  if (!m) return '—'
  return `${Number(m[3])} ${MESES[Number(m[2]) - 1]} ${m[1]}, ${m[4]}:${m[5]}`
}

/** Guatemala no usa horario de verano: siempre UTC-6. */
const GT_OFFSET = '-06:00'

/** Fecha de hoy en Guatemala como 'YYYY-MM-DD'. */
export function todayInGuatemala(): string {
  const p = parts(new Date())
  if (!p) return ''
  return `${p.year}-${p.month.padStart(2, '0')}-${p.day.padStart(2, '0')}`
}

/** Inicio y fin (inclusive) de un día 'YYYY-MM-DD' en hora de Guatemala, como instantes ISO con zona (para filtrar timestamptz). */
export function guatemalaDayRange(date: string): { from: string; to: string } {
  return { from: `${date}T00:00:00.000${GT_OFFSET}`, to: `${date}T23:59:59.999${GT_OFFSET}` }
}

/** Día calendario ('YYYY-MM-DD') de un instante, en hora de Guatemala. */
export function dateInGuatemala(input: DateInput): string {
  const p = parts(input)
  if (!p) return ''
  return `${p.year}-${p.month.padStart(2, '0')}-${p.day.padStart(2, '0')}`
}

/** Instante ISO del mediodía de un día 'YYYY-MM-DD' en Guatemala (para fechar movimientos sin hora). */
export function guatemalaNoon(date: string): string {
  return `${date}T12:00:00.000${GT_OFFSET}`
}

/** Suma (o resta) días a un día 'YYYY-MM-DD'. */
export function addDaysToDate(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

/** Días 'YYYY-MM-DD' de `start` a `end`, ambos inclusive. */
export function eachDay(start: string, end: string): string[] {
  const days: string[] = []
  for (let d = start; d <= end && days.length < 400; d = addDaysToDate(d, 1)) days.push(d)
  return days
}

/**
 * Mes calendario en Guatemala desplazado `offset` meses de hoy (0 = este mes, -1 = anterior).
 * Este mes termina hoy; los demás, su último día.
 */
export function monthRangeInGuatemala(offset: number): { start: string; end: string } {
  const today = todayInGuatemala()
  const [y, m] = today.split('-').map(Number)
  const first = new Date(Date.UTC(y, m - 1 + offset, 1))
  const last = new Date(Date.UTC(y, m + offset, 0))
  const start = first.toISOString().slice(0, 10)
  const end = last.toISOString().slice(0, 10)
  return { start, end: offset === 0 && today < end ? today : end }
}

/** Instantes ISO (con zona) que abarcan los días `start`..`end` de Guatemala. */
export function guatemalaRangeBounds(start: string, end: string): { from: string; to: string } {
  return { from: guatemalaDayRange(start).from, to: guatemalaDayRange(end).to }
}

const DIAS = ['do', 'lu', 'ma', 'mi', 'ju', 'vi', 'sá']

/** "mi 9 dic" a partir de 'YYYY-MM-DD'. */
export function formatDayShort(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  if (!y || !m || !d) return '—'
  return `${DIAS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} ${MESES[m - 1]}`
}

/** "1 – 10 dic 2026" (o con ambos meses si cambian) a partir de dos días 'YYYY-MM-DD'. */
export function formatDayRange(start: string, end: string): string {
  const [sy, sm, sd] = start.split('-').map(Number)
  const [ey, em, ed] = end.split('-').map(Number)
  if (!sy || !ey) return '—'
  if (start === end) return `${ed} ${MESES[em - 1]} ${ey}`
  if (sy === ey && sm === em) return `${sd} – ${ed} ${MESES[em - 1]} ${ey}`
  if (sy === ey) return `${sd} ${MESES[sm - 1]} – ${ed} ${MESES[em - 1]} ${ey}`
  return `${sd} ${MESES[sm - 1]} ${sy} – ${ed} ${MESES[em - 1]} ${ey}`
}

/** Porcentaje ya en escala 0–100: "47.0 %". */
export function formatPercent(value: number, decimals = 1): string {
  return Number.isFinite(value) ? `${value.toFixed(decimals)} %` : '—'
}

/** Moneda sin centavos para ejes y etiquetas compactas: "Q 3,420". */
export function formatGTQCompact(n: number): string {
  if (!Number.isFinite(n)) return '—'
  return `${n < 0 ? '-' : ''}Q ${Math.round(Math.abs(n)).toLocaleString('en-US')}`
}

const longDate = new Intl.DateTimeFormat('es-GT', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

/** Hoy en texto largo: "Jueves 10 de diciembre de 2026" (America/Guatemala). */
export function formatTodayLong(): string {
  return longDate.format(new Date()).replace(/^./, (c) => c.toUpperCase())
}
