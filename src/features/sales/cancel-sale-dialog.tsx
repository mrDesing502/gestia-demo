import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { FormAlert } from '@/components/form-alert'
import { PendingButton } from '@/components/pending-button'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldGroup } from '@/components/ui/field'
import { TextareaField } from '@/features/catalog/form-fields'
import { formatGTQ } from '@/lib/format'
import { cancelSchema, type CancelValues } from './detail-schemas'
import { saleError } from './errors'
import { useSaleDetailMutations } from './sale-detail-queries'

type Props = { orgId: string; saleId: string; saleNumber: string; paidAmount: number; open: boolean; onOpenChange: (open: boolean) => void }

function CancelForm({ orgId, saleId, saleNumber, paidAmount, onClose }: Omit<Props, 'open' | 'onOpenChange'> & { onClose: () => void }) {
  const { cancelSale } = useSaleDetailMutations(orgId, saleId)
  const [serverError, setServerError] = useState<string | null>(null)
  const form = useForm<CancelValues>({ resolver: zodResolver(cancelSchema), defaultValues: { reason: '' } })
  const { errors, isSubmitting } = form.formState

  async function onSubmit(values: CancelValues) {
    setServerError(null)
    try {
      await cancelSale.mutateAsync(values.reason)
      toast.success(`Venta ${saleNumber} anulada. Las existencias volvieron a la bodega.`)
      onClose()
    } catch (e) {
      setServerError(saleError(e))
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-4">
        <TextareaField id="cancel-reason" label="Motivo" rows={3} placeholder="Por qué se anula la venta" error={errors.reason?.message} {...form.register('reason')} />
        {paidAmount > 0 ? <p className="text-sm text-muted-foreground">Se registrará un egreso de {formatGTQ(paidAmount)} en finanzas por lo ya cobrado.</p> : null}
        <FormAlert message={serverError} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Conservar venta
          </Button>
          <PendingButton type="submit" variant="destructive" pending={isSubmitting} pendingText="Anulando…">
            Anular venta
          </PendingButton>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}

/** Confirmación para anular: motivo obligatorio. Anular repone existencias y reversa lo cobrado; no se puede deshacer. */
export function CancelSaleDialog({ open, onOpenChange, ...rest }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>¿Anular la venta {rest.saleNumber}?</DialogTitle>
          <DialogDescription>Las existencias vuelven a la bodega y la venta deja de contar en los totales. Esta acción no se puede deshacer.</DialogDescription>
        </DialogHeader>
        <CancelForm {...rest} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}
