import { PlusIcon, TagsIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormAlert } from '@/components/form-alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { canManage } from '@/config/roles'
import { useActiveBusiness } from '@/features/business/business-context'
import { errorMessage } from '@/lib/errors'
import { CategoryDialog } from './category-dialog'
import { flattenTree } from './category-tree'
import { useCatalogMutations, useCategoriesQuery, useProductCountsQuery } from './catalog-queries'
import { TaxonomyRow } from './taxonomy-row'
import type { Category } from './types'

export default function CategoriesPage() {
  const { org, role } = useActiveBusiness()
  const categories = useCategoriesQuery(org.id)
  const counts = useProductCountsQuery(org.id)
  const { saveCategory } = useCatalogMutations(org.id)
  const [editing, setEditing] = useState<{ category: Category | null } | null>(null)
  const canEdit = canManage(role)
  const nodes = flattenTree(categories.data ?? [])

  async function toggle(c: Category, active: boolean) {
    try {
      await saveCategory.mutateAsync({
        id: c.id,
        slug: c.slug,
        category: { name: c.name, parent_id: c.parent_id, description: c.description, is_active: active },
      })
      toast.success(active ? 'Categoría activada.' : 'Categoría desactivada.')
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="text-base font-semibold">Categorías</CardTitle>
          <CardDescription>Ordenan el catálogo y los filtros. Desactivar una no borra sus productos.</CardDescription>
        </div>
        {canEdit ? (
          <Button size="sm" onClick={() => setEditing({ category: null })}>
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            Nueva categoría
          </Button>
        ) : null}
      </CardHeader>
      <CardContent>
        {categories.error ? <FormAlert message={`No pudimos cargar las categorías. ${errorMessage(categories.error)}`} /> : null}
        {categories.isPending ? (
          <div className="flex flex-col gap-2" role="status" aria-label="Cargando categorías">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : nodes.length === 0 && !categories.error ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <TagsIcon className="size-8 text-muted-foreground" aria-hidden="true" />
            <p className="font-medium">Aún no hay categorías</p>
            <p className="text-sm text-muted-foreground">{canEdit ? 'Usa «Nueva categoría» para crear la primera.' : 'Cuando el equipo las cree, aparecerán aquí.'}</p>
          </div>
        ) : (
          <ul className="flex flex-col divide-y" aria-label="Categorías">
            {nodes.map(({ category, depth }) => (
              <TaxonomyRow
                key={category.id}
                name={category.name}
                depth={depth}
                active={category.is_active}
                count={counts.data?.byCategory.get(category.id) ?? 0}
                canEdit={canEdit}
                busy={saveCategory.isPending}
                onEdit={() => setEditing({ category })}
                onToggle={(a) => void toggle(category, a)}
              />
            ))}
          </ul>
        )}
      </CardContent>
      {editing ? <CategoryDialog orgId={org.id} categories={categories.data ?? []} category={editing.category} onClose={() => setEditing(null)} /> : null}
    </Card>
  )
}
