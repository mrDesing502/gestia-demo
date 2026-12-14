import { PackageSearchIcon, Trash2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatGTQ } from '@/lib/format'
import { lineAmount, lineIssue } from './line-checks'
import type { PurchaseLine } from './types'

type Props = {
  lines: PurchaseLine[]
  onChange: (variantId: string, patch: Partial<Pick<PurchaseLine, 'qty' | 'cost'>>) => void
  onRemove: (variantId: string) => void
}

function label(line: PurchaseLine, what: string): string {
  return `${what} de ${line.variant.productName} ${line.variant.name}`
}

function NumberInput({ line, field, onChange }: { line: PurchaseLine; field: 'qty' | 'cost'; onChange: Props['onChange'] }) {
  const invalid = lineIssue(line)[field]
  return (
    <Input
      inputMode="decimal"
      autoComplete="off"
      aria-label={label(line, field === 'qty' ? 'Cantidad' : 'Costo unitario')}
      aria-invalid={invalid ? true : undefined}
      value={line[field]}
      onChange={(e) => onChange(line.variant.id, { [field]: e.target.value })}
      className="h-8 w-24 text-right tabular-nums"
    />
  )
}

function Name({ line }: { line: PurchaseLine }) {
  return (
    <span className="min-w-0">
      <span className="block font-medium break-words">{line.variant.productName}</span>
      <span className="block text-xs text-muted-foreground">
        {line.variant.name}
        {line.variant.isService ? ' · Servicio' : ''}
      </span>
    </span>
  )
}

function Remove({ line, onRemove }: { line: PurchaseLine; onRemove: Props['onRemove'] }) {
  return (
    <Button type="button" variant="ghost" size="icon-sm" onClick={() => onRemove(line.variant.id)} aria-label={`Quitar ${line.variant.productName} ${line.variant.name}`}>
      <Trash2Icon aria-hidden="true" />
    </Button>
  )
}

export function PurchaseLines({ lines, onChange, onRemove }: Props) {
  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed bg-card px-6 py-12 text-center">
        <PackageSearchIcon className="size-8 text-muted-foreground" aria-hidden="true" />
        <p className="font-medium">Aún no hay productos</p>
        <p className="max-w-sm text-sm text-muted-foreground">Busca por nombre, SKU o código de barras (F2) y agrégalos a la compra.</p>
      </div>
    )
  }
  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border bg-card shadow-card md:block dark:shadow-none">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-32">SKU</TableHead>
              <TableHead>Producto</TableHead>
              <TableHead className="text-right">Cant.</TableHead>
              <TableHead className="text-right">Costo unit.</TableHead>
              <TableHead className="text-right">Importe</TableHead>
              <TableHead className="w-10">
                <span className="sr-only">Quitar</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lines.map((l) => {
              const total = lineAmount(l)
              return (
                <TableRow key={l.variant.id}>
                  <TableCell className="font-mono text-xs text-muted-foreground">{l.variant.sku ?? '—'}</TableCell>
                  <TableCell className="whitespace-normal">
                    <Name line={l} />
                  </TableCell>
                  <TableCell className="text-right">
                    <NumberInput line={l} field="qty" onChange={onChange} />
                  </TableCell>
                  <TableCell className="text-right">
                    <NumberInput line={l} field="cost" onChange={onChange} />
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{total === null ? '—' : formatGTQ(total)}</TableCell>
                  <TableCell>
                    <Remove line={l} onRemove={onRemove} />
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
      <ul className="flex flex-col gap-2 md:hidden" aria-label="Productos de la compra">
        {lines.map((l) => {
          const total = lineAmount(l)
          return (
            <li key={l.variant.id} className="flex flex-col gap-2 rounded-xl border bg-card p-3 shadow-card dark:shadow-none">
              <div className="flex items-start justify-between gap-2">
                <Name line={l} />
                <Remove line={l} onRemove={onRemove} />
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground">Cantidad</span>
                <NumberInput line={l} field="qty" onChange={onChange} />
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground">Costo unitario</span>
                <NumberInput line={l} field="cost" onChange={onChange} />
              </div>
              <div className="flex items-center justify-between gap-2 border-t pt-2 text-sm">
                <span className="text-muted-foreground">Importe</span>
                <span className="font-medium tabular-nums">{total === null ? '—' : formatGTQ(total)}</span>
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}
