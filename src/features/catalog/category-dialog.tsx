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
import { useCatalogMutations } from './catalog-queries'
import { descendantIds, flattenTree } from './category-tree'
import { catalogError } from './errors'
import { ActiveSwitch, SelectField, TextareaField } from './form-fields'
import { categorySchema, NONE, type CategoryValues } from './schemas'
import { slugify } from './slug'
import type { Category } from './types'

type Props = { orgId: string; categories: Category[]; category: Category | null; onClose: () => void }

function CategoryForm({ orgId, categories, category, onClose }: Props) {
  const { saveCategory } = useCatalogMutations(orgId)
  const [serverError, setServerError] = useState<string | null>(null)
  const form = useForm<CategoryValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? '',
      parentId: category?.parent_id ?? NONE,
      description: category?.description ?? '',
      isActive: category?.is_active ?? true,
    },
  })
  const { errors, isSubmitting } = form.formState
  // Una categoría no puede ser su propia madre ni colgar de una de sus descendientes.
  const blocked = category ? descendantIds(categories, category.id) : new Set<string>()
  const parentOptions = [
    { value: NONE, label: 'Ninguna (categoría principal)' },
    ...flattenTree(categories)
      .filter(({ category: c }) => !blocked.has(c.id))
      .map(({ category: c, depth }) => ({ value: c.id, label: `${' '.repeat(depth)}${c.name}` })),
  ]

  async function onSubmit(v: CategoryValues) {
    setServerError(null)
    try {
      await saveCategory.mutateAsync({
        id: category?.id,
        slug: slugify(v.name, 80) || 'categoria',
        category: { name: v.name, parent_id: v.parentId === NONE ? null : v.parentId, description: v.description || null, is_active: v.isActive },
      })
      toast.success(category ? 'Categoría guardada.' : 'Categoría creada.')
      onClose()
    } catch (e) {
      setServerError(catalogError(e, 'categoría'))
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-4">
        <TextField id="c-name" label="Nombre" error={errors.name?.message} {...form.register('name')} />
        <Controller
          control={form.control}
          name="parentId"
          render={({ field }) => (
            <SelectField id="c-parent" label="Categoría madre" value={field.value} onChange={field.onChange} options={parentOptions} />
          )}
        />
        <TextareaField id="c-desc" label="Descripción (opcional)" rows={2} error={errors.description?.message} {...form.register('description')} />
        <Controller control={form.control} name="isActive" render={({ field }) => <ActiveSwitch id="c-active" checked={field.value} onChange={field.onChange} />} />
        <FormAlert message={serverError} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <PendingButton type="submit" pending={isSubmitting} pendingText="Guardando…">
            {category ? 'Guardar' : 'Crear categoría'}
          </PendingButton>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}

export function CategoryDialog(props: Props) {
  return (
    <Dialog open onOpenChange={(o) => !o && props.onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{props.category ? 'Editar categoría' : 'Nueva categoría'}</DialogTitle>
          <DialogDescription>Desactivar una categoría no borra sus productos.</DialogDescription>
        </DialogHeader>
        <CategoryForm {...props} />
      </DialogContent>
    </Dialog>
  )
}
