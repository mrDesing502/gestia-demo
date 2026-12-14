import { XIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { SearchCombobox } from '@/components/search-combobox'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { useSuppliersQuery } from '@/features/suppliers/supplier-queries'
import type { Supplier } from '@/features/suppliers/types'

type Props = { orgId: string; supplier: Supplier | null; onChange: (supplier: Supplier | null) => void; error?: string }

function SupplierOption({ s }: { s: Supplier }) {
  return (
    <span className="flex items-start justify-between gap-2">
      <span className="min-w-0">
        <span className="block truncate font-medium">{s.name}</span>
        <span className="block text-xs text-muted-foreground">
          NIT {s.nit}
          {s.phone ? ` · ${s.phone}` : ''}
        </span>
      </span>
      {s.is_active ? null : (
        <Badge variant="secondary" className="shrink-0">
          Inactivo
        </Badge>
      )}
    </span>
  )
}

/** Buscador de proveedores activos por nombre, NIT o teléfono. */
export function SupplierPicker({ orgId, supplier, onChange, error }: Props) {
  const [text, setText] = useState('')
  const [term, setTerm] = useState('')
  useEffect(() => {
    const t = setTimeout(() => setTerm(text), 250)
    return () => clearTimeout(t)
  }, [text])
  const search = useSuppliersQuery(orgId, { q: term, filter: 'activos' }, 8)

  if (supplier) {
    return (
      <Field data-invalid={error ? true : undefined}>
        <FieldLabel>Proveedor</FieldLabel>
        <div className="flex min-h-9 items-center justify-between gap-2 rounded-lg border bg-card py-1 pr-1 pl-3">
          <SupplierOption s={supplier} />
          <Button type="button" variant="ghost" size="icon-sm" onClick={() => onChange(null)} aria-label="Cambiar proveedor">
            <XIcon aria-hidden="true" />
          </Button>
        </div>
      </Field>
    )
  }

  return (
    <SearchCombobox
      label="Proveedor"
      placeholder="Nombre, NIT o teléfono"
      text={text}
      onTextChange={setText}
      items={search.data?.rows ?? []}
      getKey={(s) => s.id}
      renderItem={(s) => <SupplierOption s={s} />}
      onSelect={(s) => {
        onChange(s)
        setText('')
        setTerm('')
      }}
      loading={search.isFetching}
      emptyText="No encontramos proveedores activos con ese texto. Créalo en Proveedores."
      error={error}
    />
  )
}
