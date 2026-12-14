import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react'
import { CommandPalette } from './command-palette'

type PaletteValue = { open: boolean; setOpen: (open: boolean) => void }
const PaletteContext = createContext<PaletteValue | null>(null)

export function useSearchPalette(): PaletteValue {
  const ctx = use(PaletteContext)
  if (!ctx) throw new Error('useSearchPalette debe usarse dentro de SearchPaletteProvider')
  return ctx
}

/** Monta la paleta y el atajo global ⌘K / Ctrl+K. */
export function SearchPaletteProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  const value = useMemo(() => ({ open, setOpen }), [open])
  return (
    <PaletteContext value={value}>
      {children}
      <CommandPalette open={open} onOpenChange={setOpen} />
    </PaletteContext>
  )
}
