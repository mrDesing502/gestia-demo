import {
  BoxesIcon,
  ClipboardListIcon,
  FactoryIcon,
  HistoryIcon,
  LayoutDashboardIcon,
  PackageIcon,
  SettingsIcon,
  ShoppingCartIcon,
  TagIcon,
  TruckIcon,
  UsersIcon,
  WalletIcon,
  type LucideIcon,
} from 'lucide-react'
import type { ModuleKey } from './modules'
import type { Role } from './roles'

export type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  /** Solo aparece si el módulo está activo en el negocio */
  module?: ModuleKey
  /** Si se indica, solo estos roles lo ven (el staff no ve montos ni finanzas) */
  roles?: readonly Role[]
}

const MANAGERS = ['owner', 'admin'] as const

export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboardIcon, module: 'dashboard' },
  { to: '/ventas', label: 'Ventas', icon: ShoppingCartIcon, module: 'ventas', roles: MANAGERS },
  { to: '/despacho', label: 'Despacho', icon: TruckIcon, module: 'ventas' },
  { to: '/clientes', label: 'Clientes', icon: UsersIcon, module: 'crm' },
  { to: '/catalogo', label: 'Catálogo', icon: PackageIcon, module: 'catalogo' },
  { to: '/inventario', label: 'Inventario', icon: BoxesIcon, module: 'inventario' },
  { to: '/proveedores', label: 'Proveedores', icon: FactoryIcon, module: 'proveedores' },
  { to: '/compras', label: 'Compras', icon: ClipboardListIcon, module: 'proveedores', roles: MANAGERS },
  { to: '/finanzas', label: 'Finanzas', icon: WalletIcon, module: 'finanzas', roles: MANAGERS },
  { to: '/promociones', label: 'Promociones', icon: TagIcon, module: 'promociones' },
  { to: '/auditoria', label: 'Auditoría', icon: HistoryIcon, roles: MANAGERS },
  { to: '/ajustes', label: 'Ajustes', icon: SettingsIcon, roles: MANAGERS },
]
