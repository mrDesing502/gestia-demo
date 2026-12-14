import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { FormAlert } from '@/components/form-alert'
import { PendingButton } from '@/components/pending-button'
import { TextField } from '@/components/text-field'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { FieldGroup } from '@/components/ui/field'
import { useActiveBusiness } from '@/features/business/business-context'
import { useBrandsQuery, useCatalogMutations, useCategoriesQuery, type ProductInput, type VariantInput } from './catalog-queries'
import { flattenTree } from './category-tree'
import { catalogError } from './errors'
import { ActiveSwitch, ImagePreview, SelectField, TextareaField } from './form-fields'
import { toAmount } from './money'
import { productCreateSchema, NONE, type ProductCreateValues } from './schemas'
import { normalizeImageUrl, slugify } from './slug'
import { isItemType, type Product } from './types'

function defaults(product?: Product): ProductCreateValues {
  return {
    name: product?.name ?? '',
    itemType: product && isItemType(product.item_type) ? product.item_type : 'product',
    categoryId: product?.category_id ?? NONE,
    brandId: product?.brand_id ?? NONE,
    description: product?.description ?? '',
    slug: product?.slug ?? '',
    imageUrl: product?.image_url ?? '',
    isActive: product?.is_active ?? true,
    sku: '',
    cost: '',
    price: '',
    wholesalePrice: '',
  }
}

type Props = { product?: Product; readOnly: boolean }

