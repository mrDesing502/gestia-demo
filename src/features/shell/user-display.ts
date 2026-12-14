import type { DemoUser } from '@/features/auth/auth-context'

export function userDisplayName(user: DemoUser): string {
  return user.fullName?.trim() || user.email
}
