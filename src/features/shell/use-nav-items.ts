import { useMemo } from 'react'
import { NAV_ITEMS, type NavItem } from '@/config/nav'
import { parseModules } from '@/config/modules'
import { useActiveBusiness } from '@/features/business/business-context'

/** Solo los módulos activos del negocio y permitidos para el rol. */
export function useNavItems(): NavItem[] {
  const { org, role } = useActiveBusiness()
  return useMemo(() => {
    const modules = parseModules(org.modules)
    return NAV_ITEMS.filter((item) => (!item.module || modules[item.module]) && (!item.roles || item.roles.includes(role)))
  }, [org.modules, role])
}