export function ProductForm({ product, readOnly }: Props) {
  const { org } = useActiveBusiness()
  const navigate = useNavigate()
  const categories = useCategoriesQuery(org.id)
  const brands = useBrandsQuery(org.id)
  const { createProduct, updateProduct } = useCatalogMutations(org.id)
  const [serverError, setServerError] = useState<string | null>(null)
  const slugTouched = useRef(Boolean(product))
  const creating = !product

  const form = useForm<ProductCreateValues>({ resolver: zodResolver(productCreateSchema), defaultValues: defaults(product) })
  const { errors, isSubmitting, isDirty } = form.formState
  const imageUrl = useWatch({ control: form.control, name: 'imageUrl' })
  const nameField = form.register('name')
  const slugField = form.register('slug')

  async function onSubmit(v: ProductCreateValues) {
    setServerError(null)
    const input: ProductInput = {
      name: v.name,
      slug: v.slug,
      item_type: v.itemType,
      category_id: v.categoryId === NONE ? null : v.categoryId,
      brand_id: v.brandId === NONE ? null : v.brandId,
      description: v.description || null,
      image_url: v.imageUrl ? normalizeImageUrl(v.imageUrl) : null,
      is_active: v.isActive,
    }
    try {
      if (product) {
        await updateProduct.mutateAsync({ id: product.id, product: input })
        form.reset(v)
        toast.success('Producto guardado.')
        return
      }
      const variant: VariantInput = {
        name: 'Estándar',
        sku: v.sku || null,
        barcode: null,
        options: {},
        cost: toAmount(v.cost),
        price: toAmount(v.price),
        wholesale_price: toAmount(v.wholesalePrice),
        image_url: null,
        is_active: true,
      }
      const created = await createProduct.mutateAsync({ product: input, variant })
      toast.success('Producto creado. Agrega más variantes si las necesita.')
      void navigate(`/catalogo/${created.id}`, { replace: true })
    } catch (e) {
      setServerError(catalogError(e, 'producto'))
    }
  }

  const categoryOptions = [
    { value: NONE, label: 'Sin categoría' },
    ...flattenTree(categories.data ?? []).map(({ category, depth }) => ({
      value: category.id,
      label: `${' '.repeat(depth)}${category.name}${category.is_active ? '' : ' (inactiva)'}`,
    })),
  ]
  const brandOptions = [{ value: NONE, label: 'Sin marca' }, ...(brands.data ?? []).map((b) => ({ value: b.id, label: b.is_active ? b.name : `${b.name} (inactiva)` }))]

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <fieldset disabled={readOnly || isSubmitting} className="contents">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Datos del producto</CardTitle>
          </CardHeader>
          <CardContent>
            <FieldGroup className="gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  id="p-name"
                  label="Nombre"
                  error={errors.name?.message}
                  {...nameField}
                  onChange={(e) => {
                    void nameField.onChange(e)
                    if (!slugTouched.current) form.setValue('slug', slugify(e.target.value, 120), { shouldValidate: form.formState.isSubmitted, shouldDirty: true })
                  }}
                />
                <Controller
                  control={form.control}
                  name="itemType"
                  render={({ field }) => (
                    <SelectField
                      id="p-type"
                      label="Tipo"
                      value={field.value}
                      onChange={field.onChange}
                      options={[
                        { value: 'product', label: 'Producto' },
                        { value: 'service', label: 'Servicio' },
                      ]}
                    />
                  )}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Controller
                  control={form.control}
                  name="categoryId"
                  render={({ field }) => <SelectField id="p-cat" label="Categoría" value={field.value} onChange={field.onChange} options={categoryOptions} />}
                />
                <Controller
                  control={form.control}
                  name="brandId"
                  render={({ field }) => <SelectField id="p-brand" label="Marca" value={field.value} onChange={field.onChange} options={brandOptions} />}
                />
              </div>
              <TextareaField id="p-desc" label="Descripción" rows={3} error={errors.description?.message} {...form.register('description')} />
              <TextField
                id="p-slug"
                label="Dirección web (slug)"
                description={creating ? 'Se genera sola desde el nombre; puedes cambiarla.' : 'Identifica al producto. Cámbiala solo si hace falta.'}
                error={errors.slug?.message}
                className="font-mono text-sm"
                {...slugField}
                onChange={(e) => {
                  slugTouched.current = true
                  void slugField.onChange(e)
                }}
              />
              <Controller control={form.control} name="isActive" render={({ field }) => <ActiveSwitch id="p-active" checked={field.value} onChange={field.onChange} />} />
            </FieldGroup>
          </CardContent>
        </Card>
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold">Imagen</CardTitle>
            </CardHeader>
            <CardContent>
              <FieldGroup className="gap-3">
                <ImagePreview url={imageUrl} className="aspect-square w-full max-w-48" iconClassName="size-8" />
                <TextField
                  id="p-image"
                  label="Enlace de la imagen (https)"
                  description="Pega el enlace público de Google Drive u otro sitio https. Gestia no guarda la imagen, solo el enlace."
                  error={errors.imageUrl?.message}
                  className="font-mono text-sm"
                  inputMode="url"
                  {...form.register('imageUrl')}
                />
              </FieldGroup>
            </CardContent>
          </Card>
          {creating ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold">Primera variante</CardTitle>
                <CardDescription>Se crea como «Estándar». Luego puedes agregar más.</CardDescription>
              </CardHeader>
              <CardContent>
                <FieldGroup className="gap-3">
                  <TextField id="p-sku" label="SKU" className="font-mono text-sm" error={errors.sku?.message} {...form.register('sku')} />
                  <div className="grid grid-cols-3 gap-3">
                    <TextField id="p-cost" label="Costo" inputMode="decimal" placeholder="0.00" error={errors.cost?.message} {...form.register('cost')} />
                    <TextField id="p-price" label="Precio" inputMode="decimal" placeholder="0.00" error={errors.price?.message} {...form.register('price')} />
                    <TextField id="p-wh" label="Mayorista" inputMode="decimal" placeholder="0.00" error={errors.wholesalePrice?.message} {...form.register('wholesalePrice')} />
                  </div>
                </FieldGroup>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </fieldset>
      <div className="flex flex-col gap-3 lg:col-span-2">
        <FormAlert message={serverError} />
        {readOnly ? null : (
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => (creating ? void navigate('/catalogo') : form.reset(defaults(product)))}
              disabled={isSubmitting || (!creating && !isDirty)}
            >
              {creating ? 'Cancelar' : 'Descartar'}
            </Button>
            <PendingButton type="submit" pending={isSubmitting} pendingText="Guardando…" disabled={!creating && !isDirty}>
              {creating ? 'Crear producto' : 'Guardar cambios'}
            </PendingButton>
          </div>
        )}
      </div>
    </form>
  )
}
