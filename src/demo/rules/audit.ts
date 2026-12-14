import type { Json, RowOf, TableName } from '../schema'
import { AUDITED_TABLES } from '../schema'
import type { DemoDb } from '../store'
import { newId, nowIso } from '../util'
import type { Actor } from './context'

type Row = { id?: string; organization_id?: string }

const AUDITED = new Set<TableName>(AUDITED_TABLES)

/**
 * Registra una mutación en la bitácora (solo las tablas auditadas). Guarda la fila completa:
 * `{ new }` al crear, `{ old, new }` al editar y `{ old }` al borrar.
 */
export function logAudit<T extends TableName>(
  db: DemoDb,
  actor: Pick<Actor, 'userId' | 'orgId'>,
  action: 'insert' | 'update' | 'delete',
  tableName: T,
  oldRow: RowOf<T> | null,
  newRow: RowOf<T> | null,
): void {
  if (!AUDITED.has(tableName)) return
  const row = (newRow ?? oldRow) as Row | null
  const diff: Json =
    action === 'insert'
      ? { new: newRow as unknown as Json }
      : action === 'update'
        ? { old: oldRow as unknown as Json, new: newRow as unknown as Json }
        : { old: oldRow as unknown as Json }
  db.audit_log.push({
    id: newId(),
    organization_id: row?.organization_id ?? actor.orgId,
    user_id: actor.userId,
    action,
    table_name: tableName,
    record_id: row?.id ?? null,
    diff: structuredClone(diff),
    created_at: nowIso(),
  })
}

/** Aplica un cambio a una fila, actualiza `updated_at` si existe y deja constancia en la bitácora. */
export function updateAudited<T extends TableName>(
  db: DemoDb,
  actor: Actor,
  tableName: T,
  row: RowOf<T>,
  patch: Partial<RowOf<T>>,
): void {
  const before = structuredClone(row)
  Object.assign(row, patch)
  if ('updated_at' in row) (row as { updated_at: string }).updated_at = nowIso()
  logAudit(db, actor, 'update', tableName, before, row)
}

/** Inserta una fila y deja constancia en la bitácora. */
export function insertAudited<T extends TableName>(db: DemoDb, actor: Actor, tableName: T, row: RowOf<T>): RowOf<T> {
  ;(db[tableName] as RowOf<T>[]).push(row)
  logAudit(db, actor, 'insert', tableName, null, row)
  return row
}

/** Borra una fila (por id) y deja constancia en la bitácora. */
export function deleteAudited<T extends TableName>(db: DemoDb, actor: Actor, tableName: T, row: RowOf<T>): void {
  const list = db[tableName] as RowOf<T>[]
  const i = list.indexOf(row)
  if (i >= 0) list.splice(i, 1)
  logAudit(db, actor, 'delete', tableName, row, null)
}
