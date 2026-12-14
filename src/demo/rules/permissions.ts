import type { Role } from '../schema'
import { fail } from './errors'

/**
 * Matriz de permisos: qué roles pueden hacer cada acción. Es la misma que aplica el negocio real:
 * - Staff solo lee (catálogo, clientes, notas, bodegas, existencias, proveedores, promociones, despacho y dashboard
 *   operativo sin montos) y puede crear notas de cliente. No ve ventas, compras, finanzas ni recibos.
 * - Admin gestiona todo salvo los módulos activos y la propiedad del negocio.
 * - Dueño hace todo.
 */
const OWNER: Role[] = ['owner']
const MANAGERS: Role[] = ['owner', 'admin']
const EVERYONE: Role[] = ['owner', 'admin', 'staff']

export const PERMISSIONS = {
  // Lectura abierta a cualquier miembro
  'catalog.read': EVERYONE,
  'customers.read': EVERYONE,
  'suppliers.read': EVERYONE,
  'inventory.read': EVERYONE,
  'promotions.read': EVERYONE,
  'dispatch.read': EVERYONE,
  'dashboard.operational': EVERYONE,
  'audit.read': EVERYONE,
  'members.read': EVERYONE,
  // Lectura solo de dueño y admin (montos)
  'sales.read': MANAGERS,
  'purchases.read': MANAGERS,
  'finance.read': MANAGERS,
  'receipt.read': MANAGERS,
  'dashboard.financial': MANAGERS,
  'dashboard.todayTotal': MANAGERS,
  'audit.readMoney': MANAGERS,
  // Escritura de dueño y admin
  'catalog.write': MANAGERS,
  'customers.write': MANAGERS,
  'suppliers.write': MANAGERS,
  'warehouses.write': MANAGERS,
  'promotions.write': MANAGERS,
  'finance.write': MANAGERS,
  'inventory.move': MANAGERS,
  'inventory.setMin': MANAGERS,
  'sales.write': MANAGERS,
  'sales.cancel': MANAGERS,
  'sales.pay': MANAGERS,
  'sales.override': MANAGERS,
  'purchases.write': MANAGERS,
  'purchases.pay': MANAGERS,
  'customerNotes.manage': MANAGERS,
  'settings.business': MANAGERS,
  'members.invite': MANAGERS,
  // Notas de cliente: cualquier miembro puede crearlas
  'customerNotes.create': EVERYONE,
  // Solo el dueño
  'settings.modules': OWNER,
  'ownership.transfer': OWNER,
  'members.manage': OWNER,
  'sales.deleteDraft': OWNER,
  'purchases.deleteDraft': OWNER,
} as const satisfies Record<string, readonly Role[]>

export type Action = keyof typeof PERMISSIONS

/** Mensaje genérico cuando la escritura directa en una tabla no está permitida. */
export const DENIED_MESSAGE = 'No tienes permiso para hacer esto.'

export function can(role: Role | null | undefined, action: Action): boolean {
  if (!role) return false
  return (PERMISSIONS[action] as readonly Role[]).includes(role)
}

/** Lanza si el rol no puede hacer la acción. `message` es el texto exacto que daría el servicio real. */
export function assertCan(role: Role | null | undefined, action: Action, message: string = DENIED_MESSAGE): void {
  if (!can(role, action)) fail(message)
}

/** true para dueño y admin (`has_role(owner, admin)`). */
export function isManager(role: Role | null | undefined): boolean {
  return role === 'owner' || role === 'admin'
}
