import { createContext, use } from 'react'

export type Theme = 'light' | 'dark' | 'system'
export type ThemeContextValue = { theme: Theme; setTheme: (theme: Theme) => void }

export const THEME_STORAGE_KEY = 'gestia.theme'
export const ThemeContext = createContext<ThemeContextValue | null>(null)

export function useTheme(): ThemeContextValue {
  const ctx = use(ThemeContext)
  if (!ctx) throw new Error('useTheme debe usarse dentro de ThemeProvider')
  return ctx
}

export function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark' || value === 'system'
}

/** Aplica la clase `.dark` en <html> según la preferencia (o el sistema). */
export function applyTheme(theme: Theme) {
  const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
}
