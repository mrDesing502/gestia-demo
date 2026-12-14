import { XIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { typeLabel, type Customer } from '@/features/customers/types'
import { SearchCombobox } from '@/components/search-combobox'
import { useCustomerSearchQuery } from './sales-queries'

type Props = { orgId: string; customer: Customer | null; onChange: (customer: Customer | null) => void; error?: string }

function CustomerOption({ c }: { c: Customer }) {
  return (
    <span className="flex items-start justify-between gap-2">
      <span className="min-w-0">
        <span className="block truncate font-medium">{c.name}</span>
        <span className="block text-xs text-muted-foreground">
          NIT {c.nit}
          {c.phone ? ` · ${c.phone}` : ''}
        </span>
      </span>
      <Badge variant="secondary" className="shrink-0">
        {typeLabel(c.customer_type)}
      </Badge>
    </span>
  )
}

/** Buscador de clientes activos por nombre, NIT o teléfono. El cliente define si se cobra tarifa minorista o mayorista. */
export function CustomerPicker({ orgId, customer, onChange, error }: Props) {
  const [text, setText] = useState('')
  const [term, setTerm] = useState('')
  useEffect(() => {
    const t = setTimeout(() => setTerm(text), 250)
    return () => clearTimeout(t)
  }, [text])
  const search = useCustomerSearchQuery(orgId, term)

  if (customer) {
    return (
      <Field>
        <FieldLabel>Cliente</FieldLabel>
        <div className="flex min-h-9 items-center justify-between gap-2 rounded-lg border bg-card py-1 pr-1 pl-3">
          <CustomerOption c={customer} />
          <Button type="button" variant="ghost" size="icon-sm" onClick={() => onChange(null)} aria-label="Cambiar cliente">
            <XIcon aria-hidden="true" />
          </Button>
        </div>
      </Field>
    )
  }

  return (
    <SearchCombobox
      label="Cliente"
      placeholder="Nombre, NIT o teléfono"
      text={text}
      onTextChange={setText}
      items={search.data ?? []}
      getKey={(c) => c.id}
      renderItem={(c) => <CustomerOption c={c} />}
      onSelect={(c) => {
        onChange(c)
        setText('')
        setTerm('')
      }}
      loading={search.isFetching}
      emptyText="No encontramos clientes activos con ese texto. Créalo en Clientes."
      error={error}
    />
  )
}
