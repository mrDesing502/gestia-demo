import { SearchIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSearchPalette } from './search-palette-context'

/** Botón que abre la paleta ⌘K. `compact` muestra solo el icono (cabecera del celular). */
export function SearchTrigger({ compact = false, className }: { compact?: boolean; className?: string }) {
  const { setOpen } = useSearchPalette()
  const isMac = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.userAgent)
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label="Buscar"
      aria-keyshortcuts="Control+K Meta+K"
      className={cn(
        'flex items-center gap-2 rounded-md text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring',
        compact ? 'size-10 justify-center' : 'w-full border border-sidebar-border px-2 py-1.5 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
        className,
      )}
    >
      <SearchIcon className="size-4" aria-hidden="true" />
      {compact ? null : (
        <>
          <span className="flex-1 text-left">Buscar</span>
          <kbd className="rounded border border-sidebar-border px-1 text-xs">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
        </>
      )}
    </button>
  )
}
