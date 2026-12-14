import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { OPTIONAL_MODULES, parseModules, type ModuleKey } from '@/config/modules'
import { useActiveBusiness } from '@/features/business/business-context'
import { errorMessage } from '@/lib/errors'
import { useSettingsMutations } from './settings-queries'

export function ModulesCard() {
  const { org, role } = useActiveBusiness()
  const { updateModules } = useSettingsMutations(org.id)
  const modules = parseModules(org.modules)
  const isOwner = role === 'owner'

  async function toggle(key: ModuleKey, value: boolean) {
    try {
      await updateModules.mutateAsync({ ...modules, [key]: value })
      toast.success(value ? 'Módulo activado.' : 'Módulo apagado.')
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Módulos activos</CardTitle>
        <CardDescription>
          Apagar un módulo lo oculta del menú; no borra datos.
          {isOwner ? '' : ' Solo el dueño puede cambiarlos.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y">
          {OPTIONAL_MODULES.map((m) => (
            <li key={m.key} className="flex items-center justify-between gap-4 py-2.5">
              <Label htmlFor={`mod-${m.key}`} className="flex flex-1 flex-col items-start gap-0.5 font-normal">
                <span className="text-sm font-medium">{m.label}</span>
                <span className="text-xs text-muted-foreground">{m.description}</span>
              </Label>
              <Switch
                id={`mod-${m.key}`}
                checked={modules[m.key]}
                disabled={!isOwner || updateModules.isPending}
                onCheckedChange={(v) => void toggle(m.key, v)}
              />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
