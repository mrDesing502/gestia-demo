import type { RowOf, TableName, Tables } from './schema'
import { buildSeed } from './seed'
import { nowIso } from './util'

export { newId, now, nowIso, setClock } from './util'

/** Clave de `localStorage` donde se guarda todo el estado de la demo. */
export const STORE_KEY = 'gestia-demo:v1'
/** Versión del esquema guardado: si cambia, el estado se resiembra solo. */
export const STORE_VERSION = 1

export type DemoDb = Tables

type Saved = { version: number; savedAt: string; db: DemoDb }

/** Por qué se resembró al cargar (para avisar con un toast); null si se cargó bien o no había nada. */
export type LoadNotice = 'corrupt' | 'version' | null

/** Almacén real si existe; en memoria si no (tests, navegación privada sin acceso). */
function createMemoryStorage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  const map = new Map<string, string>()
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  }
}

const memory = createMemoryStorage()

export function storage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      // Algunos navegadores lanzan al acceder; se prueba una vez.
      window.localStorage.getItem(STORE_KEY)
      return window.localStorage
    }
  } catch {
    // sin acceso: se usa la memoria
  }
  return memory
}

let state: DemoDb | null = null
let notice: LoadNotice = null
const listeners = new Set<() => void>()
let version = 0

function isValid(x: unknown): x is Saved {
  if (typeof x !== 'object' || x === null) return false
  const s = x as Partial<Saved>
  if (typeof s.version !== 'number' || typeof s.db !== 'object' || s.db === null) return false
  const db = s.db as Record<string, unknown>
  const required: TableName[] = ['organizations', 'memberships', 'products', 'sales', 'stock_levels', 'audit_log']
  return required.every((t) => Array.isArray(db[t]))
}

function persist(db: DemoDb): void {
  try {
    const saved: Saved = { version: STORE_VERSION, savedAt: nowIso(), db }
    storage().setItem(STORE_KEY, JSON.stringify(saved))
  } catch {
    // Cuota llena: la demo sigue funcionando en memoria.
  }
}

function load(): DemoDb {
  const raw = storage().getItem(STORE_KEY)
  if (raw !== null) {
    try {
      const parsed: unknown = JSON.parse(raw)
      if (!isValid(parsed)) {
        notice = 'corrupt'
      } else if (parsed.version !== STORE_VERSION) {
        notice = 'version'
      } else {
        return parsed.db
      }
    } catch {
      notice = 'corrupt'
    }
  }
  const fresh = buildSeed()
  persist(fresh)
  return fresh
}

function emit(): void {
  version++
  for (const l of listeners) l()
}

/** Estado actual (solo lectura: para cambiarlo usa `transact`). Se carga la primera vez que se pide. */
export function getDb(): DemoDb {
  state ??= load()
  return state
}

/**
 * Ejecuta `fn` sobre una copia del estado; si termina bien la copia pasa a ser el estado y se guarda, y si lanza
 * un error no cambia nada (como una transacción).
 */
export function transact<T>(fn: (db: DemoDb) => T): T {
  const draft = structuredClone(getDb())
  const result = fn(draft)
  state = draft
  persist(draft)
  emit()
  return result
}

/** Borra los datos guardados y vuelve a sembrar el negocio de ejemplo. */
export function reset(): void {
  notice = null
  const fresh = buildSeed()
  state = fresh
  persist(fresh)
  emit()
}

/** Descarta la copia en memoria para que la próxima lectura vuelva a leer el almacenamiento (tests). */
export function reload(): void {
  notice = null
  state = null
  emit()
}

/** Aviso de por qué se resembró al cargar; se consume al leerlo. */
export function takeLoadNotice(): LoadNotice {
  getDb()
  const n = notice
  notice = null
  return n
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Número que cambia con cada mutación (para `useSyncExternalStore`). */
export function getVersion(): number {
  return version
}

export function table<T extends TableName>(name: T): RowOf<T>[] {
  return getDb()[name] as RowOf<T>[]
}

// --- Latencia simulada -------------------------------------------------------------------------------------

type LatencyConfig = { enabled: boolean; min: number; max: number }
const latencyConfig: LatencyConfig = { enabled: !isTestRun(), min: 150, max: 300 }

function isTestRun(): boolean {
  try {
    return import.meta.env?.MODE === 'test'
  } catch {
    return false
  }
}

/** Activa o desactiva la latencia (y opcionalmente cambia el rango en ms). */
export function configureLatency(opts: Partial<LatencyConfig>): void {
  Object.assign(latencyConfig, opts)
}

/** Espera entre 150 y 300 ms para que se vean los estados de carga; no espera nada si está desactivada. */
export function latency(): Promise<void> {
  if (!latencyConfig.enabled) return Promise.resolve()
  const ms = latencyConfig.min + Math.random() * (latencyConfig.max - latencyConfig.min)
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Aplica la latencia y luego ejecuta `fn` (para usar en los `queryFn` / `mutationFn`). */
export async function withLatency<T>(fn: () => T): Promise<T> {
  await latency()
  return fn()
}
