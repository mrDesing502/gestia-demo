import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useActiveBusiness } from '@/features/business/business-context'
import { BusinessDataCard } from './business-data-card'
import { MembersCard } from './members-card'
import { ModulesCard } from './modules-card'
import { TransferCard } from './transfer-card'

export default function SettingsPage() {
  const { org, role } = useActiveBusiness()
  const isOwner = role === 'owner'
  return (
    <section className="flex flex-col gap-5">
      <header>
        <h1 className="text-xl font-semibold">Ajustes de {org.name}</h1>
        <p className="text-sm text-muted-foreground">Solo dueño y admin ven esta pantalla.</p>
      </header>
      <Tabs defaultValue="miembros" className="gap-5">
        <TabsList variant="line" className="h-auto max-w-full justify-start overflow-x-auto">
          <TabsTrigger value="datos">Datos del negocio</TabsTrigger>
          <TabsTrigger value="modulos">Módulos</TabsTrigger>
          <TabsTrigger value="miembros">Miembros</TabsTrigger>
          {isOwner ? <TabsTrigger value="zona-delicada">Zona delicada</TabsTrigger> : null}
        </TabsList>
        <TabsContent value="datos">
          <BusinessDataCard />
        </TabsContent>
        <TabsContent value="modulos">
          <ModulesCard />
        </TabsContent>
        <TabsContent value="miembros">
          <MembersCard />
        </TabsContent>
        {isOwner ? (
          <TabsContent value="zona-delicada">
            <TransferCard />
          </TabsContent>
        ) : null}
      </Tabs>
    </section>
  )
}
