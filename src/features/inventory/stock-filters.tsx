import { SearchIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { FilterChip } from '@/components/filter-chip'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { flattenTree } from '@/features/catalog/category-tree'
import type { Category } from '@/features/catalog/types'
import type { StockFilter, StockFilters, Warehouse } from './types'

const ALL = '__all'

type Props = {
  filters: StockFilters
  warehouseId: string | null
  warehouses: Warehouse[]
  categories: Category[]
  onChange: (patch: Partial<StockFilters>) => void
}

export function StockFiltersBar({ filters, warehouseId, warehouses, categories, onChange }: Props) {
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

  const toggle = (target: Exclude<StockFilter, 'todos'>) => onChange({ filter: filters.filter === target ? 'todos' : target })

  return (
    <div className="flex flex-wrap items-center gap-2" role="search">
      <Select value={warehouseId ?? ALL} onValueChange={(v) => onChange({ warehouseId: v === ALL ? null : v })}>
        <SelectTrigger aria-label="Bodega" className="w-full sm:w-60">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {warehouses.map((w) => (
              <SelectItem key={w.id} value={w.id}>
                {w.name}
                {w.is_default ? ' (principal)' : w.is_active ? '' : ' (inactiva)'}
              </SelectItem>
            ))}
            <SelectItem value={ALL}>Todas las bodegas</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
      <div className="relative w-full sm:w-80">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          type="search"
          aria-label="Buscar en existencias"
          placeholder="Buscar producto, SKU o código de barras"
          className="pl-8"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      <Select value={filters.categoryId ?? ALL} onValueChange={(v) => onChange({ categoryId: v === ALL ? null : v })}>
        <SelectTrigger aria-label="Filtrar por categoría" className="w-full sm:w-48">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value={ALL}>Todas las categorías</SelectItem>
            {flattenTree(categories).map(({ category, depth }) => (
              <SelectItem key={category.id} value={category.id}>
                {`${' '.repeat(depth)}${category.name}`}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <div className="flex flex-wrap gap-2">
        <FilterChip pressed={filters.filter === 'bajo'} onClick={() => toggle('bajo')}>
          Bajo mínimo
        </FilterChip>
        <FilterChip pressed={filters.filter === 'sin'} onClick={() => toggle('sin')}>
          Sin existencias
        </FilterChip>
      </div>
    </div>
  )
}
