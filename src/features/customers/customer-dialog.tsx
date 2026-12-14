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
import { SelectField, TextareaField } from '@/features/catalog/form-fields'
import { useCustomerMutations } from './customer-queries'
import { customerError } from './errors'
import { customerSchema, type CustomerValues } from './schemas'
import { CUSTOMER_TYPE_LABELS, type Customer } from './types'

type Props = { orgId: string; customer: Customer | null; onClose: () => void; onSaved?: (id: string) => void }

const TYPE_OPTIONS = [
  { value: 'retail', label: CUSTOMER_TYPE_LABELS.retail },
  { value: 'wholesale', label: CUSTOMER_TYPE_LABELS.wholesale },
]

function CustomerForm({ orgId, customer, onClose, onSaved }: Props) {
  const { saveCustomer } = useCustomerMutations(orgId)
  const [serverError, setServerError] = useState<string | null>(null)
  const form = useForm<CustomerValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: customer?.name ?? '',
      nit: customer?.nit ?? 'CF',
      customerType: customer?.customer_type === 'wholesale' ? 'wholesale' : 'retail',
      phone: customer?.phone ?? '',
      email: customer?.email ?? '',
      address: customer?.address ?? '',
      department: customer?.department ?? '',
    },
  })
  const { errors, isSubmitting } = form.formState

  async function onSubmit(values: CustomerValues) {
    setServerError(null)
    try {
      const id = await saveCustomer.mutateAsync({ id: customer?.id, values })
      toast.success(customer ? 'Cliente guardado.' : 'Cliente creado.')
      onClose()
      onSaved?.(id)
    } catch (e) {
      setServerError(customerError(e))
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-4">
        <TextField id="c-name" label="Nombre" autoComplete="off" error={errors.name?.message} {...form.register('name')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="c-nit" label="NIT" description="Usa CF si no da NIT." className="font-mono" error={errors.nit?.message} {...form.register('nit')} />
          <Controller
            control={form.control}
            name="customerType"
            render={({ field }) => (
              <SelectField id="c-type" label="Tipo" value={field.value} onChange={field.onChange} options={TYPE_OPTIONS} description="Define el precio que se aplica." />
            )}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="c-phone" label="Teléfono (opcional)" type="tel" error={errors.phone?.message} {...form.register('phone')} />
          <TextField id="c-email" label="Correo (opcional)" type="email" error={errors.email?.message} {...form.register('email')} />
        </div>
        <TextareaField id="c-address" label="Dirección (opcional)" rows={2} error={errors.address?.message} {...form.register('address')} />
        <TextField id="c-dept" label="Departamento (opcional)" error={errors.department?.message} {...form.register('department')} />
        <FormAlert message={serverError} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <PendingButton type="submit" pending={isSubmitting} pendingText="Guardando…">
            {customer ? 'Guardar' : 'Crear cliente'}
          </PendingButton>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}

export function CustomerDialog(props: Props) {
  return (
    <Dialog open onOpenChange={(o) => !o && props.onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{props.customer ? 'Editar cliente' : 'Nuevo cliente'}</DialogTitle>
          <DialogDescription>Un cliente con ventas no se borra: se desactiva.</DialogDescription>
        </DialogHeader>
        <CustomerForm {...props} />
      </DialogContent>
    </Dialog>
  )
}
