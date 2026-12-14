import { useMemo } from 'react'
import { useDemoSession } from '@/demo'

/** Persona ficticia que actúa en la demo según el rol elegido. */
export type DemoUser = { id: string; email: string; fullName: string | null }

export type AuthContextValue = { user: DemoUser | null }

/** Usuario ficticio del rol actual (null si todavía no hay rol). */
export function useAuth(): AuthContextValue {
  const { userId, member } = useDemoSession()
  const fullName = member?.profile?.full_name ?? null
  return useMemo(
    () => ({ user: userId ? { id: userId, email: 'demo@gestia.app', fullName } : null }),
    [userId, fullName],
  )
}
