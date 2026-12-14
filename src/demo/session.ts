import { useSyncExternalStore } from 'react'
import type { MembershipRow, OrganizationRow, ProfileRow, Role } from './schema'
import { getDb, storage, subscribe as subscribeStore } from './store'

/** Clave de `localStorage` con el rol elegido (no se borra al restablecer los datos). */
export const SESSION_KEY = 'gestia-demo:session'

export const ROLES: readonly Role[] = ['owner', 'admin', 'staff']

function isRole(v: unknown): v is Role {
  return v === 'owner' || v === 'admin' || v === 'staff'
}

const listeners = new Set<() => void>()
let cached: Role | null | undefined

/** Rol elegido, o null si todavía no se eligió. */
export function getRole(): Role | null {
  if (cached !== undefined) return cached
  let value: Role | null = null
  try {
    const raw = storage().getItem(SESSION_KEY)
    const parsed: unknown = raw === null ? null : JSON.parse(raw)
    const role = typeof parsed === 'object' && parsed !== null ? (parsed as { role?: unknown }).role : null
    value = isRole(role) ? role : null
  } catch {
    value = null
  }
  cached = value
  return value
}

export function setRole(role: Role): void {
  cached = role
  try {
    storage().setItem(SESSION_KEY, JSON.stringify({ role }))
  } catch {
    // sin almacenamiento: el rol vale solo en esta pestaña
  }
  for (const l of listeners) l()
}

/** Sale de la demo: vuelve a pedir el rol. */
export function clearRole(): void {
  cached = null
  try {
    storage().removeItem(SESSION_KEY)
  } catch {
    // nada que borrar
  }
  for (const l of listeners) l()
}

function subscribeSession(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export type DemoSession = {
  role: Role | null
  /** Miembro ficticio que actúa con ese rol (null si no hay rol). */
  member: (MembershipRow & { profile: ProfileRow | null }) | null
  userId: string | null
  organization: OrganizationRow
  orgId: string
}

/** Sesión actual leída del estado: rol elegido, su miembro y el negocio. */
export function getSession(): DemoSession {
  const db = getDb()
  const organization = db.organizations[0]
  const role = getRole()
  const membership = role ? db.memberships.find((m) => m.organization_id === organization.id && m.role === role) : undefined
  const profile = membership ? (db.profiles.find((p) => p.id === membership.user_id) ?? null) : null
  return {
    role,
    member: membership ? { ...membership, profile } : null,
    userId: membership?.user_id ?? null,
    organization,
    orgId: organization.id,
  }
}

export type UseDemoSession = DemoSession & {
  setRole: (role: Role) => void
  clearRole: () => void
}

// Instantánea estable: solo cambia cuando cambia el rol o el estado.
let snapshot: { key: string; value: UseDemoSession } | null = null

function getSnapshot(): UseDemoSession {
  const s = getSession()
  const key = `${s.role}|${s.organization.updated_at}|${s.organization.id}|${s.member?.profile?.full_name ?? ''}`
  if (snapshot?.key !== key) snapshot = { key, value: { ...s, setRole, clearRole } }
  return snapshot.value
}

function subscribe(listener: () => void): () => void {
  const a = subscribeSession(listener)
  const b = subscribeStore(listener)
  return () => {
    a()
    b()
  }
}

/** Rol actual y sus datos; se actualiza al cambiar de rol o de negocio. */
export function useDemoSession(): UseDemoSession {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

/** Solo para tests: olvida el rol en memoria. */
export function resetSessionCache(): void {
  cached = undefined
  snapshot = null
}
