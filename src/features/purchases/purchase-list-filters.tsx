import { SearchIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { FilterChip } from '@/components/filter-chip'
import { Input } from '@/components/ui/input'
import { PAYMENT_CHIP_LABELS } from '@/features/sales/list-types'
import { PAYMENT_STATUSES } from '@/features/sales/types'
import { PURCHASE_STATUSES, PURCHASE_STATUS_LABELS, type PurchaseListFilters } from './list-types'

type Props = { filters: PurchaseListFilters; onChange: (patch: Partial<PurchaseListFilters>) => void }

export function PurchaseListFiltersBar({ filters, onChange }: Props) {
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
        <div className="relative w-full sm:w-80">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input type="search" aria-label="Buscar compras" placeholder="Buscar por número o proveedor" className="pl-8" value={text} onChange={(e) => setText(e.target.value)} />
        </div>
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
        <span className="text-sm text-muted-foreground">Estado</span>
        <FilterChip pressed={filters.status === null} onClick={() => onChange({ status: null })}>
          Todas
        </FilterChip>
        {PURCHASE_STATUSES.map((s) => (
          <FilterChip key={s} pressed={filters.status === s} onClick={() => onChange({ status: filters.status === s ? null : s })}>
            {PURCHASE_STATUS_LABELS[s]}
          </FilterChip>
        ))}
        <span className="ml-2 text-sm text-muted-foreground">Pago</span>
        {PAYMENT_STATUSES.map((p) => (
          <FilterChip key={p} pressed={filters.payment === p} onClick={() => onChange({ payment: filters.payment === p ? null : p })}>
            {PAYMENT_CHIP_LABELS[p]}
          </FilterChip>
        ))}
      </div>
    </div>
  )
}
