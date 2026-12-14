/** Ayudas para armar las consultas de las pantallas sobre las filas del estado local. */
import { latency } from './store'

/** Espera la latencia simulada y ejecuta la lectura o escritura. */
export async function run<T>(fn: () => T): Promise<T> {
  await latency()
  return fn()
}

/** Compara textos en español sin distinguir mayúsculas. */
export function byText(a: string | null | undefined, b: string | null | undefined): number {
  return (a ?? '').localeCompare(b ?? '', 'es', { sensitivity: 'base' })
}

/** true si alguno de los textos contiene el término (sin distinguir mayúsculas). */
export function includesTerm(term: string, ...fields: Array<string | null | undefined>): boolean {
  const t = term.trim().toLowerCase()
  if (!t) return true
  return fields.some((f) => (f ?? '').toLowerCase().includes(t))
}

/** Recorte de una página: filas [from, from + size). */
export function slicePage<T>(rows: T[], from: number, size: number): T[] {
  return rows.slice(from, from + size)
}

/** Compara fechas ISO (más reciente primero). */
export function newestFirst(a: string, b: string): number {
  return a < b ? 1 : a > b ? -1 : 0
}
