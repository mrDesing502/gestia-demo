import type { Json } from '@/demo/schema'

/** Claves de `organizations.modules` (ver migración core del backend). */
export const MODULE_KEYS = [
  'catalogo',
  'inventario',
  'ventas',
  'crm',
  'proveedores',
  'finanzas',
  'promociones',
  'dashboard',
] as const
export type ModuleKey = (typeof MODULE_KEYS)[number]
export type ModulesState = Record<ModuleKey, boolean>

/** Módulos que el usuario puede activar o apagar. Catálogo y dashboard siempre están activos. */
export const OPTIONAL_MODULES: ReadonlyArray<{ key: ModuleKey; label: string; description: string }> = [
  { key: 'ventas', label: 'Ventas y despacho', description: 'Pedidos, cobros y recibos' },
  { key: 'inventario', label: 'Inventario', description: 'Existencias por bodega' },
  { key: 'crm', label: 'Clientes', description: 'Ficha, notas e historial' },
  { key: 'proveedores', label: 'Compras', description: 'Proveedores y órdenes' },
  { key: 'finanzas', label: 'Finanzas', description: 'Ingresos y gastos' },
  { key: 'promociones', label: 'Promociones', description: 'Descuentos por producto' },
]

/** Una clave ausente cuenta como activa (el backend las crea todas en true). */
export function parseModules(json: Json): ModulesState {
  const obj = json !== null && typeof json === 'object' && !Array.isArray(json) ? json : {}
  return Object.fromEntries(MODULE_KEYS.map((k) => [k, obj[k] !== false])) as ModulesState
}

export const BUSINESS_TYPES = ['Distribuidora mayorista', 'E-commerce', 'Tienda', 'Otro'] as const
