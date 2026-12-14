import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DemoError, getDb, run, selectRows, updateRow } from '@/demo'
import { isRole, type Role } from '@/config/roles'
import type { ModulesState } from '@/config/modules'

export type Member = { membershipId: string; userId: string; role: Role; fullName: string | null; joinedAt: string }
export type PendingInvitation = { id: string; email: string; role: Role; createdAt: string; expiresAt: string | null }

const membersKey = (orgId: string) => ['members', orgId] as const
const invitationsKey = (orgId: string) => ['invitations', orgId] as const

/** Las altas, bajas y cambios de personas no existen en la demo. */
function notAvailable(): never {
  throw new DemoError('No disponible en la demo')
}

export function useMembersQuery(orgId: string) {
  return useQuery({
    queryKey: membersKey(orgId),
    queryFn: (): Promise<Member[]> =>
      run(() => {
        const names = new Map(getDb().profiles.map((p) => [p.id, p.full_name]))
        return selectRows('memberships')
          .toSorted((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0))
          .flatMap((r) =>
            isRole(r.role)
              ? [{ membershipId: r.id, userId: r.user_id, role: r.role, fullName: names.get(r.user_id) || null, joinedAt: r.created_at }]
              : [],
          )
      }),
  })
}

export function useInvitationsQuery(orgId: string) {
  return useQuery({
    queryKey: invitationsKey(orgId),
    queryFn: (): Promise<PendingInvitation[]> =>
      run(() =>
        selectRows('invitations')
          .filter((r) => r.accepted_at === null)
          .toSorted((a, b) => (a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0))
          .flatMap((r) =>
            isRole(r.role) ? [{ id: r.id, email: r.email, role: r.role, createdAt: r.created_at, expiresAt: r.expires_at }] : [],
          ),
      ),
  })
}

/** Mutaciones de Ajustes; cada una refresca lo que cambia. El negocio activo se lee del estado local, así que se actualiza solo. */
export function useSettingsMutations(orgId: string) {
  const queryClient = useQueryClient()
  const refreshMembers = () => queryClient.invalidateQueries({ queryKey: membersKey(orgId) })
  const refreshInvitations = () => queryClient.invalidateQueries({ queryKey: invitationsKey(orgId) })

  const updateOrganization = useMutation({
    mutationFn: (values: { name: string; businessType: string }) =>
      run(() => void updateRow('organizations', orgId, { name: values.name.trim(), business_type: values.businessType.trim() })),
  })

  const updateModules = useMutation({
    mutationFn: (modules: ModulesState) => run(() => void updateRow('organizations', orgId, { modules })),
  })

  const changeRole = useMutation({
    mutationFn: (_v: { membershipId: string; role: Role }) => run(notAvailable),
    onSuccess: refreshMembers,
  })

  const removeMember = useMutation({
    mutationFn: (_membershipId: string) => run(notAvailable),
    onSuccess: refreshMembers,
  })

  const inviteMember = useMutation({
    mutationFn: (_v: { email: string; role: 'admin' | 'staff' }): Promise<string> => run(notAvailable),
    onSuccess: refreshInvitations,
  })

  const cancelInvitation = useMutation({
    mutationFn: (_id: string) => run(notAvailable),
    onSuccess: refreshInvitations,
  })

  const transferOwnership = useMutation({
    mutationFn: (_newOwnerId: string) => run(notAvailable),
    onSuccess: refreshMembers,
  })

  return { updateOrganization, updateModules, changeRole, removeMember, inviteMember, cancelInvitation, transferOwnership }
}
