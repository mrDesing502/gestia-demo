import { monthRangeInGuatemala, todayInGuatemala } from '@/lib/format'

export const PERIODS = ['mes', 'anterior', 'rango'] as const
export type PeriodKind = (typeof PERIODS)[number]
export const PERIOD_LABELS: Record<PeriodKind, string> = { mes: 'Este mes', anterior: 'Mes anterior', rango: 'Rango' }

export type Period = { kind: PeriodKind; start: string; end: string }

const DATE = /^\d{4}-\d{2}-\d{2}$/
const MAX_RANGE_DAYS = 366

export function isPeriodKind(v: string | null): v is PeriodKind {
  return PERIODS.some((p) => p === v)
}

/** Lee el periodo de la URL (`periodo`, `desde`, `hasta`); un rango inválido cae a «este mes». */
export function readPeriod(params: URLSearchParams): Period {
  const kind = params.get('periodo')
  if (kind === 'anterior') return { kind, ...monthRangeInGuatemala(-1) }
  if (kind === 'rango') {
    const start = params.get('desde') ?? ''
    const end = params.get('hasta') ?? ''
    if (DATE.test(start) && DATE.test(end) && start <= end && end <= todayInGuatemala() && rangeDays(start, end) <= MAX_RANGE_DAYS) {
      return { kind, start, end }
    }
  }
  return { kind: 'mes', ...monthRangeInGuatemala(0) }
}

export function rangeDays(start: string, end: string): number {
  return Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000) + 1
}
