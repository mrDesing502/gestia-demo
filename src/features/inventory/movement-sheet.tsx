import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { FormAlert } from '@/components/form-alert'
import { PendingButton } from '@/components/pending-button'
import { TextField } from '@/components/text-field'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { Skeleton } from '@/components/ui/skeleton'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { SelectField, TextareaField } from '@/features/catalog/form-fields'
import { formatQuantity } from '@/lib/format'
import { cn } from '@/lib/utils'
import { inventoryError } from './errors'
import { useInventoryMutations, useVariantLevelsQuery, useWarehousesQuery } from './inventory-queries'
import { MovementPreview } from './movement-preview'
import { previewShortfall } from './stock-rows'
import { movementSchema, parseQuantity, type MovementValues } from './schemas'
import { VariantPicker } from './variant-picker'
import { MOVEMENT_LABELS, type MovementType, type StockVariant } from './types'

type Props = { orgId: string; preferredWarehouseId: string | null; onClose: () => void }

const TYPES: MovementType[] = ['in', 'out', 'transfer']
const NONE = '__none'
const DONE_LABEL: Record<MovementType, string> = { in: 'Entrada registrada.', out: 'Salida registrada.', transfer: 'Traslado registrado.' }
const SUBMIT_LABEL: Record<MovementType, string> = { in: 'Registrar entrada', out: 'Registrar salida', transfer: 'Registrar traslado' }

