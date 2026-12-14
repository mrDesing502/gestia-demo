import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PackageIcon, ReceiptTextIcon, UserIcon } from 'lucide-react'
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { parseModules } from '@/config/modules'
import { useActiveBusiness } from '@/features/business/business-context'
import { useNavItems } from '@/features/shell/use-nav-items'
import { formatDate } from '@/lib/format'
import { MIN_CHARS, safeTerm, useGlobalSearch } from './search-queries'

const DEBOUNCE_MS = 250

function useDebounced(value: string, ms: number): string {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return debounced
}

/** Paleta ⌘K: ir a pantallas y buscar productos, clientes y ventas del negocio activo. */
export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate()
  const { org, role } = useActiveBusiness()
  const navItems = useNavItems()
  const [input, setInput] = useState('')
  const debounced = useDebounced(input, DEBOUNCE_MS)

  const modules = parseModules(org.modules)
  const scope = { orgId: org.id, products: modules.catalogo, customers: modules.crm, sales: modules.ventas && role !== 'staff' }
  const typed = safeTerm(input)
  const searching = typed.length >= MIN_CHARS
  const { data, isFetching, isError } = useGlobalSearch(scope, debounced, open)
  const pending = searching && (isFetching || safeTerm(debounced) !== typed)

  const handleOpenChange = (next: boolean) => {
    if (!next) setInput('')
    onOpenChange(next)
  }
  const go = (to: string) => {
    handleOpenChange(false)
    navigate(to)
  }

  const needle = input.trim().toLowerCase()
  const screens = needle ? navItems.filter((i) => i.label.toLowerCase().includes(needle)) : navItems
  const results = searching ? data : undefined
  const total = (results?.products.length ?? 0) + (results?.customers.length ?? 0) + (results?.sales.length ?? 0)
  const showEmpty = screens.length === 0 && !pending && !isError && (!searching || total === 0)

  return (
    <CommandDialog open={open} onOpenChange={handleOpenChange} title="Buscar" description="Ir a una pantalla o buscar ventas, clientes y productos">
      <Command shouldFilter={false}>
      <CommandInput value={input} onValueChange={setInput} placeholder="Buscar pantallas, ventas, clientes o productos…" />
      <CommandList>
        {showEmpty ? <CommandEmpty>Sin resultados</CommandEmpty> : null}
        {screens.length > 0 ? (
          <CommandGroup heading="Ir a">
            {screens.map((item) => (
              <CommandItem key={item.to} value={`ir-${item.to}`} onSelect={() => go(item.to)}>
                <item.icon aria-hidden="true" />
                {item.label}
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {results?.products.length ? (
          <CommandGroup heading="Productos">
            {results.products.map((p) => (
              <CommandItem key={p.id} value={`producto-${p.id}`} onSelect={() => go(`/catalogo/${p.id}`)}>
                <PackageIcon aria-hidden="true" />
                <span className="truncate">{p.name}</span>
                {p.sku ? <span className="ml-auto shrink-0 text-xs text-muted-foreground">{p.sku}</span> : null}
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {results?.customers.length ? (
          <CommandGroup heading="Clientes">
            {results.customers.map((c) => (
              <CommandItem key={c.id} value={`cliente-${c.id}`} onSelect={() => go(`/clientes/${c.id}`)}>
                <UserIcon aria-hidden="true" />
                <span className="truncate">{c.name}</span>
                {c.detail ? <span className="ml-auto shrink-0 text-xs text-muted-foreground">{c.detail}</span> : null}
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {results?.sales.length ? (
          <CommandGroup heading="Ventas">
            {results.sales.map((s) => (
              <CommandItem key={s.id} value={`venta-${s.id}`} onSelect={() => go(`/ventas/${s.id}`)}>
                <ReceiptTextIcon aria-hidden="true" />
                <span className="truncate">
                  {s.saleNumber} · {s.customerName}
                </span>
                <span className="ml-auto shrink-0 text-xs text-muted-foreground">{formatDate(s.createdAt)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {pending ? (
          <div role="status" className="px-3 py-2 text-sm text-muted-foreground">
            Buscando…
          </div>
        ) : null}
        {isError && searching ? (
          <div role="alert" className="px-3 py-2 text-sm text-muted-foreground">
            No se pudo buscar. Inténtalo de nuevo.
          </div>
        ) : null}
      </CommandList>
      </Command>
    </CommandDialog>
  )
}
