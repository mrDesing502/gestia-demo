import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { FormAlert } from '@/components/form-alert'
import { PendingButton } from '@/components/pending-button'
import { TextField } from '@/components/text-field'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldGroup } from '@/components/ui/field'
import { SelectField } from '@/features/catalog/form-fields'
import { formatGTQ } from '@/lib/format'
import { makePaymentSchema, PAYMENT_ENTRY_METHODS, type PaymentValues } from './detail-schemas'
import { saleError } from './errors'
import { useSaleDetailMutations } from './sale-detail-queries'
import { PAYMENT_METHOD_LABELS } from './types'

const METHOD_OPTIONS = PAYMENT_ENTRY_METHODS.map((m) => ({ value: m, label: PAYMENT_METHOD_LABELS[m] }))

type Props = { orgId: string; saleId: string; saleNumber: string; balance: number; open: boolean; onOpenChange: (open: boolean) => void }

function PaymentForm({ orgId, saleId, saleNumber, balance, onClose }: Omit<Props, 'open' | 'onOpenChange'> & { onClose: () => void }) {
  const { recordPayment } = useSaleDetailMutations(orgId, saleId)
  const [serverError, setServerError] = useState<string | null>(null)
  const schema = useMemo(() => makePaymentSchema(balance), [balance])
  const form = useForm<PaymentValues>({ resolver: zodResolver(schema), defaultValues: { amount: balance.toFixed(2), method: 'cash', notes: '' } })
  const { errors, isSubmitting } = form.formState

  async function onSubmit(values: PaymentValues) {
    setServerError(null)
    try {
      const res = await recordPayment.mutateAsync(values)
      toast.success(res.remaining_balance > 0 ? `Cobro registrado en ${saleNumber}. Quedan ${formatGTQ(res.remaining_balance)}.` : `Cobro registrado. ${saleNumber} quedó pagada.`)
      onClose()
    } catch (e) {
      setServerError(saleError(e))
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-4">
        <Controller
          control={form.control}
          name="method"
          render={({ field }) => <SelectField id="pay-method" label="Método" value={field.value} onChange={field.onChange} options={METHOD_OPTIONS} />}
        />
        <TextField
          id="pay-amount"
          label="Monto (Q)"
          inputMode="decimal"
          autoComplete="off"
          description="Por defecto, el saldo completo. No puede pasar del saldo."
          className="tabular-nums"
          error={errors.amount?.message}
          {...form.register('amount')}
        />
        <TextField id="pay-notes" label="Nota (opcional)" autoComplete="off" placeholder="Número de boleta o referencia" error={errors.notes?.message} {...form.register('notes')} />
        <FormAlert message={serverError} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <PendingButton type="submit" pending={isSubmitting} pendingText="Registrando…">
            Registrar cobro
          </PendingButton>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}

export function PaymentDialog({ open, onOpenChange, ...rest }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar cobro · {rest.saleNumber}</DialogTitle>
          <DialogDescription>Saldo pendiente: {formatGTQ(rest.balance)}</DialogDescription>
        </DialogHeader>
        <PaymentForm {...rest} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}
