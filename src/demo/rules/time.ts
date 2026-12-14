/** Fechas en la zona horaria del negocio (el valor por defecto es America/Guatemala). */

const FALLBACK_TZ = 'America/Guatemala'

export function validTimezone(tz: string | null | undefined): string {
  if (!tz) return FALLBACK_TZ
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return tz
  } catch {
    return FALLBACK_TZ
  }
}

type Parts = { year: number; month: number; day: number; hour: number; minute: number; second: number }

export function partsInTz(date: Date, tz: string): Parts {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hourCycle: 'h23',
  })
  const p: Record<string, number> = {}
  for (const { type, value } of fmt.formatToParts(date)) if (type !== 'literal') p[type] = Number(value)
  return { year: p.year, month: p.month, day: p.day, hour: p.hour, minute: p.minute, second: p.second }
}

/** Diferencia (ms) entre la hora local de la zona y UTC en ese instante. */
function offsetMs(date: Date, tz: string): number {
  const p = partsInTz(date, tz)
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  return asUtc - Math.floor(date.getTime() / 1000) * 1000
}

/** Instante UTC que corresponde a una hora local de la zona. */
export function zonedTimeToUtc(year: number, month: number, day: number, tz: string): Date {
  const guess = Date.UTC(year, month - 1, day)
  let utc = guess - offsetMs(new Date(guess), tz)
  utc = guess - offsetMs(new Date(utc), tz)
  return new Date(utc)
}

/** Inicio (00:00 local) del día de `date` en la zona. */
export function startOfDay(date: Date, tz: string): Date {
  const p = partsInTz(date, tz)
  return zonedTimeToUtc(p.year, p.month, p.day, tz)
}

/** Inicio (día 1, 00:00 local) del mes de `date` en la zona. */
export function startOfMonth(date: Date, tz: string): Date {
  const p = partsInTz(date, tz)
  return zonedTimeToUtc(p.year, p.month, 1, tz)
}

/** 'YYYY-MM-DD' del día local de la zona. */
export function dayKey(date: Date, tz: string): string {
  const p = partsInTz(date, tz)
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`
}

/** 'YYYY-MM-DDTHH:MM:SS' en hora local de la zona (sin zona), o null. */
export function localIso(iso: string | null, tz: string): string | null {
  if (!iso) return null
  const p = partsInTz(new Date(iso), tz)
  const z = (n: number) => String(n).padStart(2, '0')
  return `${p.year}-${z(p.month)}-${z(p.day)}T${z(p.hour)}:${z(p.minute)}:${z(p.second)}`
}