function MovementForm({ orgId, preferredWarehouseId, onClose }: Props) {
  const warehouses = useWarehousesQuery(orgId)
  const { recordMovement } = useInventoryMutations(orgId)
  const [variant, setVariant] = useState<StockVariant | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const active = (warehouses.data ?? []).filter((w) => w.is_active)
  const initial = active.find((w) => w.id === preferredWarehouseId) ?? active.find((w) => w.is_default) ?? active[0]

  const form = useForm<MovementValues>({
    resolver: zodResolver(movementSchema),
    defaultValues: { type: 'in', variantId: '', warehouseId: initial?.id ?? '', targetWarehouseId: '', quantity: '', reason: '' },
  })
  const { errors, isSubmitting } = form.formState
  const values = useWatch({ control: form.control })
  const type = values.type ?? 'in'
  const levels = useVariantLevelsQuery(orgId, variant?.id ?? null)
  const quantity = parseQuantity(values.quantity ?? '')
  const source = active.find((w) => w.id === values.warehouseId)
  const target = type === 'transfer' ? active.find((w) => w.id === values.targetWarehouseId) : undefined
  const shortfall = variant ? previewShortfall(type, quantity, source, levels.data ?? []) : null

  const sourceOptions = active.map((w) => ({ value: w.id, label: w.is_default ? `${w.name} (principal)` : w.name }))
  const targetOptions = [{ value: NONE, label: 'Elige la bodega' }, ...sourceOptions.filter((o) => o.value !== values.warehouseId)]

  async function onSubmit(v: MovementValues) {
    setServerError(null)
    const qty = parseQuantity(v.quantity)
    if (qty === null) return
    if (variant && previewShortfall(v.type, qty, source, levels.data ?? []) !== null) {
      form.setError('quantity', { message: `Solo hay ${formatQuantity(previewShortfall(v.type, qty, source, levels.data ?? []) ?? 0)} en ${source?.name ?? 'la bodega'}.` })
      return
    }
    try {
      const res = await recordMovement.mutateAsync({
        type: v.type,
        warehouseId: v.warehouseId,
        targetWarehouseId: v.type === 'transfer' ? v.targetWarehouseId : null,
        variantId: v.variantId,
        quantity: qty,
        reason: v.reason || null,
      })
      toast.success(DONE_LABEL[v.type])
      if (res.low_stock_alert) {
        toast.warning(`${variant?.productName ?? 'El producto'} quedó en ${formatQuantity(res.new_quantity)}, bajo su mínimo de ${formatQuantity(res.min_stock)}.`)
      }
      onClose()
    } catch (e) {
      setServerError(inventoryError(e))
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
      <FieldGroup className="flex-1 gap-4 overflow-y-auto px-4 pb-4">
        <div role="radiogroup" aria-label="Tipo de movimiento" className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={type === t}
              onClick={() => {
                form.setValue('type', t)
                if (t !== 'transfer') form.setValue('targetWarehouseId', '')
                form.clearErrors(['reason', 'targetWarehouseId'])
              }}
              className={cn(
                'h-8 rounded-md text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                type === t ? 'bg-card text-foreground shadow-card' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {MOVEMENT_LABELS[t]}
            </button>
          ))}
        </div>
        <VariantPicker
          orgId={orgId}
          value={variant}
          error={errors.variantId?.message}
          onChange={(v) => {
            setVariant(v)
            form.setValue('variantId', v?.id ?? '', { shouldValidate: Boolean(v) })
          }}
        />
        <div className={cn('grid gap-3', type === 'transfer' && 'sm:grid-cols-2')}>
          <Controller
            control={form.control}
            name="warehouseId"
            render={({ field }) => (
              <SelectField id="m-wh" label={type === 'transfer' ? 'Desde' : 'Bodega'} value={field.value} onChange={field.onChange} options={sourceOptions} error={errors.warehouseId?.message} />
            )}
          />
          {type === 'transfer' ? (
            <Controller
              control={form.control}
              name="targetWarehouseId"
              render={({ field }) => (
                <SelectField id="m-target" label="Hacia" value={field.value || NONE} onChange={(v) => field.onChange(v === NONE ? '' : v)} options={targetOptions} error={errors.targetWarehouseId?.message} />
              )}
            />
          ) : null}
        </div>
        <TextField
          id="m-qty"
          label="Cantidad"
          inputMode="decimal"
          autoComplete="off"
          description={shortfall !== null ? undefined : 'Hasta 3 decimales.'}
          error={errors.quantity?.message ?? (shortfall !== null ? `No hay suficientes existencias: en ${source?.name ?? 'la bodega'} hay ${formatQuantity(shortfall)}.` : undefined)}
          {...form.register('quantity')}
        />
        {variant ? <MovementPreview type={type} quantity={quantity} source={source} target={target} levels={levels.data ?? []} /> : null}
        <TextareaField
          id="m-reason"
          label={type === 'in' ? 'Motivo (opcional)' : 'Motivo'}
          rows={2}
          description="Queda en el historial. No se puede editar después."
          error={errors.reason?.message}
          {...form.register('reason')}
        />
        <FormAlert message={serverError} />
      </FieldGroup>
      <SheetFooter className="flex-row justify-end border-t">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <PendingButton type="submit" pending={isSubmitting} pendingText="Registrando…" disabled={shortfall !== null}>
          {SUBMIT_LABEL[type]}
        </PendingButton>
      </SheetFooter>
    </form>
  )
}

function MovementBody(props: Props) {
  const warehouses = useWarehousesQuery(props.orgId)
  if (warehouses.isPending) return <Skeleton className="mx-4 h-40" role="status" aria-label="Cargando bodegas" />
  if (warehouses.error) {
    return (
      <div className="px-4">
        <FormAlert message={`No pudimos cargar las bodegas. ${inventoryError(warehouses.error)}`} />
      </div>
    )
  }
  if (!warehouses.data?.some((w) => w.is_active)) {
    return (
      <div className="flex flex-col gap-3 px-4 text-sm">
        <p>Para registrar movimientos necesitas al menos una bodega activa.</p>
        <Button asChild variant="outline" className="self-start">
          <Link to="/inventario/bodegas" onClick={props.onClose}>
            Ir a bodegas
          </Link>
        </Button>
      </div>
    )
  }
  return <MovementForm {...props} />
}

export function MovementSheet(props: Props) {
  return (
    <Sheet open onOpenChange={(o) => !o && props.onClose()}>
      <SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="pr-12">
          <SheetTitle>Registrar movimiento</SheetTitle>
          <SheetDescription>Para ajustes, mermas y traslados. Las ventas y compras mueven las existencias solas.</SheetDescription>
        </SheetHeader>
        <MovementBody {...props} />
      </SheetContent>
    </Sheet>
  )
}
