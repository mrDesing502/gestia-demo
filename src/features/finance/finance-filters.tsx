import { FilterChip } from '@/components/filter-chip'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  AUTO_CATEGORY_LABELS,
  FINANCE_METHODS,
  FINANCE_METHOD_LABELS,
  MOVEMENT_TYPES,
  MOVEMENT_TYPE_LABELS,
  type FinanceFilters,
} from './types'

const ALL = '__all__'

type Props = { filters: FinanceFilters; manualCategories: string[]; onChange: (patch: Partial<FinanceFilters>) => void }

export function FinanceFiltersBar({ filters, manualCategories, onChange }: Props) {
  const auto = Object.keys(AUTO_CATEGORY_LABELS)
  const manual = manualCategories.filter((c) => !auto.includes(c))
  // Una categoría que viene de la URL debe poder mostrarse aunque ya no tenga movimientos.
  const extra = filters.category && !auto.includes(filters.category) && !manual.includes(filters.category) ? [filters.category] : []

  return (
    <div className="flex flex-col gap-2" role="search">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
          Desde
          <Input type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => onChange({ from: e.target.value })} className="w-40" />
        </label>
        <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
          Hasta
          <Input type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => onChange({ to: e.target.value })} className="w-40" />
        </label>
        <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
          Categoría
          <Select value={filters.category || ALL} onValueChange={(v) => onChange({ category: v === ALL ? '' : v })}>
            <SelectTrigger className="w-52" aria-label="Filtrar por categoría">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ALL}>Todas</SelectItem>
                {auto.map((c) => (
                  <SelectItem key={c} value={c}>
                    {AUTO_CATEGORY_LABELS[c]}
                  </SelectItem>
                ))}
                {[...manual, ...extra].map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">Tipo</span>
        <FilterChip pressed={filters.type === null} onClick={() => onChange({ type: null })}>
          Todos
        </FilterChip>
        {MOVEMENT_TYPES.map((t) => (
          <FilterChip key={t} pressed={filters.type === t} onClick={() => onChange({ type: filters.type === t ? null : t })}>
            {MOVEMENT_TYPE_LABELS[t]}
          </FilterChip>
        ))}
        <span className="ml-2 text-sm text-muted-foreground">Método</span>
        {FINANCE_METHODS.map((m) => (
          <FilterChip key={m} pressed={filters.method === m} onClick={() => onChange({ method: filters.method === m ? null : m })}>
            {FINANCE_METHOD_LABELS[m]}
          </FilterChip>
        ))}
      </div>
    </div>
  )
}
