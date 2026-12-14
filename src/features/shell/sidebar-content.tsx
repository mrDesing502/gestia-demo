import { NavLink } from 'react-router-dom'
import { Logo } from '@/components/logo'
import { SearchTrigger } from '@/features/search/search-trigger'
import { cn } from '@/lib/utils'
import { BusinessSwitcher } from './business-switcher'
import { useNavItems } from './use-nav-items'
import { ThemeToggle } from '@/components/theme-toggle'
import { UserMenu } from './user-menu'

/** Contenido de la barra lateral; se reutiliza en escritorio y en la hoja del celular. */
export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const items = useNavItems()
  return (
    <div className="flex h-full flex-col gap-4 bg-sidebar p-3 text-sidebar-foreground">
      <Logo onDark className="px-1.5 pt-0.5" />
      <BusinessSwitcher />
      <SearchTrigger />
      <nav aria-label="Módulos" className="flex flex-1 flex-col gap-0.5 overflow-y-auto">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 rounded-md px-2 py-2 text-sm outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring lg:py-1.5',
                isActive && 'bg-sidebar-accent font-medium text-sidebar-accent-foreground',
              )
            }
          >
            <item.icon className="size-4" aria-hidden="true" />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="flex items-center gap-1 border-t border-sidebar-border pt-3">
        <div className="min-w-0 flex-1">
          <UserMenu />
        </div>
        <ThemeToggle className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground" />
      </div>
    </div>
  )
}
