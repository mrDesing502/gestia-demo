import { Navigate, Outlet } from 'react-router-dom'
import { parseModules, type ModuleKey } from '@/config/modules'
import { useActiveBusiness } from './business-context'

/** Solo dueño y admin; el staff vuelve al inicio (o a `to`). Evita que las consultas con montos lleguen a correr. */
export function RequireManager({ to = '/' }: { to?: string }) {
  const { role } = useActiveBusiness()
  if (role === 'staff') return <Navigate to={to} replace />
  return <Outlet />
}

/** Pantallas de un módulo que el negocio apagó en Ajustes: vuelven al inicio. */
export function RequireModule({ module }: { module: ModuleKey }) {
  const { org } = useActiveBusiness()
  if (!parseModules(org.modules)[module]) return <Navigate to="/" replace />
  return <Outlet />
}
