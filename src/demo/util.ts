/** Utilidades comunes de la capa de datos: ids, reloj y redondeo. */

export function newId(): string {
  return crypto.randomUUID()
}

let clock: (() => Date) | null = null

/** Fija un reloj falso (tests); `null` vuelve al reloj real. */
export function setClock(fn: (() => Date) | null): void {
  clock = fn
}

export function getClock(): (() => Date) | null {
  return clock
}

export function now(): Date {
  return clock ? clock() : new Date()
}

export function nowIso(): string {
  return now().toISOString()
}

/** Redondea a 2 decimales (dinero). */
export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

/** Redondea a 3 decimales (cantidades). */
export function round3(n: number): number {
  return Math.round((n + Number.EPSILON) * 1000) / 1000
}

/** true si el número tiene como máximo `decimals` decimales. */
export function hasMaxDecimals(n: number, decimals: number): boolean {
  const f = 10 ** decimals
  return Math.abs(n * f - Math.round(n * f)) < 1e-7
}

export function btrim(s: string | null | undefined): string {
  return (s ?? '').trim()
}

/** Texto recortado o null si queda vacío. */
export function nullIfBlank(s: string | null | undefined): string | null {
  const t = btrim(s)
  return t === '' ? null : t
}
