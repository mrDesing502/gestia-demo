import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { FormAlert } from '@/components/form-alert'
import { PendingButton } from '@/components/pending-button'
import { TextField } from '@/components/text-field'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldGroup } from '@/components/ui/field'
import { TextareaField } from '@/features/catalog/form-fields'
import { supplierError } from './errors'
import { useSupplierMutations } from './supplier-queries'
import { supplierSchema, type SupplierValues } from './schemas'
import type { Supplier } from './types'

type Props = { orgId: string; supplier: Supplier | null; onClose: () => void; onSaved?: (id: string) => void }

function SupplierForm({ orgId, supplier, onClose, onSaved }: Props) {
  const { saveSupplier } = useSupplierMutations(orgId)
  const [serverError, setServerError] = useState<string | null>(null)
  const form = useForm<SupplierValues>({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      name: supplier?.name ?? '',
      nit: supplier?.nit ?? 'CF',
      contactName: supplier?.contact_name ?? '',
      phone: supplier?.phone ?? '',
      email: supplier?.email ?? '',
      address: supplier?.address ?? '',
      notes: supplier?.notes ?? '',
    },
  })
  const { errors, isSubmitting } = form.formState

  async function onSubmit(values: SupplierValues) {
    setServerError(null)
    try {
      const id = await saveSupplier.mutateAsync({ id: supplier?.id, values })
      toast.success(supplier ? 'Proveedor guardado.' : 'Proveedor creado.')
      onClose()
      onSaved?.(id)
    } catch (e) {
      setServerError(supplierError(e))
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-4">
        <TextField id="s-name" label="Nombre" autoComplete="off" error={errors.name?.message} {...form.register('name')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="s-nit" label="NIT" description="Usa CF si no da NIT." className="font-mono" error={errors.nit?.message} {...form.register('nit')} />
          <TextField id="s-contact" label="Contacto (opcional)" autoComplete="off" error={errors.contactName?.message} {...form.register('contactName')} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="s-phone" label="Teléfono (opcional)" type="tel" error={errors.phone?.message} {...form.register('phone')} />
          <TextField id="s-email" label="Correo (opcional)" type="email" error={errors.email?.message} {...form.register('email')} />
        </div>
        <TextareaField id="s-address" label="Dirección (opcional)" rows={2} error={errors.address?.message} {...form.register('address')} />
        <TextareaField id="s-notes" label="Notas (opcional)" rows={3} error={errors.notes?.message} {...form.register('notes')} />
        <FormAlert message={serverError} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <PendingButton type="submit" pending={isSubmitting} pendingText="Guardando…">
            {supplier ? 'Guardar' : 'Crear proveedor'}
          </PendingButton>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}

export function SupplierDialog(props: Props) {
  return (
    <Dialog open onOpenChange={(o) => !o && props.onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{props.supplier ? 'Editar proveedor' : 'Nuevo proveedor'}</DialogTitle>
          <DialogDescription>Un proveedor con compras no se borra: se desactiva.</DialogDescription>
        </DialogHeader>
        <SupplierForm {...props} />
      </DialogContent>
    </Dialog>
  )
}
