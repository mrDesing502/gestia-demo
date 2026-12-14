import { useMemo } from 'react'
import type { Role } from '@/config/roles'
import { useDemoSession } from '@/demo'
import type { OrganizationRow } from '@/demo/schema'

export type BusinessMembership = {
  membershipId: string
  role: Role
  org: OrganizationRow
  joinedAt: string
}

/** Negocio ficticio y rol con el que se está probando la demo. Si todavía no se eligió rol, entra como dueño. */
export function useActiveBusiness(): BusinessMembership {
  const { organization, role, member } = useDemoSession()
  return useMemo(
    () => ({
      membershipId: member?.id ?? '',
      role: role ?? 'owner',
      org: organization,
      joinedAt: member?.created_at ?? organization.created_at,
    }),
    [organization, role, member],
  )
}
