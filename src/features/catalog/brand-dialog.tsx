import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { FormAlert } from '@/components/form-alert'
import { PendingButton } from '@/components/pending-button'
import { TextField } from '@/components/text-field'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldGroup } from '@/components/ui/field'
import { useCatalogMutations } from './catalog-queries'
import { catalogError } from './errors'
import { ActiveSwitch } from './form-fields'
import { brandSchema, type BrandValues } from './schemas'
import { slugify } from './slug'
import type { Brand } from './types'

type Props = { orgId: string; brand: Brand | null; onClose: () => void }

function BrandForm({ orgId, brand, onClose }: Props) {
  const { saveBrand } = useCatalogMutations(orgId)
  const [serverError, setServerError] = useState<string | null>(null)
  const form = useForm<BrandValues>({
    resolver: zodResolver(brandSchema),
    defaultValues: { name: brand?.name ?? '', isActive: brand?.is_active ?? true },
  })
  const { errors, isSubmitting } = form.formState

  async function onSubmit(v: BrandValues) {
    setServerError(null)
    try {
      await saveBrand.mutateAsync({ id: brand?.id, slug: slugify(v.name, 80) || 'marca', brand: { name: v.name, is_active: v.isActive } })
      toast.success(brand ? 'Marca guardada.' : 'Marca creada.')
      onClose()
    } catch (e) {
      setServerError(catalogError(e, 'marca'))
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-4">
        <TextField id="b-name" label="Nombre" error={errors.name?.message} {...form.register('name')} />
        <Controller control={form.control} name="isActive" render={({ field }) => <ActiveSwitch id="b-active" checked={field.value} onChange={field.onChange} />} />
        <FormAlert message={serverError} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <PendingButton type="submit" pending={isSubmitting} pendingText="Guardando…">
            {brand ? 'Guardar' : 'Crear marca'}
          </PendingButton>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}

export function BrandDialog(props: Props) {
  return (
    <Dialog open onOpenChange={(o) => !o && props.onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{props.brand ? 'Editar marca' : 'Nueva marca'}</DialogTitle>
          <DialogDescription>Desactivar una marca no borra sus productos.</DialogDescription>
        </DialogHeader>
        <BrandForm {...props} />
      </DialogContent>
    </Dialog>
  )
}
