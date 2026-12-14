import { ChevronsUpDownIcon, MonitorIcon, MoonIcon, SunIcon } from 'lucide-react'
import { isTheme, useTheme } from '@/components/theme-context'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ROLE_LABELS } from '@/config/roles'
import { useAuth } from '@/features/auth/auth-context'
import { useActiveBusiness } from '@/features/business/business-context'
import { userDisplayName } from './user-display'

export function UserMenu() {
  const { user } = useAuth()
  const { role } = useActiveBusiness()
  const { theme, setTheme } = useTheme()
  if (!user) return null
  const name = userDisplayName(user)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Menú de ${name}`}
        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-sidebar-foreground outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring"
      >
        <Avatar size="sm">
          <AvatarFallback>{name.charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-medium text-sidebar-accent-foreground">{name}</span>
          <span className="truncate text-xs">{ROLE_LABELS[role]}</span>
        </span>
        <ChevronsUpDownIcon className="size-4" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Tema</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={theme} onValueChange={(v) => isTheme(v) && setTheme(v)}>
            <DropdownMenuRadioItem value="light">
              <SunIcon aria-hidden="true" />
              Claro
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark">
              <MoonIcon aria-hidden="true" />
              Oscuro
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="system">
              <MonitorIcon aria-hidden="true" />
              Sistema
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
