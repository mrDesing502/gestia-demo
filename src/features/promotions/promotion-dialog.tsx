import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { FormAlert } from '@/components/form-alert'
import { PendingButton } from '@/components/pending-button'
import { TextField } from '@/components/text-field'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldGroup } from '@/components/ui/field'
import { ActiveSwitch, SelectField, TextareaField } from '@/features/catalog/form-fields'
import { dateInGuatemala, todayInGuatemala } from '@/lib/format'
import { promotionError } from './errors'
import { usePromotionMutations } from './promotion-queries'
import { makePromotionSchema, type PromotionValues } from './schemas'
import { DISCOUNT_TYPES, DISCOUNT_TYPE_LABELS, SEGMENTS, SEGMENT_LABELS, isDiscountType, isSegment, type PromotionRow } from './types'

const TYPE_OPTIONS = DISCOUNT_TYPES.map((t) => ({ value: t, label: DISCOUNT_TYPE_LABELS[t] }))
const SEGMENT_OPTIONS = SEGMENTS.map((s) => ({ value: s, label: SEGMENT_LABELS[s] }))

type Props = { orgId: string; promotion: PromotionRow | null; onClose: () => void }

function defaults(p: PromotionRow | null): PromotionValues {
  if (!p) {
    return { name: '', code: '', description: '', discountType: 'percentage', discountValue: '', segment: 'all', minPurchase: '0', maxUses: '', startsAt: todayInGuatemala(), endsAt: '', isActive: true }
  }
  return {
    name: p.name,
    code: p.code ?? '',
    description: p.description ?? '',
    discountType: isDiscountType(p.discount_type) ? p.discount_type : 'percentage',
    discountValue: String(Number(p.discount_value)),
    segment: isSegment(p.target_segment) ? p.target_segment : 'all',
    minPurchase: String(Number(p.min_purchase_amount)),
    maxUses: p.max_uses === null ? '' : String(p.max_uses),
    startsAt: dateInGuatemala(p.starts_at),
    endsAt: p.ends_at ? dateInGuatemala(p.ends_at) : '',
    isActive: p.is_active,
  }
}

function PromotionForm({ orgId, promotion, onClose }: Props) {
  const { save } = usePromotionMutations(orgId)
  const [serverError, setServerError] = useState<string | null>(null)
  const schema = useMemo(() => makePromotionSchema(promotion?.uses_count ?? 0), [promotion])
  const form = useForm<PromotionValues>({ resolver: zodResolver(schema), defaultValues: defaults(promotion) })
  const { errors, isSubmitting } = form.formState
  const type = useWatch({ control: form.control, name: 'discountType' })

  async function onSubmit(values: PromotionValues) {
    setServerError(null)
    try {
      await save.mutateAsync({ values, editing: promotion })
      toast.success(promotion ? 'Promoción guardada.' : 'Promoción creada.')
      onClose()
    } catch (e) {
      setServerError(promotionError(e))
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-4">
        <TextField id="pr-name" label="Nombre" autoComplete="off" error={errors.name?.message} {...form.register('name')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="pr-code"
            label="Código (opcional)"
            description="No distingue mayúsculas de minúsculas."
            autoComplete="off"
            className="font-mono"
            error={errors.code?.message}
            {...form.register('code')}
          />
          <Controller
            control={form.control}
            name="segment"
            render={({ field }) => <SelectField id="pr-segment" label="Aplica a" value={field.value} onChange={field.onChange} options={SEGMENT_OPTIONS} error={errors.segment?.message} />}
          />
        </div>
        <TextareaField id="pr-description" label="Descripción (opcional)" rows={2} error={errors.description?.message} {...form.register('description')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            control={form.control}
            name="discountType"
            render={({ field }) => <SelectField id="pr-type" label="Tipo de descuento" value={field.value} onChange={field.onChange} options={TYPE_OPTIONS} error={errors.discountType?.message} />}
          />
          <TextField
            id="pr-value"
            label={type === 'percentage' ? 'Descuento (%)' : 'Descuento (Q)'}
            inputMode="decimal"
            autoComplete="off"
            className="tabular-nums"
            error={errors.discountValue?.message}
            {...form.register('discountValue')}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="pr-min"
            label="Compra mínima (Q)"
            description="0 = sin mínimo."
            inputMode="decimal"
            autoComplete="off"
            className="tabular-nums"
            error={errors.minPurchase?.message}
            {...form.register('minPurchase')}
          />
          <TextField
            id="pr-max"
            label="Máximo de usos (opcional)"
            description={promotion ? `Lleva ${promotion.uses_count} ${promotion.uses_count === 1 ? 'uso' : 'usos'}. Vacío = sin límite.` : 'Vacío = sin límite.'}
            inputMode="numeric"
            autoComplete="off"
            className="tabular-nums"
            error={errors.maxUses?.message}
            {...form.register('maxUses')}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="pr-start" type="date" label="Empieza" error={errors.startsAt?.message} {...form.register('startsAt')} />
          <TextField id="pr-end" type="date" label="Termina (opcional)" description="Vale todo ese día." error={errors.endsAt?.message} {...form.register('endsAt')} />
        </div>
        <Controller control={form.control} name="isActive" render={({ field }) => <ActiveSwitch id="pr-active" checked={field.value} onChange={field.onChange} label="Activa" />} />
        <FormAlert message={serverError} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <PendingButton type="submit" pending={isSubmitting} pendingText="Guardando…">
            {promotion ? 'Guardar cambios' : 'Crear promoción'}
          </PendingButton>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}

/** Alta y edición de promociones: `promotion` null = nueva. */
export function PromotionDialog(props: Props) {
  return (
    <Dialog open onOpenChange={(o) => !o && props.onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{props.promotion ? 'Editar promoción' : 'Nueva promoción'}</DialogTitle>
          <DialogDescription>Se ofrece al vender, según el tipo de cliente, el monto mínimo y las fechas.</DialogDescription>
        </DialogHeader>
        <PromotionForm {...props} />
      </DialogContent>
    </Dialog>
  )
}
