import { SearchIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { FilterChip as Chip } from '@/components/filter-chip'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { flattenTree } from './category-tree'
import type { Brand, Category, ProductFilters, StatusFilter } from './types'

const ALL = '__all'

type Props = {
  filters: ProductFilters
  categories: Category[]
  brands: Brand[]
  onChange: (patch: Partial<ProductFilters>) => void
}

export function ProductFiltersBar({ filters, categories, brands, onChange }: Props) {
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

  const toggleStatus = (target: Exclude<StatusFilter, 'todos'>) => onChange({ status: filters.status === target ? 'todos' : target })

  return (
    <div className="flex flex-wrap items-center gap-2" role="search">
      <div className="relative w-full sm:w-80">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          type="search"
          aria-label="Buscar productos"
          placeholder="Buscar por nombre, SKU o código de barras"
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
                {`${' '.repeat(depth)}${category.name}`}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <Select value={filters.brandId ?? ALL} onValueChange={(v) => onChange({ brandId: v === ALL ? null : v })}>
        <SelectTrigger aria-label="Filtrar por marca" className="w-full sm:w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value={ALL}>Todas las marcas</SelectItem>
            {brands.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.name}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <div className="flex flex-wrap gap-2">
        <Chip pressed={filters.status === 'activos'} onClick={() => toggleStatus('activos')}>
          Activos
        </Chip>
        <Chip pressed={filters.status === 'inactivos'} onClick={() => toggleStatus('inactivos')}>
          Inactivos
        </Chip>
        <Chip pressed={filters.servicesOnly} onClick={() => onChange({ servicesOnly: !filters.servicesOnly })}>
          Servicios
        </Chip>
      </div>
    </div>
  )
}
