import { Link } from 'react-router-dom'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ImagePreview } from '@/features/catalog/form-fields'
import { formatQuantity } from '@/lib/format'
import { LevelBar, MinInput, StockBadge } from './stock-parts'
import type { StockRow } from './types'

type Props = {
  rows: StockRow[]
  /** Con una bodega elegida y permiso, el mínimo se edita en la tabla */
  canEditMin: boolean
  onSaveMin: (row: StockRow, value: number) => Promise<void>
}

function Name({ row }: { row: StockRow }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <ImagePreview url={row.imageUrl ?? ''} className="size-9" iconClassName="size-4" />
      <div className="min-w-0">
        <Link to={`/catalogo/${row.productId}`} className="font-medium hover:underline focus-visible:underline">
          {row.productName}
        </Link>
        <div className="flex gap-2 text-xs text-muted-foreground">
          <span>{row.name}</span>
          {row.sku ? <span className="font-mono">{row.sku}</span> : null}
        </div>
      </div>
    </div>
  )
}

function historyLink(row: StockRow) {
  return `/inventario/movimientos?variante=${row.id}`
}

export function StockTable({ rows, canEditMin, onSaveMin }: Props) {
  return (
    <Table aria-label="Existencias" className="hidden md:table">
      <TableHeader>
        <TableRow>
          <TableHead>Producto · variante</TableHead>
          <TableHead className="text-right">Existencias</TableHead>
          <TableHead className="w-36">Nivel</TableHead>
          <TableHead className="text-right">Mínimo</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead className="text-right">
            <span className="sr-only">Acciones</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell>
              <Name row={row} />
            </TableCell>
            <TableCell className="text-right font-semibold tabular-nums">{formatQuantity(row.quantity)}</TableCell>
            <TableCell>
              <LevelBar quantity={row.quantity} minStock={row.minStock} status={row.status} />
            </TableCell>
            <TableCell className="text-right">
              <MinInput
                key={`${row.id}-${row.minStock}`}
                label={`Mínimo de ${row.productName} ${row.name}`}
                value={row.minStock}
                readOnly={!canEditMin}
                onSave={(v) => onSaveMin(row, v)}
              />
            </TableCell>
            <TableCell>
              <StockBadge status={row.status} />
            </TableCell>
            <TableCell className="text-right">
              <Link to={historyLink(row)} className="text-xs text-primary hover:underline">
                Movimientos
              </Link>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function StockCards({ rows, canEditMin, onSaveMin }: Props) {
  return (
    <ul className="flex flex-col divide-y md:hidden" aria-label="Existencias">
      {rows.map((row) => (
        <li key={row.id} className="flex flex-col gap-2 p-3">
          <div className="flex items-start justify-between gap-2">
            <Name row={row} />
            <StockBadge status={row.status} />
          </div>
          <LevelBar quantity={row.quantity} minStock={row.minStock} status={row.status} />
          <div className="flex items-center justify-between gap-3 text-sm">
            <div>
              <span className="text-xs text-muted-foreground">Existencias </span>
              <span className="font-semibold tabular-nums">{formatQuantity(row.quantity)}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Mínimo</span>
              <MinInput
                key={`${row.id}-${row.minStock}`}
                label={`Mínimo de ${row.productName} ${row.name}`}
                value={row.minStock}
                readOnly={!canEditMin}
                onSave={(v) => onSaveMin(row, v)}
              />
            </div>
          </div>
          <Link to={historyLink(row)} className="text-xs text-primary hover:underline">
            Ver movimientos
          </Link>
        </li>
      ))}
    </ul>
  )
}
