import { FilterChip } from '@/components/filter-chip'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Member } from '@/features/settings/settings-queries'
import { ACTION_LABELS, AUDIT_ACTIONS, TABLE_LABELS, tableLabel } from './labels'
import type { AuditFilters } from './types'

const ALL = '__all__'

type Props = { filters: AuditFilters; members: Member[]; onChange: (patch: Partial<AuditFilters>) => void }

export function AuditFiltersBar({ filters, members, onChange }: Props) {
  const tables = Object.keys(TABLE_LABELS)
  const extraTable = filters.table && !tables.includes(filters.table) ? [filters.table] : []
  const knownUser = members.some((m) => m.userId === filters.user)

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
        <Select value={filters.table || ALL} onValueChange={(v) => onChange({ table: v === ALL ? '' : v })}>
          <SelectTrigger className="w-48" aria-label="Filtrar por módulo">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL}>Todos los módulos</SelectItem>
              {[...tables, ...extraTable].map((t) => (
                <SelectItem key={t} value={t}>
                  {tableLabel(t)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <Select value={filters.user || ALL} onValueChange={(v) => onChange({ user: v === ALL ? '' : v })}>
          <SelectTrigger className="w-52" aria-label="Filtrar por usuario">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL}>Todos los usuarios</SelectItem>
              {members.map((m) => (
                <SelectItem key={m.userId} value={m.userId}>
                  {m.fullName || 'Usuario sin nombre'}
                </SelectItem>
              ))}
              {filters.user && !knownUser ? <SelectItem value={filters.user}>Otro usuario</SelectItem> : null}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">Acción</span>
        <FilterChip pressed={filters.action === null} onClick={() => onChange({ action: null })}>
          Todas
        </FilterChip>
        {AUDIT_ACTIONS.map((a) => (
          <FilterChip key={a} pressed={filters.action === a} onClick={() => onChange({ action: filters.action === a ? null : a })}>
            {ACTION_LABELS[a]}
          </FilterChip>
        ))}
      </div>
    </div>
  )
}
