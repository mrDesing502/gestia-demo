import { CheckIcon, SaveIcon } from 'lucide-react'
import { useMemo } from 'react'
import { Controller, type Control, type FieldErrors } from 'react-hook-form'
import { PendingButton } from '@/components/pending-button'
import { TextField } from '@/components/text-field'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FieldGroup } from '@/components/ui/field'
import { SelectField } from '@/features/catalog/form-fields'
import { formatGTQ, formatQuantity } from '@/lib/format'
import type { SaleHeaderValues } from './schemas'
import { isPaymentStatus, PAYMENT_METHOD_LABELS, PAYMENT_METHODS, PAYMENT_STATUS_LABELS, PAYMENT_STATUSES, type PriceTier, type PromotionOption } from './types'

export type SaleTotals = {
  lineCount: number
  units: number
  subtotal: number
  /** null = todavía no calculada */
  promotion: number | null
  total: number | null
  /** true = faltan cambios por guardar, las cifras son aproximadas */
  estimated: boolean
}

type Props = {
  control: Control<SaleHeaderValues>
  errors: FieldErrors<SaleHeaderValues>
  totals: SaleTotals
  tier: PriceTier
  promotions: PromotionOption[]
  promotionId: string
  paymentMethod: string
  paymentStatus: string
  saving: boolean
  confirming: boolean
  canConfirm: boolean
  onSave: () => void
  onMethodChange: (method: string) => void
}

const NONE = '__none'

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={strong ? 'flex justify-between gap-2 border-t pt-3 text-base font-semibold' : 'flex justify-between gap-2'}>
      <dt className={strong ? undefined : 'text-muted-foreground'}>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  )
}

export function SaleSummary({ control, errors, totals, tier, promotions, promotionId, paymentMethod, paymentStatus, saving, confirming, canConfirm, onSave, onMethodChange }: Props) {
  // Solo promociones vigentes y para este tipo de cliente; se vuelven a validar al guardar.
  const usable = useMemo(
    () => promotions.filter((p) => p.current && (p.target_segment === 'all' || p.target_segment === tier) && (p.max_uses === null || p.uses_count < p.max_uses)),
    [promotions, tier],
  )
  const promoOptions = [
    { value: NONE, label: 'Sin promoción' },
    ...usable.map((p) => ({
      value: p.id,
      label: `${p.name} · ${p.discount_type === 'percentage' ? `${formatQuantity(p.discount_value)} %` : formatGTQ(p.discount_value)}`,
    })),
  ]
  const selected = promotions.find((p) => p.id === promotionId)
  if (promotionId && !usable.some((p) => p.id === promotionId)) {
    promoOptions.push({ value: promotionId, label: selected ? `${selected.name} (no aplica ahora)` : 'Promoción guardada (ya no está activa)' })
  }
  const busy = saving || confirming

  return (
    <Card className="gap-4 p-4 lg:sticky lg:top-4">
      <CardHeader className="p-0">
        <CardTitle className="font-heading text-base">Resumen</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 p-0">
        <FieldGroup className="gap-3">
          <Controller
            control={control}
            name="promotionId"
            render={({ field }) => (
              <SelectField id="s-promo" label="Promoción" value={field.value || NONE} onChange={(v) => field.onChange(v === NONE ? '' : v)} options={promoOptions} error={errors.promotionId?.message} />
            )}
          />
          <Controller
            control={control}
            name="paymentMethod"
            render={({ field }) => (
              <SelectField
                id="s-method"
                label="Método de pago"
                value={field.value}
                onChange={onMethodChange}
                options={PAYMENT_METHODS.map((m) => ({ value: m, label: PAYMENT_METHOD_LABELS[m] }))}
                error={errors.paymentMethod?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="paymentStatus"
            render={({ field }) => (
              <SelectField
                id="s-status"
                label="Estado de pago"
                value={field.value}
                onChange={(v) => isPaymentStatus(v) && field.onChange(v)}
                options={PAYMENT_STATUSES.map((s) => ({ value: s, label: PAYMENT_STATUS_LABELS[s] }))}
                description={paymentMethod === 'credit' && paymentStatus !== 'pending' ? 'Una venta a crédito suele quedar pendiente de pago.' : undefined}
                error={errors.paymentStatus?.message}
              />
            )}
          />
          {paymentStatus === 'partial' ? (
            <Controller
              control={control}
              name="paidAmount"
              render={({ field }) => (
                <TextField id="s-paid" label="Monto pagado (Q)" inputMode="decimal" autoComplete="off" error={errors.paidAmount?.message} value={field.value} onChange={field.onChange} onBlur={field.onBlur} />
              )}
            />
          ) : null}
        </FieldGroup>
        <p className="text-sm text-muted-foreground">
          {totals.lineCount} {totals.lineCount === 1 ? 'línea' : 'líneas'} · {formatQuantity(totals.units)} {totals.units === 1 ? 'unidad' : 'unidades'}
        </p>
        <dl className="flex flex-col gap-2 text-sm">
          <Row label="Subtotal" value={formatGTQ(totals.subtotal)} />
          {promotionId ? <Row label={`Promoción${selected ? ` ${selected.name}` : ''}`} value={totals.promotion === null ? 'Al guardar' : `− ${formatGTQ(totals.promotion)}`} /> : null}
          <Row label="Total" value={totals.total === null ? 'Al guardar' : formatGTQ(totals.total)} strong />
        </dl>
        <p className="text-xs text-muted-foreground">
          {totals.estimated ? 'Cifras aproximadas: guarda para que el sistema calcule el total. ' : ''}
          Recibo sin IVA. El cobro se registra después de confirmar.
        </p>
        <div className="flex flex-col gap-2">
          <PendingButton type="submit" size="lg" pending={confirming} pendingText="Confirmando…" disabled={busy || !canConfirm}>
            <CheckIcon data-icon="inline-start" aria-hidden="true" />
            Confirmar venta
            <kbd className="ml-1 hidden text-xs opacity-80 sm:inline">⌘↵</kbd>
          </PendingButton>
          <PendingButton type="button" variant="outline" size="lg" pending={saving} pendingText="Guardando…" disabled={busy} onClick={onSave}>
            <SaveIcon data-icon="inline-start" aria-hidden="true" />
            Guardar borrador
          </PendingButton>
        </div>
      </CardContent>
    </Card>
  )
}
