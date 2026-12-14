import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { FormAlert } from '@/components/form-alert'
import { PendingButton } from '@/components/pending-button'
import { TextField } from '@/components/text-field'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { FieldGroup } from '@/components/ui/field'
import { useActiveBusiness } from '@/features/business/business-context'
import { errorMessage } from '@/lib/errors'
import { orgDataSchema, type OrgDataValues } from './schemas'
import { useSettingsMutations } from './settings-queries'

export function BusinessDataCard() {
  const { org } = useActiveBusiness()
  const { updateOrganization } = useSettingsMutations(org.id)
  const [serverError, setServerError] = useState<string | null>(null)
  const form = useForm<OrgDataValues>({
    resolver: zodResolver(orgDataSchema),
    defaultValues: { name: org.name, businessType: org.business_type },
  })
  const { errors, isSubmitting, isDirty } = form.formState

  async function onSubmit(values: OrgDataValues) {
    setServerError(null)
    try {
      await updateOrganization.mutateAsync(values)
      form.reset(values)
      toast.success('Datos guardados.')
    } catch (e) {
      setServerError(errorMessage(e))
    }
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Datos del negocio</CardTitle>
        <CardDescription>El nombre aparece en la barra lateral y en los recibos.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup className="gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField id="org-name" label="Nombre del negocio" error={errors.name?.message} {...form.register('name')} />
              <TextField id="org-type" label="Tipo" error={errors.businessType?.message} {...form.register('businessType')} />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField id="org-currency" label="Moneda" value="Quetzal (GTQ)" disabled readOnly />
              <TextField id="org-tz" label="Zona horaria" value={org.timezone} disabled readOnly />
              <TextField id="org-slug" label="Identificador" value={org.slug} disabled readOnly className="font-mono text-xs" />
            </div>
            <FormAlert message={serverError} />
            <div className="flex justify-end">
              <PendingButton type="submit" pending={isSubmitting} pendingText="Guardando…" disabled={!isDirty}>
                Guardar cambios
              </PendingButton>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
