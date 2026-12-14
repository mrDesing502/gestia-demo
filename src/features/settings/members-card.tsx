import { FormAlert } from '@/components/form-alert'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useActiveBusiness } from '@/features/business/business-context'
import { errorMessage } from '@/lib/errors'
import { InviteForm } from './invite-form'
import { MembersTable } from './members-table'
import { useInvitationsQuery, useMembersQuery } from './settings-queries'

export function MembersCard() {
  const { org } = useActiveBusiness()
  const members = useMembersQuery(org.id)
  const invitations = useInvitationsQuery(org.id)
  const error = members.error ?? invitations.error

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold">Miembros</CardTitle>
        <CardDescription>
          {members.data ? `${members.data.length} ${members.data.length === 1 ? 'persona' : 'personas'} · ` : ''}el staff no ve montos ni finanzas.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <InviteForm />
        {error ? <FormAlert message={`No pudimos cargar los miembros. ${errorMessage(error)}`} /> : null}
        {members.isPending || invitations.isPending ? (
          <div className="flex flex-col gap-2" role="status" aria-label="Cargando miembros">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : members.data ? (
          <MembersTable members={members.data} invitations={invitations.data ?? []} />
        ) : null}
      </CardContent>
    </Card>
  )
}
