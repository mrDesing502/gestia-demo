import { getRole } from '../session'
import type { DemoDb } from '../store'
import type { Role } from '../schema'
import { fail } from './errors'

/** Quién actúa: el rol elegido en la demo, su usuario ficticio y el negocio. */
export type Actor = { userId: string; role: Role; orgId: string }

/** Actor actual; falla con «No autenticado» si no se eligió rol. */
export function currentActor(db: DemoDb): Actor {
  const role = getRole()
  const org = db.organizations[0]
  const membership = role ? db.memberships.find((m) => m.organization_id === org.id && m.role === role) : undefined
  if (!role || !membership) fail('No autenticado')
  return { userId: membership.user_id, role, orgId: org.id }
}

/** `is_member(org)`: el actor pertenece al negocio indicado. */
export function isMember(actor: Actor, orgId: string): boolean {
  return actor.orgId === orgId
}

export function requireMember(actor: Actor, orgId: string, message = 'Sin permisos en esta organización'): void {
  if (!isMember(actor, orgId)) fail(message)
}
