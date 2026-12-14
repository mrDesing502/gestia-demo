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
import { cancelSchema, type CancelValues } from '@/features/sales/detail-schemas'
import { formatGTQ } from '@/lib/format'
import { usePurchaseDetailMutations } from './detail-queries'
import { purchaseError } from './errors'

type Props = { orgId: string; poId: string; poNumber: string; paidAmount: number; open: boolean; onOpenChange: (open: boolean) => void }

function CancelForm({ orgId, poId, poNumber, paidAmount, onClose }: Omit<Props, 'open' | 'onOpenChange'> & { onClose: () => void }) {
  const { cancelPurchase } = usePurchaseDetailMutations(orgId, poId)
  const [serverError, setServerError] = useState<string | null>(null)
  const form = useForm<CancelValues>({ resolver: zodResolver(cancelSchema), defaultValues: { reason: '' } })
  const { errors, isSubmitting } = form.formState

  async function onSubmit(values: CancelValues) {
    setServerError(null)
    try {
      await cancelPurchase.mutateAsync(values.reason)
      toast.success(`Compra ${poNumber} anulada. Las existencias se retiraron de la bodega.`)
      onClose()
    } catch (e) {
      setServerError(purchaseError(e))
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-4">
        <TextareaField id="po-cancel-reason" label="Motivo" rows={3} placeholder="Por qué se anula la compra" error={errors.reason?.message} {...form.register('reason')} />
        {paidAmount > 0 ? <p className="text-sm text-muted-foreground">Se registrará un ingreso de {formatGTQ(paidAmount)} en finanzas por lo ya pagado.</p> : null}
        <FormAlert message={serverError} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Conservar compra
          </Button>
          <PendingButton type="submit" variant="destructive" pending={isSubmitting} pendingText="Anulando…">
            Anular compra
          </PendingButton>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}

/** Confirmación para anular: motivo obligatorio. Si ya se recibió, retira las existencias y reintegra lo pagado; no se puede deshacer. */
export function CancelPurchaseDialog({ open, onOpenChange, ...rest }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>¿Anular la compra {rest.poNumber}?</DialogTitle>
          <DialogDescription>Las existencias que entraron con esta compra se retiran de la bodega y deja de contar en los totales. Esta acción no se puede deshacer.</DialogDescription>
        </DialogHeader>
        <CancelForm {...rest} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}
