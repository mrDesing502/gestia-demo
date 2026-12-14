import { CircleCheckIcon, PackageXIcon, TriangleAlertIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { formatQuantity } from '@/lib/format'
import { cn } from '@/lib/utils'
import { inventoryError } from './errors'
import { parseMinStock } from './schemas'
import { levelPercent } from './stock-rows'
import type { StockStatus } from './types'

export function StockBadge({ status }: { status: StockStatus }) {
  if (status === 'low') {
    return (
      <Badge className="bg-warning-subtle text-warning">
        <TriangleAlertIcon aria-hidden="true" />
        Bajo mínimo
      </Badge>
    )
  }
  if (status === 'out') {
    return (
      <Badge className="bg-destructive-subtle text-destructive">
        <PackageXIcon aria-hidden="true" />
        Sin existencias
      </Badge>
    )
  }
  return (
    <Badge className="bg-success-subtle text-success">
      <CircleCheckIcon aria-hidden="true" />
      Disponible
    </Badge>
  )
}

const BAR_TONE: Record<StockStatus, string> = { ok: 'bg-success', low: 'bg-warning', out: 'bg-destructive' }

/** Barra de nivel: el mínimo queda en la mitad. El estado también va escrito en la insignia. */
export function LevelBar({ quantity, minStock, status }: { quantity: number; minStock: number; status: StockStatus }) {
  const pct = levelPercent(quantity, minStock)
  return (
    <div
      role="img"
      aria-label={minStock > 0 ? `${formatQuantity(quantity)} de ${formatQuantity(minStock)} de mínimo` : `${formatQuantity(quantity)} existencias, sin mínimo`}
      className="h-1.5 w-full min-w-16 rounded-full bg-muted"
    >
      <div className={cn('h-full rounded-full', BAR_TONE[status])} style={{ width: `${pct}%` }} />
    </div>
  )
}

type MinInputProps = {
  label: string
  value: number
  /** Staff o vista "todas las bodegas": solo lectura */
  readOnly: boolean
  onSave: (value: number) => Promise<void>
}

/** Mínimo editable en la tabla: Enter o salir del campo guarda; Esc deshace. */
export function MinInput({ label, value, readOnly, onSave }: MinInputProps) {
  const [text, setText] = useState(formatQuantity(value).replaceAll(',', ''))
  const [saving, setSaving] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const original = formatQuantity(value).replaceAll(',', '')

  if (readOnly) return <span className="tabular-nums">{formatQuantity(value)}</span>

  async function commit() {
    if (saving || text === original) return
    const parsed = parseMinStock(text)
    if (parsed === null) {
      setInvalid(true)
      toast.error('El mínimo debe ser un número de 0 o más, con hasta 3 decimales.')
      return
    }
    setInvalid(false)
    setSaving(true)
    try {
      await onSave(parsed)
      toast.success('Mínimo guardado.')
    } catch (e) {
      setText(original)
      toast.error(inventoryError(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Input
      inputMode="decimal"
      aria-label={label}
      aria-invalid={invalid || undefined}
      disabled={saving}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => void commit()}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') {
          setText(original)
          setInvalid(false)
        }
      }}
      className="h-8 w-20 text-right tabular-nums"
    />
  )
}
