import { MoonIcon, SunIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useTheme } from './theme-context'

function isDarkNow() {
  return document.documentElement.classList.contains('dark')
}

/** Alterna claro ↔ oscuro con un clic; la opción «Sistema» sigue en el menú de usuario. */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme()
  const [dark, setDark] = useState(isDarkNow)

  // Sigue la clase real de <html> (cambia con el tema elegido o con el del sistema).
  useEffect(() => {
    setDark(isDarkNow())
    const observer = new MutationObserver(() => setDark(isDarkNow()))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [theme])

  const label = dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      className={cn('shrink-0', className)}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
    >
      {dark ? <SunIcon aria-hidden="true" /> : <MoonIcon aria-hidden="true" />}
    </Button>
  )
}
