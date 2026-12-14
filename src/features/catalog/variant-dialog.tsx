import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { FormAlert } from '@/components/form-alert'
import { PendingButton } from '@/components/pending-button'
import { TextField } from '@/components/text-field'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldGroup } from '@/components/ui/field'
import { formatGTQ } from '@/lib/format'
import { useCatalogMutations, type VariantInput } from './catalog-queries'
import { catalogError } from './errors'
import { ActiveSwitch, TextareaField } from './form-fields'
import { amountToText, margin, toAmount } from './money'
import { optionsToText, parseOptions } from './options'
import { variantSchema, type VariantValues } from './schemas'
import { normalizeImageUrl } from './slug'
import type { Product, Variant } from './types'

type Props = { open: boolean; onOpenChange: (open: boolean) => void; orgId: string; product: Product; variant: Variant | null; first: boolean }

function defaults(variant: Variant | null, first: boolean): VariantValues {
  return {
    name: variant?.name ?? (first ? 'Estándar' : ''),
    options: variant ? optionsToText(variant.options) : '',
    sku: variant?.sku ?? '',
    barcode: variant?.barcode ?? '',
    cost: variant ? amountToText(variant.cost) : '',
    price: variant ? amountToText(variant.price) : '',
    wholesalePrice: variant ? amountToText(variant.wholesale_price) : '',
    imageUrl: variant?.image_url ?? '',
    isActive: variant?.is_active ?? true,
  }
}

function MarginLine({ cost, price, wholesale }: { cost: number; price: number; wholesale: number }) {
  const retail = margin(cost, price)
  const bulk = margin(cost, wholesale)
  if (!retail && !bulk) return <p className="text-xs text-muted-foreground">Escribe el precio para ver el margen.</p>
  const part = (label: string, m: ReturnType<typeof margin>) => (m ? `${formatGTQ(m.amount)} ${label} (${m.percent} %)` : null)
  return (
    <p className="text-xs text-muted-foreground" aria-live="polite">
      Margen: {[part('al detalle', retail), part('al mayoreo', bulk)].filter(Boolean).join(' · ')}
    </p>
  )
}

function VariantForm({ onOpenChange, orgId, product, variant, first }: Omit<Props, 'open'>) {
  const { saveVariant } = useCatalogMutations(orgId)
  const [serverError, setServerError] = useState<string | null>(null)
  const form = useForm<VariantValues>({ resolver: zodResolver(variantSchema), defaultValues: defaults(variant, first) })
  const { errors, isSubmitting } = form.formState
  const [cost, price, wholesale] = useWatch({ control: form.control, name: ['cost', 'price', 'wholesalePrice'] })
  const num = (t: string) => (Number.isFinite(toAmount(t)) ? toAmount(t) : 0)

  async function onSubmit(v: VariantValues) {
    setServerError(null)
    const parsed = parseOptions(v.options)
    const input: VariantInput = {
      name: v.name,
      sku: v.sku || null,
      barcode: v.barcode || null,
      options: parsed.ok ? parsed.value : {},
      cost: toAmount(v.cost),
      price: toAmount(v.price),
      wholesale_price: toAmount(v.wholesalePrice),
      image_url: v.imageUrl ? normalizeImageUrl(v.imageUrl) : null,
      is_active: v.isActive,
    }
    try {
      await saveVariant.mutateAsync({ id: variant?.id, productId: product.id, variant: input })
      toast.success(variant ? 'Variante guardada.' : 'Variante agregada.')
      onOpenChange(false)
    } catch (e) {
      setServerError(catalogError(e, 'variante'))
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="v-name" label="Nombre" error={errors.name?.message} {...form.register('name')} />
          <TextareaField
            id="v-options"
            label="Opciones"
            rows={2}
            placeholder="Tamaño: 30 ml"
            description="Una por línea, como clave: valor."
            error={errors.options?.message}
            {...form.register('options')}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="v-sku" label="SKU" className="font-mono text-sm" error={errors.sku?.message} {...form.register('sku')} />
          <TextField id="v-barcode" label="Código de barras" className="font-mono text-sm" placeholder="Escanéalo o escríbelo" error={errors.barcode?.message} {...form.register('barcode')} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <TextField id="v-cost" label="Costo" inputMode="decimal" placeholder="0.00" error={errors.cost?.message} {...form.register('cost')} />
          <TextField id="v-price" label="Precio" inputMode="decimal" placeholder="0.00" error={errors.price?.message} {...form.register('price')} />
          <TextField id="v-wh" label="Mayorista" inputMode="decimal" placeholder="0.00" error={errors.wholesalePrice?.message} {...form.register('wholesalePrice')} />
        </div>
        <MarginLine cost={num(cost)} price={num(price)} wholesale={num(wholesale)} />
        <TextField
          id="v-image"
          label="Imagen propia (opcional, https)"
          placeholder="Usa la del producto si lo dejas vacío"
          className="font-mono text-sm"
          inputMode="url"
          error={errors.imageUrl?.message}
          {...form.register('imageUrl')}
        />
        <Controller control={form.control} name="isActive" render={({ field }) => <ActiveSwitch id="v-active" checked={field.value} onChange={field.onChange} />} />
        <FormAlert message={serverError} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <PendingButton type="submit" pending={isSubmitting} pendingText="Guardando…">
            {variant ? 'Guardar variante' : 'Agregar variante'}
          </PendingButton>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}

export function VariantDialog({ open, onOpenChange, ...rest }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {rest.variant ? 'Editar variante' : 'Nueva variante'} · {rest.product.name}
          </DialogTitle>
          <DialogDescription>Cada variante tiene su propio SKU, código de barras y precios.</DialogDescription>
        </DialogHeader>
        <VariantForm onOpenChange={onOpenChange} {...rest} />
      </DialogContent>
    </Dialog>
  )
}
