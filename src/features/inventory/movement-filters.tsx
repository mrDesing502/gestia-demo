import { SearchIcon, XIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { FilterChip } from '@/components/filter-chip'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { MovementFilters, MovementType, Warehouse } from './types'

const ALL = '__all'
const TYPE_CHIPS: MovementType[] = ['in', 'out', 'transfer']
const CHIP_LABELS: Record<MovementType, string> = { in: 'Entradas', out: 'Salidas', transfer: 'Traslados' }

type Props = {
  filters: MovementFilters
  warehouses: Warehouse[]
  /** Nombre de la variante fijada con `?variante=` */
  variantLabel: string | null
  onChange: (patch: Partial<MovementFilters>) => void
}

export function MovementFiltersBar({ filters, warehouses, variantLabel, onChange }: Props) {
  const [text, setText] = useState(filters.q)
  const [prevQ, setPrevQ] = useState(filters.q)
  if (prevQ !== filters.q) {
    setPrevQ(filters.q)
    setText(filters.q)
  }
  useEffect(() => {
    if (text === filters.q) return
    const id = setTimeout(() => onChange({ q: text }), 300)
    return () => clearTimeout(id)
  }, [text, filters.q, onChange])

  return (
    <div className="flex flex-col gap-2" role="search">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            aria-label="Buscar en movimientos"
            placeholder="Buscar producto, SKU o código de barras"
            className="pl-8"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>
        <Select value={filters.warehouseId ?? ALL} onValueChange={(v) => onChange({ warehouseId: v === ALL ? null : v })}>
          <SelectTrigger aria-label="Filtrar por bodega" className="w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL}>Todas las bodegas</SelectItem>
              {warehouses.map((w) => (
                <SelectItem key={w.id} value={w.id}>
                  {w.name}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
          Desde
          <Input type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => onChange({ from: e.target.value })} className="w-40" />
        </label>
        <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
          Hasta
          <Input type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => onChange({ to: e.target.value })} className="w-40" />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {TYPE_CHIPS.map((t) => (
          <FilterChip key={t} pressed={filters.type === t} onClick={() => onChange({ type: filters.type === t ? null : t })}>
            {CHIP_LABELS[t]}
          </FilterChip>
        ))}
        {filters.variantId ? (
          <Button variant="outline" size="sm" onClick={() => onChange({ variantId: null })}>
            {variantLabel ?? 'Una variante'}
            <XIcon data-icon="inline-end" aria-hidden="true" />
            <span className="sr-only">Quitar filtro de variante</span>
          </Button>
        ) : null}
      </div>
    </div>
  )
}
