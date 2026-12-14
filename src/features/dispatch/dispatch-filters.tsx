import { FilterChip } from '@/components/filter-chip'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Warehouse } from '@/features/inventory/types'
import { todayInGuatemala } from '@/lib/format'
import type { DispatchFilters } from './dispatch-schema'

const ALL = '__all'

type Props = {
  filters: DispatchFilters
  warehouses: Warehouse[]
  onChange: (patch: Partial<DispatchFilters>) => void
}

export function DispatchFiltersBar({ filters, warehouses, onChange }: Props) {
  const today = todayInGuatemala()
  return (
    <div className="flex flex-wrap items-center gap-2" role="search">
      <Select value={filters.warehouseId ?? ALL} onValueChange={(v) => onChange({ warehouseId: v === ALL ? null : v })}>
        <SelectTrigger aria-label="Filtrar por bodega" className="w-full sm:w-52">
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
        Fecha
        <Input type="date" value={filters.date} onChange={(e) => onChange({ date: e.target.value })} className="w-40" />
      </label>
      <FilterChip pressed={filters.date === today} onClick={() => onChange({ date: filters.date === today ? '' : today })}>
        Hoy
      </FilterChip>
    </div>
  )
}
