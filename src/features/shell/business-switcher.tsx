import { useActiveBusiness } from '@/features/business/business-context'
import { BusinessAvatar } from './business-avatar'

/** Muestra el negocio ficticio de la demo (solo hay uno, no se cambia). */
export function BusinessSwitcher() {
  const { org } = useActiveBusiness()
  return (
    <div
      aria-label={`Negocio: ${org.name}`}
      className="flex w-full items-center gap-2 rounded-md border border-sidebar-border bg-sidebar-accent px-2 py-1.5 text-left text-sm text-sidebar-accent-foreground"
    >
      <BusinessAvatar id={org.id} name={org.name} />
      <span className="flex-1 truncate font-medium">{org.name}</span>
    </div>
  )
}
