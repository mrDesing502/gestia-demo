import { SearchIcon } from 'lucide-react'
import { useId, useState, type KeyboardEvent, type ReactNode, type Ref } from 'react'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

type Props<T> = {
  label: string
  placeholder: string
  /** Texto escrito; el padre lo usa para consultar */
  text: string
  onTextChange: (text: string) => void
  items: T[]
  getKey: (item: T) => string
  renderItem: (item: T) => ReactNode
  onSelect: (item: T) => void
  loading?: boolean
  /** Se muestra cuando ya se buscó y no hay resultados */
  emptyText: string
  /** Solo muestra la lista si hay al menos este texto */
  minChars?: number
  error?: string
  inputRef?: Ref<HTMLInputElement>
  /** Atajo que se muestra a la derecha, por ejemplo "F2" */
  shortcut?: string
  size?: 'default' | 'large'
}

/** Buscador con lista: ↑↓ elige, Enter agrega, Esc cierra (patrón combobox de ARIA). */
export function SearchCombobox<T>({
  label,
  placeholder,
  text,
  onTextChange,
  items,
  getKey,
  renderItem,
  onSelect,
  loading,
  emptyText,
  minChars = 0,
  error,
  inputRef,
  shortcut,
  size = 'default',
}: Props<T>) {
  const id = useId()
  const listId = `${id}-list`
  const [open, setOpen] = useState(false)
  const [activeRaw, setActive] = useState(0)
  const ready = text.trim().length >= minChars
  const showList = open && ready
  // Si la lista se acorta, la opción activa se queda dentro de ella.
  const active = Math.max(0, Math.min(activeRaw, items.length - 1))

  function choose(item: T) {
    onSelect(item)
    setOpen(false)
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((i) => (items.length === 0 ? 0 : (i + 1) % items.length))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setOpen(true)
      setActive((i) => (items.length === 0 ? 0 : (i - 1 + items.length) % items.length))
    } else if (e.key === 'Enter') {
      // Evita que Enter envíe el formulario de la venta.
      e.preventDefault()
      if (showList && items[active]) choose(items[active])
    } else if (e.key === 'Escape' && showList) {
      e.preventDefault()
      e.stopPropagation()
      setOpen(false)
    }
  }

  return (
    <Field data-invalid={error ? true : undefined} className="relative">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          id={id}
          ref={inputRef}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && items[active] ? `${id}-opt-${active}` : undefined}
          aria-invalid={error ? true : undefined}
          autoComplete="off"
          placeholder={placeholder}
          value={text}
          className={cn('pl-8', shortcut && 'pr-10', size === 'large' && 'h-10')}
          onChange={(e) => {
            onTextChange(e.target.value)
            setActive(0)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
        />
        {shortcut ? (
          <kbd className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border px-1 text-xs text-muted-foreground sm:block">{shortcut}</kbd>
        ) : null}
      </div>
      {error ? <FieldError>{error}</FieldError> : null}
      <div id={listId} role="listbox" aria-label={label} hidden={!showList} className="absolute top-full right-0 left-0 z-20 mt-1 overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-card">
        {showList && loading && items.length === 0 ? <Skeleton className="m-2 h-10" /> : null}
        {showList && !loading && items.length === 0 ? <p className="p-3 text-sm text-muted-foreground">{emptyText}</p> : null}
        {items.map((item, i) => (
          <div
            key={getKey(item)}
            id={`${id}-opt-${i}`}
            role="option"
            aria-selected={i === active}
            // mousedown (no click) para elegir antes de que el campo pierda el foco
            onMouseDown={(e) => {
              e.preventDefault()
              choose(item)
            }}
            onMouseEnter={() => setActive(i)}
            className={cn('cursor-pointer border-b px-3 py-2 text-sm last:border-b-0', i === active && 'bg-accent text-accent-foreground')}
          >
            {renderItem(item)}
          </div>
        ))}
      </div>
    </Field>
  )
}
