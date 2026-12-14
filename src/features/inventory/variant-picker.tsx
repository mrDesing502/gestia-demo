import { SearchIcon, XIcon } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { ImagePreview } from '@/features/catalog/form-fields'
import { useVariantSearchQuery } from './inventory-queries'
import type { StockVariant } from './types'

type Props = { orgId: string; value: StockVariant | null; onChange: (v: StockVariant | null) => void; error?: string }

function VariantLine({ v }: { v: StockVariant }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <ImagePreview url={v.imageUrl ?? ''} className="size-8" iconClassName="size-4" />
      <span className="min-w-0">
        <span className="block truncate font-medium">{v.productName}</span>
        <span className="flex gap-2 text-xs text-muted-foreground">
          <span>{v.name}</span>
          {v.sku ? <span className="font-mono">{v.sku}</span> : null}
        </span>
      </span>
    </span>
  )
}

/** Buscador de variantes: escribe 2 letras o más y elige de la lista. */
export function VariantPicker({ orgId, value, onChange, error }: Props) {
  const id = useId()
  const [text, setText] = useState('')
  const [term, setTerm] = useState('')
  useEffect(() => {
    const t = setTimeout(() => setTerm(text), 250)
    return () => clearTimeout(t)
  }, [text])
  const search = useVariantSearchQuery(orgId, term)
  const results = search.data ?? []
  const searching = term.trim().length >= 2

  if (value) {
    return (
      <Field>
        <FieldLabel>Producto · variante</FieldLabel>
        <div className="flex items-center justify-between gap-2 rounded-lg border bg-card p-2">
          <VariantLine v={value} />
          <Button type="button" variant="ghost" size="icon-sm" onClick={() => onChange(null)} aria-label="Cambiar producto">
            <XIcon aria-hidden="true" />
          </Button>
        </div>
      </Field>
    )
  }

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>Producto · variante</FieldLabel>
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          id={id}
          type="search"
          autoComplete="off"
          placeholder="Busca por nombre, SKU o código de barras"
          className="pl-8"
          aria-invalid={error ? true : undefined}
          aria-controls={`${id}-list`}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      {error ? <FieldError>{error}</FieldError> : null}
      <div id={`${id}-list`} aria-live="polite">
        {searching && search.isFetching && results.length === 0 ? <Skeleton className="h-10 w-full" /> : null}
        {searching && !search.isFetching && results.length === 0 ? (
          <p className="py-1 text-sm text-muted-foreground">No encontramos variantes activas con ese texto. Los servicios no llevan existencias.</p>
        ) : null}
        {results.length > 0 ? (
          <ul className="flex flex-col divide-y rounded-lg border" aria-label="Resultados">
            {results.map((v) => (
              <li key={v.id}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(v)
                    setText('')
                    setTerm('')
                  }}
                  className="w-full p-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                >
                  <VariantLine v={v} />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Field>
  )
}
