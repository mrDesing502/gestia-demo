import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { FormAlert } from '@/components/form-alert'
import { PendingButton } from '@/components/pending-button'
import { Card } from '@/components/ui/card'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useCustomerMutations } from './customer-queries'
import { customerError } from './errors'
import { noteSchema, type NoteValues } from './schemas'
import { NOTE_TYPES, NOTE_TYPE_LABELS } from './types'

export function NoteComposer({ orgId, customerId }: { orgId: string; customerId: string }) {
  const { addNote } = useCustomerMutations(orgId)
  const [serverError, setServerError] = useState<string | null>(null)
  const form = useForm<NoteValues>({ resolver: zodResolver(noteSchema), defaultValues: { type: 'note', note: '' } })
  const { errors, isSubmitting } = form.formState

  async function onSubmit(values: NoteValues) {
    setServerError(null)
    try {
      await addNote.mutateAsync({ customerId, values })
      form.reset({ type: values.type, note: '' })
      toast.success('Nota guardada.')
    } catch (e) {
      setServerError(customerError(e))
    }
  }

  return (
    <Card className="p-4">
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-3" aria-label="Registrar nota">
        <div className="flex flex-wrap items-end gap-3">
          <Field className="w-full sm:w-44" data-invalid={errors.type ? true : undefined}>
            <FieldLabel htmlFor="n-type">Tipo</FieldLabel>
            <Controller
              control={form.control}
              name="type"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="n-type" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {NOTE_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {NOTE_TYPE_LABELS[t]}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
        </div>
        <Field data-invalid={errors.note ? true : undefined}>
          <FieldLabel htmlFor="n-note">Qué pasó</FieldLabel>
          <Textarea id="n-note" rows={3} placeholder="Ej. Pidió cotización de 20 cajas para el viernes." aria-invalid={errors.note ? true : undefined} {...form.register('note')} />
          {errors.note ? <FieldError>{errors.note.message}</FieldError> : null}
        </Field>
        <FormAlert message={serverError} />
        <div className="flex justify-end">
          <PendingButton type="submit" pending={isSubmitting} pendingText="Guardando…">
            Guardar nota
          </PendingButton>
        </div>
      </form>
    </Card>
  )
}
