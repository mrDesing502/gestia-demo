import { Link } from 'react-router-dom'
import { StatusBadge } from '@/components/status-badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { categoryPath } from './category-tree'
import { ImagePreview } from './form-fields'
import { summarize } from './product-summary'
import type { Brand, Category, ProductListRow } from './types'

type Props = { rows: ProductListRow[]; categories: Category[]; brands: Brand[] }

function Thumb({ row }: { row: ProductListRow }) {
  return <ImagePreview url={row.image_url ?? ''} className="size-9" iconClassName="size-4" />
}

function Name({ row, sku }: { row: ProductListRow; sku: string | null }) {
  return (
    <div className="min-w-0">
      <Link to={`/catalogo/${row.id}`} className="font-medium hover:underline focus-visible:underline">
        {row.name}
      </Link>
      <div className="flex gap-2 text-xs text-muted-foreground">
        {sku ? <span className="font-mono">{sku}</span> : null}
        {row.item_type === 'service' ? <span>Servicio</span> : null}
      </div>
    </div>
  )
}

export function ProductTable({ rows, categories, brands }: Props) {
  const brandName = (id: string | null) => brands.find((b) => b.id === id)?.name ?? '—'
  return (
    <Table aria-label="Productos" className="hidden md:table">
      <TableHeader>
        <TableRow>
          <TableHead>Producto</TableHead>
          <TableHead>Marca</TableHead>
          <TableHead>Categoría</TableHead>
          <TableHead className="text-right">Variantes</TableHead>
          <TableHead className="text-right">Precio</TableHead>
          <TableHead className="text-right">Mayorista</TableHead>
          <TableHead>Estado</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          const s = summarize(row)
          return (
            <TableRow key={row.id}>
              <TableCell>
                <div className="flex items-center gap-2.5">
                  <Thumb row={row} />
                  <Name row={row} sku={s.sku} />
                </div>
              </TableCell>
              <TableCell>{brandName(row.brand_id)}</TableCell>
              <TableCell>{categoryPath(categories, row.category_id) || '—'}</TableCell>
              <TableCell className="text-right tabular-nums">{s.variantCount}</TableCell>
              <TableCell className="text-right tabular-nums">{s.price}</TableCell>
              <TableCell className="text-right tabular-nums">{s.wholesale}</TableCell>
              <TableCell>
                <StatusBadge active={row.is_active} />
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

export function ProductCards({ rows, categories, brands }: Props) {
  const brandName = (id: string | null) => brands.find((b) => b.id === id)?.name
  return (
    <ul className="flex flex-col divide-y md:hidden" aria-label="Productos">
      {rows.map((row) => {
        const s = summarize(row)
        const meta = [brandName(row.brand_id), categoryPath(categories, row.category_id)].filter(Boolean).join(' · ')
        return (
          <li key={row.id} className="flex gap-3 p-3">
            <Thumb row={row} />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-start justify-between gap-2">
                <Name row={row} sku={s.sku} />
                <StatusBadge active={row.is_active} />
              </div>
              {meta ? <p className="truncate text-xs text-muted-foreground">{meta}</p> : null}
              <dl className="grid grid-cols-2 gap-x-3 text-xs">
                <div>
                  <dt className="text-muted-foreground">Precio</dt>
                  <dd className="tabular-nums">{s.price}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Mayorista</dt>
                  <dd className="tabular-nums">{s.wholesale}</dd>
                </div>
              </dl>
              <p className="text-xs text-muted-foreground">{s.variantCount === 1 ? '1 variante' : `${s.variantCount} variantes`}</p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
