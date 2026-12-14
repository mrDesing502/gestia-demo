import { useEffect, useState, type Ref } from 'react'
import { ImagePreview } from '@/features/catalog/form-fields'
import { formatGTQ } from '@/lib/format'
import { SearchCombobox } from '@/components/search-combobox'
import { useSellableSearchQuery } from './sales-queries'
import { tariffOf, type PriceTier, type SaleVariant } from './types'

type Props = { orgId: string; tier: PriceTier; onAdd: (variant: SaleVariant) => void; inputRef: Ref<HTMLInputElement> }

/** Buscador de productos y servicios. F2 lo enfoca desde cualquier parte de la pantalla. */
export function ProductSearch({ orgId, tier, onAdd, inputRef }: Props) {
  const [text, setText] = useState('')
  const [term, setTerm] = useState('')
  useEffect(() => {
    const t = setTimeout(() => setTerm(text), 250)
    return () => clearTimeout(t)
  }, [text])
  const search = useSellableSearchQuery(orgId, term)
  return (
    <SearchCombobox
      label="Agregar producto"
      placeholder="Nombre, SKU o código de barras"
      text={text}
      onTextChange={setText}
      items={term.trim().length >= 2 ? (search.data ?? []) : []}
      getKey={(v) => v.id}
      renderItem={(v) => (
        <span className="flex items-center gap-2.5">
          <ImagePreview url={v.imageUrl ?? ''} className="size-8" iconClassName="size-4" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{v.productName}</span>
            <span className="flex gap-2 text-xs text-muted-foreground">
              <span>{v.name}</span>
              {v.sku ? <span className="font-mono">{v.sku}</span> : null}
              {v.isService ? <span>Servicio</span> : null}
            </span>
          </span>
          <span className="shrink-0 tabular-nums">{formatGTQ(tariffOf(v, tier))}</span>
        </span>
      )}
      onSelect={(v) => {
        onAdd(v)
        setText('')
        setTerm('')
      }}
      loading={search.isFetching || text !== term}
      emptyText="No encontramos productos activos con ese texto."
      minChars={2}
      inputRef={inputRef}
      shortcut="F2"
      size="large"
    />
  )
}
