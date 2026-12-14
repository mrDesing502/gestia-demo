import { CircleCheckIcon, ClockIcon } from 'lucide-react'
import { RoleBadge } from '@/components/role-badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useAuth } from '@/features/auth/auth-context'
import { useActiveBusiness } from '@/features/business/business-context'
import { notAvailableInDemo } from '@/lib/demo-notice'
import { formatDate } from '@/lib/format'
import type { Member, PendingInvitation } from './settings-queries'

type Props = { members: Member[]; invitations: PendingInvitation[] }

export function MembersTable({ members, invitations }: Props) {
  const { role: myRole } = useActiveBusiness()
  const { user } = useAuth()
  const isOwner = myRole === 'owner'

  return (
    <>
      <Table aria-label="Miembros del negocio">
        <TableHeader>
          <TableRow>
            <TableHead>Persona</TableHead>
            <TableHead>Rol</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.map((m) => {
            const isMe = m.userId === user?.id
            const name = m.fullName ?? 'Sin nombre'
            return (
              <TableRow key={m.membershipId}>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <Avatar size="sm">
                      <AvatarFallback>{name.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                      <span className="font-medium">
                        {name} {isMe ? <span className="font-normal text-muted-foreground">(tú)</span> : null}
                      </span>
                      <span className="text-xs text-muted-foreground">Desde {formatDate(m.joinedAt)}</span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  {isOwner && m.role !== 'owner' ? (
                    <Select
                      value={m.role}
                      onValueChange={notAvailableInDemo}
                    >
                      <SelectTrigger aria-label={`Rol de ${name}`} size="sm" className="w-28">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="staff">Staff</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  ) : (
                    <RoleBadge role={m.role} />
                  )}
                </TableCell>
                <TableCell>
                  <Badge className="bg-success-subtle text-success">
                    <CircleCheckIcon aria-hidden="true" />
                    Activo
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  {isOwner && m.role !== 'owner' ? (
                    <Button variant="ghost" size="sm" className="text-destructive" onClick={notAvailableInDemo}>
                      Quitar<span className="sr-only"> a {name}</span>
                    </Button>
                  ) : (
                    <span className="text-muted-foreground" aria-hidden="true">
                      —
                    </span>
                  )}
                </TableCell>
              </TableRow>
            )
          })}
          {invitations.map((inv) => {
            const expired = inv.expiresAt !== null && new Date(inv.expiresAt) <= new Date()
            return (
              <TableRow key={inv.id}>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <Avatar size="sm">
                      <AvatarFallback>{inv.email.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                      <span className="font-medium">{inv.email}</span>
                      <span className="text-xs text-muted-foreground">
                        Invitado el {formatDate(inv.createdAt)}
                        {inv.expiresAt ? ` · vence ${formatDate(inv.expiresAt)}` : ''}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <RoleBadge role={inv.role} />
                </TableCell>
                <TableCell>
                  <Badge className="bg-warning-subtle text-warning">
                    <ClockIcon aria-hidden="true" />
                    {expired ? 'Vencida' : 'Pendiente'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive"
                    onClick={notAvailableInDemo}
                  >
                    Cancelar<span className="sr-only"> invitación de {inv.email}</span>
                  </Button>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>

    </>
  )
}
