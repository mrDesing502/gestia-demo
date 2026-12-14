export type Role = 'owner' | 'admin' | 'staff'

export const ROLE_LABELS: Record<Role, string> = { owner: 'Dueño', admin: 'Admin', staff: 'Staff' }

export function isRole(value: string): value is Role {
  return value === 'owner' || value === 'admin' || value === 'staff'
}

export function canManage(role: Role | undefined): boolean {
  return role === 'owner' || role === 'admin'
}
