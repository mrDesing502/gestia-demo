import { PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { FormAlert } from '@/components/form-alert'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { errorMessage } from '@/lib/errors'
import { formatGTQ } from '@/lib/format'
import { useVariantsQuery } from './catalog-queries'
import { margin } from './money'
import { optionsSummary } from './options'
import type { Product, Variant } from './types'
import { VariantDialog } from './variant-dialog'

type Props = { orgId: string; product: Product; canEdit: boolean; showCost: boolean }

function MarginCell({ v }: { v: Variant }) {
  const m = margin(v.cost, v.price)
  return <>{m ? `${m.percent} %` : '—'}</>
}

export function VariantsCard({ orgId, product, canEdit, showCost }: Props) {
  const variants = useVariantsQuery(orgId, product.id)
  const [editing, setEditing] = useState<{ variant: Variant | null } | null>(null)
  const list = variants.data ?? []

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="text-base font-semibold">Variantes</CardTitle>
          <CardDescription>Cada variante tiene su SKU, código de barras y precios.</CardDescription>
        </div>
        {canEdit ? (
          <Button variant="outline" size="sm" onClick={() => setEditing({ variant: null })}>
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            Agregar variante
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {variants.error ? <FormAlert message={`No pudimos cargar las variantes. ${errorMessage(variants.error)}`} /> : null}
        {variants.isPending ? (
          <div className="flex flex-col gap-2" role="status" aria-label="Cargando variantes">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : list.length === 0 && !variants.error ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Este producto aún no tiene variantes.</p>
        ) : (
          <>
            <Table aria-label="Variantes" className="hidden md:table">
              <TableHeader>
                <TableRow>
                  <TableHead>Variante</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Código de barras</TableHead>
                  {showCost ? <TableHead className="text-right">Costo</TableHead> : null}
                  <TableHead className="text-right">Precio</TableHead>
                  <TableHead className="text-right">Mayorista</TableHead>
                  {showCost ? <TableHead className="text-right">Margen</TableHead> : null}
                  <TableHead>Estado</TableHead>
                  {canEdit ? (
                    <TableHead className="text-right">
                      <span className="sr-only">Acciones</span>
                    </TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell>
                      <div className="font-medium">{v.name}</div>
                      <div className="text-xs text-muted-foreground">{optionsSummary(v.options)}</div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{v.sku ?? '—'}</TableCell>
                    <TableCell className="font-mono text-xs">{v.barcode ?? '—'}</TableCell>
                    {showCost ? <TableCell className="text-right tabular-nums">{formatGTQ(v.cost)}</TableCell> : null}
                    <TableCell className="text-right tabular-nums">{formatGTQ(v.price)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatGTQ(v.wholesale_price)}</TableCell>
                    {showCost ? (
                      <TableCell className="text-right tabular-nums">
                        <MarginCell v={v} />
                      </TableCell>
                    ) : null}
                    <TableCell>
                      <StatusBadge active={v.is_active} />
                    </TableCell>
                    {canEdit ? (
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => setEditing({ variant: v })}>
                          Editar<span className="sr-only"> variante {v.name}</span>
                        </Button>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <ul className="flex flex-col divide-y md:hidden" aria-label="Variantes">
              {list.map((v) => (
                <li key={v.id} className="flex flex-col gap-1 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">{v.name}</p>
                      <p className="text-xs text-muted-foreground">{optionsSummary(v.options)}</p>
                    </div>
                    <StatusBadge active={v.is_active} />
                  </div>
                  <p className="font-mono text-xs text-muted-foreground">{[v.sku, v.barcode].filter(Boolean).join(' · ')}</p>
                  <p className="text-sm tabular-nums">
                    {showCost ? `Costo ${formatGTQ(v.cost)} · ` : ''}Precio {formatGTQ(v.price)} · Mayorista {formatGTQ(v.wholesale_price)}
                  </p>
                  {canEdit ? (
                    <Button variant="outline" size="sm" className="mt-1 self-start" onClick={() => setEditing({ variant: v })}>
                      Editar<span className="sr-only"> variante {v.name}</span>
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
      {editing ? (
        <VariantDialog
          open
          onOpenChange={(o) => !o && setEditing(null)}
          orgId={orgId}
          product={product}
          variant={editing.variant}
          first={list.length === 0}
        />
      ) : null}
    </Card>
  )
}
