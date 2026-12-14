/** Capa de datos local de la demo: estado en memoria con copia en el navegador, reglas de negocio y sesión por rol. */
export * from './schema'
export {
  getDb,
  transact,
  reset,
  reload,
  subscribe,
  getVersion,
  table,
  takeLoadNotice,
  latency,
  withLatency,
  configureLatency,
  STORE_KEY,
  STORE_VERSION,
} from './store'
export type { DemoDb, LoadNotice } from './store'
export { newId, now, setClock, round2, round3 } from './util'
export { useDemoSession, getSession, getRole, setRole, clearRole, ROLES, SESSION_KEY } from './session'
export type { DemoSession, UseDemoSession } from './session'
export { buildSeed, SEED_DAYS } from './seed'
export * from './rules'
export { run, byText, includesTerm, slicePage, newestFirst } from './query'
