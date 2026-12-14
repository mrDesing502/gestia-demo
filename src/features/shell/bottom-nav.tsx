import { MenuIcon } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { useNavItems } from './use-nav-items'

const linkClass =
  'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sidebar-ring'

/** Navegación inferior del celular: hasta 4 destinos y «Más», que abre la barra lateral completa. */
export function BottomNav({ onMore }: { onMore: () => void }) {
  const items = useNavItems()
  const visible = items.length > 5 ? items.slice(0, 4) : items.slice(0, 5)
  const needsMore = items.length > 5
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-20 flex border-t border-sidebar-border bg-sidebar pb-[env(safe-area-inset-bottom)] text-sidebar-foreground lg:hidden"
    >
      {visible.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          className={({ isActive }) => cn(linkClass, isActive ? 'font-medium text-sidebar-accent-foreground' : 'hover:text-sidebar-accent-foreground')}
        >
          <item.icon className="size-5" aria-hidden="true" />
          <span className="max-w-full truncate">{item.label}</span>
        </NavLink>
      ))}
      {needsMore ? (
        <button type="button" onClick={onMore} className={cn(linkClass, 'hover:text-sidebar-accent-foreground')}>
          <MenuIcon className="size-5" aria-hidden="true" />
          Más
        </button>
      ) : null}
    </nav>
  )
}
