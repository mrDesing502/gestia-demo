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
import { dateInGuatemala, todayInGuatemala } from '@/lib/format'
import { financeError } from './errors'
import { useFinanceMutations } from './finance-queries'
import { movementSchema, type MovementValues } from './schemas'
import { FINANCE_METHODS, FINANCE_METHOD_LABELS, MOVEMENT_TYPES, MOVEMENT_TYPE_LABELS, type FinanceRow } from './types'

const TYPE_OPTIONS = MOVEMENT_TYPES.map((t) => ({ value: t, label: MOVEMENT_TYPE_LABELS[t] }))
const METHOD_OPTIONS = FINANCE_METHODS.map((m) => ({ value: m, label: FINANCE_METHOD_LABELS[m] }))
const DATALIST_ID = 'finance-category-options'

type Props = { orgId: string; movement: FinanceRow | null; categories: string[]; onClose: () => void }

function defaults(movement: FinanceRow | null): MovementValues {
  if (!movement) return { type: 'expense', category: '', amount: '', method: 'cash', description: '', date: todayInGuatemala() }
  const method = FINANCE_METHODS.find((m) => m === movement.method) ?? 'cash'
  return {
    type: movement.type,
    category: movement.category,
    amount: movement.amount.toFixed(2),
    method,
    description: movement.description,
    date: dateInGuatemala(movement.movementDate),
  }
}

function MovementForm({ orgId, movement, categories, onClose }: Props) {
  const { save } = useFinanceMutations(orgId)
  const [serverError, setServerError] = useState<string | null>(null)
  const form = useForm<MovementValues>({ resolver: zodResolver(movementSchema), defaultValues: defaults(movement) })
  const { errors, isSubmitting } = form.formState

  async function onSubmit(values: MovementValues) {
    setServerError(null)
    try {
      await save.mutateAsync({ values, editing: movement ? { id: movement.id, movementDate: movement.movementDate } : null })
      toast.success(movement ? 'Movimiento actualizado.' : 'Movimiento registrado.')
      onClose()
    } catch (e) {
      setServerError(financeError(e))
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-4">
        <Controller
          control={form.control}
          name="type"
          render={({ field }) => <SelectField id="mov-type" label="Tipo" value={field.value} onChange={field.onChange} options={TYPE_OPTIONS} error={errors.type?.message} />}
        />
        <TextField
          id="mov-category"
          label="Categoría"
          autoComplete="off"
          list={DATALIST_ID}
          placeholder="Ej. Alquiler, Servicios, Sueldos"
          description="Escribe una nueva o elige una que ya usaste."
          error={errors.category?.message}
          {...form.register('category')}
        />
        <datalist id={DATALIST_ID}>
          {categories.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField id="mov-amount" label="Monto (Q)" inputMode="decimal" autoComplete="off" className="tabular-nums" error={errors.amount?.message} {...form.register('amount')} />
          <Controller
            control={form.control}
            name="method"
            render={({ field }) => <SelectField id="mov-method" label="Método" value={field.value} onChange={field.onChange} options={METHOD_OPTIONS} error={errors.method?.message} />}
          />
        </div>
        <TextField id="mov-date" type="date" label="Fecha" error={errors.date?.message} {...form.register('date')} />
        <TextareaField id="mov-description" label="Descripción" rows={3} placeholder="Qué se pagó o se recibió" error={errors.description?.message} {...form.register('description')} />
        <FormAlert message={serverError} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <PendingButton type="submit" pending={isSubmitting} pendingText="Guardando…">
            {movement ? 'Guardar cambios' : 'Registrar movimiento'}
          </PendingButton>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}

/** Alta y edición de movimientos manuales: `movement` null = nuevo. */
export function MovementDialog({ open, ...props }: Props & { open: boolean }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && props.onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{props.movement ? 'Editar movimiento' : 'Nuevo movimiento'}</DialogTitle>
          <DialogDescription>Para gastos e ingresos que no vienen de una venta ni de una compra.</DialogDescription>
        </DialogHeader>
        <MovementForm key={props.movement?.id ?? 'new'} {...props} />
      </DialogContent>
    </Dialog>
  )
}
