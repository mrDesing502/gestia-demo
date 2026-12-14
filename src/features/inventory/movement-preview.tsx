import { ArrowRightIcon } from 'lucide-react'
import { formatQuantity } from '@/lib/format'
import { StockBadge } from './stock-parts'
import { levelOf } from './stock-rows'
import { stockStatus, type MovementType, type StockLevel, type Warehouse } from './types'

type Props = {
  type: MovementType
  quantity: number | null
  source: Warehouse | undefined
  target: Warehouse | undefined
  levels: StockLevel[]
}

function Row({ name, before, after, min }: { name: string; before: number; after: number | null; min: number }) {
  const status = after === null ? null : stockStatus(after, min)
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-muted-foreground">{name}</span>
      <span className="flex flex-wrap items-center gap-2 tabular-nums">
        {formatQuantity(before)}
        <ArrowRightIcon className="size-3.5 text-muted-foreground" aria-label="pasa a" role="img" />
        <b className={after !== null && after < 0 ? 'text-destructive' : undefined}>{after === null ? '—' : formatQuantity(after)}</b>
        {status && status !== 'ok' && after !== null && after >= 0 ? <StockBadge status={status} /> : null}
      </span>
    </div>
  )
}

/** Existencias antes → después, para revisar el movimiento antes de registrarlo. */
export function MovementPreview({ type, quantity, source, target, levels }: Props) {
  if (!source) return null
  const s = levelOf(levels, source.id)
  const t = levelOf(levels, target?.id)
  const sourceAfter = quantity === null ? null : type === 'in' ? s.quantity + quantity : s.quantity - quantity
  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-3 text-sm" aria-live="polite">
      <p className="text-xs font-medium text-muted-foreground">Así quedarán las existencias</p>
      <Row name={source.name} before={s.quantity} after={sourceAfter} min={s.min} />
      {type === 'transfer' && target ? <Row name={target.name} before={t.quantity} after={quantity === null ? null : t.quantity + quantity} min={t.min} /> : null}
    </div>
  )
}
