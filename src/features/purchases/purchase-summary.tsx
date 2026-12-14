import { PackageCheckIcon, SaveIcon } from 'lucide-react'
import { Controller, type Control, type FieldErrors } from 'react-hook-form'
import { PendingButton } from '@/components/pending-button'
import { TextField } from '@/components/text-field'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { FieldGroup } from '@/components/ui/field'
import { SelectField } from '@/features/catalog/form-fields'
import { isPaymentStatus, PAYMENT_METHOD_LABELS, PAYMENT_METHODS, PAYMENT_STATUS_LABELS, PAYMENT_STATUSES } from '@/features/sales/types'
import { formatGTQ, formatQuantity } from '@/lib/format'
import type { PurchaseHeaderValues } from './schemas'

export type PurchaseTotals = { lineCount: number; units: number; total: number }

type Props = {
  control: Control<PurchaseHeaderValues>
  errors: FieldErrors<PurchaseHeaderValues>
  totals: PurchaseTotals
  paymentMethod: string
  paymentStatus: string
  /** Error del monto parcial que depende del total (fuera del esquema) */
  paidError?: string
  saving: boolean
  receiving: boolean
  canReceive: boolean
  onSave: () => void
  onMethodChange: (method: string) => void
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={strong ? 'flex justify-between gap-2 border-t pt-3 text-base font-semibold' : 'flex justify-between gap-2'}>
      <dt className={strong ? undefined : 'text-muted-foreground'}>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  )
}

export function PurchaseSummary({ control, errors, totals, paymentMethod, paymentStatus, paidError, saving, receiving, canReceive, onSave, onMethodChange }: Props) {
  const busy = saving || receiving
  return (
    <Card className="gap-4 p-4 lg:sticky lg:top-4">
      <CardHeader className="p-0">
        <CardTitle className="font-heading text-base">Resumen</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 p-0">
        <FieldGroup className="gap-3">
          <Controller
            control={control}
            name="paymentMethod"
            render={({ field }) => (
              <SelectField
                id="p-method"
                label="Forma de pago"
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
                id="p-status"
                label="Estado de pago"
                value={field.value}
                onChange={(v) => isPaymentStatus(v) && field.onChange(v)}
                options={PAYMENT_STATUSES.map((s) => ({ value: s, label: s === 'paid' ? 'Pagada' : PAYMENT_STATUS_LABELS[s] }))}
                description={paymentMethod === 'credit' && paymentStatus !== 'pending' ? 'Una compra a crédito suele quedar pendiente de pago.' : undefined}
                error={errors.paymentStatus?.message}
              />
            )}
          />
          {paymentStatus === 'partial' ? (
            <Controller
              control={control}
              name="paidAmount"
              render={({ field }) => (
                <TextField
                  id="p-paid"
                  label="Monto pagado (Q)"
                  inputMode="decimal"
                  autoComplete="off"
                  error={errors.paidAmount?.message ?? paidError}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                />
              )}
            />
          ) : null}
          <Controller
            control={control}
            name="updateCost"
            render={({ field }) => (
              <div className="flex items-start gap-2">
                <Checkbox id="p-update-cost" className="mt-0.5" checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
                <label htmlFor="p-update-cost" className="text-sm leading-snug">
                  Actualizar costo de los productos
                  <span className="block text-xs text-muted-foreground">Al recibir, el costo de cada producto pasa a ser el de esta compra.</span>
                </label>
              </div>
            )}
          />
        </FieldGroup>
        <p className="text-sm text-muted-foreground">
          {totals.lineCount} {totals.lineCount === 1 ? 'línea' : 'líneas'} · {formatQuantity(totals.units)} {totals.units === 1 ? 'unidad' : 'unidades'}
        </p>
        <dl className="flex flex-col gap-2 text-sm">
          <Row label="Total" value={formatGTQ(totals.total)} strong />
        </dl>
        <p className="text-xs text-muted-foreground">Sin impuestos. Recibir suma las existencias en la bodega y registra el pago.</p>
        <div className="flex flex-col gap-2">
          <PendingButton type="submit" size="lg" pending={receiving} pendingText="Recibiendo…" disabled={busy || !canReceive}>
            <PackageCheckIcon data-icon="inline-start" aria-hidden="true" />
            Recibir compra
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
