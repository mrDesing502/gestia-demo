import { PlusIcon, TagIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormAlert } from '@/components/form-alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { canManage } from '@/config/roles'
import { useActiveBusiness } from '@/features/business/business-context'
import { errorMessage } from '@/lib/errors'
import { BrandDialog } from './brand-dialog'
import { useBrandsQuery, useCatalogMutations, useProductCountsQuery } from './catalog-queries'
import { TaxonomyRow } from './taxonomy-row'
import type { Brand } from './types'

export default function BrandsPage() {
  const { org, role } = useActiveBusiness()
  const brands = useBrandsQuery(org.id)
  const counts = useProductCountsQuery(org.id)
  const { saveBrand } = useCatalogMutations(org.id)
  const [editing, setEditing] = useState<{ brand: Brand | null } | null>(null)
  const canEdit = canManage(role)
  const list = brands.data ?? []

  async function toggle(b: Brand, active: boolean) {
    try {
      await saveBrand.mutateAsync({ id: b.id, slug: b.slug, brand: { name: b.name, is_active: active } })
      toast.success(active ? 'Marca activada.' : 'Marca desactivada.')
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="text-base font-semibold">Marcas</CardTitle>
          <CardDescription>Sirven para filtrar el catálogo. Desactivar una no borra sus productos.</CardDescription>
        </div>
        {canEdit ? (
          <Button size="sm" onClick={() => setEditing({ brand: null })}>
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            Nueva marca
          </Button>
        ) : null}
      </CardHeader>
      <CardContent>
        {brands.error ? <FormAlert message={`No pudimos cargar las marcas. ${errorMessage(brands.error)}`} /> : null}
        {brands.isPending ? (
          <div className="flex flex-col gap-2" role="status" aria-label="Cargando marcas">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : list.length === 0 && !brands.error ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <TagIcon className="size-8 text-muted-foreground" aria-hidden="true" />
            <p className="font-medium">Aún no hay marcas</p>
            <p className="text-sm text-muted-foreground">{canEdit ? 'Usa «Nueva marca» para crear la primera.' : 'Cuando el equipo las cree, aparecerán aquí.'}</p>
          </div>
        ) : (
          <ul className="flex flex-col divide-y" aria-label="Marcas">
            {list.map((b) => (
              <TaxonomyRow
                key={b.id}
                name={b.name}
                active={b.is_active}
                count={counts.data?.byBrand.get(b.id) ?? 0}
                canEdit={canEdit}
                busy={saveBrand.isPending}
                onEdit={() => setEditing({ brand: b })}
                onToggle={(a) => void toggle(b, a)}
              />
            ))}
          </ul>
        )}
      </CardContent>
      {editing ? <BrandDialog orgId={org.id} brand={editing.brand} onClose={() => setEditing(null)} /> : null}
    </Card>
  )
}
