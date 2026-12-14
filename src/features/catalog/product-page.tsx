import { ChevronLeftIcon } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { FormAlert } from '@/components/form-alert'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { canManage } from '@/config/roles'
import { useActiveBusiness } from '@/features/business/business-context'
import { errorMessage } from '@/lib/errors'
import { useProductQuery } from './catalog-queries'
import { ProductForm } from './product-form'
import { VariantsCard } from './variants-card'

function Back() {
  return (
    <Button asChild variant="ghost" size="sm" className="self-start">
      <Link to="/catalogo">
        <ChevronLeftIcon data-icon="inline-start" aria-hidden="true" />
        Catálogo
      </Link>
    </Button>
  )
}

/** Crear (sin :id) o ver/editar un producto con sus variantes. */
export default function ProductPage({ mode }: { mode: 'new' | 'edit' }) {
  const { org, role } = useActiveBusiness()
  const { id } = useParams()
  const manage = canManage(role)
  const query = useProductQuery(org.id, mode === 'edit' ? id : undefined)

  if (mode === 'new') {
    if (!manage) return <Navigate to="/catalogo" replace />
    return (
      <section className="flex flex-col gap-4">
        <Back />
        <h1 className="text-xl font-semibold">Nuevo producto</h1>
        <ProductForm readOnly={false} />
      </section>
    )
  }

  if (query.isPending) {
    return (
      <section className="flex flex-col gap-4" role="status" aria-label="Cargando producto">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </section>
    )
  }
  if (query.error || !query.data) {
    return (
      <section className="flex flex-col gap-4">
        <Back />
        <FormAlert message={query.error ? `No pudimos cargar el producto. ${errorMessage(query.error)}` : 'No encontramos ese producto. Puede que se haya eliminado.'} />
      </section>
    )
  }
  const product = query.data
  return (
    <section className="flex flex-col gap-4">
      <Back />
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">{product.name}</h1>
        <StatusBadge active={product.is_active} />
        {manage ? null : <span className="text-sm text-muted-foreground">Solo lectura</span>}
      </header>
      <ProductForm key={`${product.id}-${product.updated_at}`} product={product} readOnly={!manage} />
      <VariantsCard orgId={org.id} product={product} canEdit={manage} showCost={manage} />
    </section>
  )
}
