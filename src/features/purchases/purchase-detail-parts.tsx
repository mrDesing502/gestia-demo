import { Link } from 'react-router-dom'
import { FormAlert } from '@/components/form-alert'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { isPaymentMethod, PAYMENT_METHOD_LABELS } from '@/features/sales/types'
import { errorMessage } from '@/lib/errors'
import { formatDateTime, formatGTQ, formatQuantity } from '@/lib/format'
import { cn } from '@/lib/utils'
import { purchaseBalance, type PurchaseDetail, type PurchaseDetailLine, type PurchasePayment } from './detail-types'

function methodLabel(m: string): string {
  return isPaymentMethod(m) ? PAYMENT_METHOD_LABELS[m] : m
}

function lineName(l: PurchaseDetailLine): string {
  return l.variantName && l.variantName !== l.productName ? `${l.productName} · ${l.variantName}` : l.productName
}

function Datum({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 flex-1 basis-48">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm break-words">{children}</dd>
    </div>
  )
}

export function PurchaseParties({ po }: { po: PurchaseDetail }) {
  return (
    <Card className="p-4">
      <dl className="flex flex-wrap gap-x-8 gap-y-4">
        <Datum label="Proveedor">
          <Link to={`/proveedores/${po.supplier.id}`} className="font-medium text-primary hover:underline">
            {po.supplier.name}
          </Link>
          <span className="block font-mono text-xs text-muted-foreground">NIT {po.supplier.nit}</span>
          {po.supplier.phone ? <span className="block text-xs text-muted-foreground">{po.supplier.phone}</span> : null}
        </Datum>
        <Datum label="Bodega">{po.warehouseName}</Datum>
        <Datum label="Forma de pago">{methodLabel(po.paymentMethod)}</Datum>
        <Datum label="Notas">{po.notes || <span className="text-muted-foreground">—</span>}</Datum>
      </dl>
    </Card>
  )
}

/** Líneas de la compra: tabla desde 768 px, tarjetas en celular. */
export function PurchaseDetailLines({ lines }: { lines: PurchaseDetailLine[] }) {
  return (
    <Card className="gap-0 overflow-hidden p-0">
      <Table aria-label="Líneas de la compra" className="hidden md:table">
        <TableHeader>
          <TableRow>
            <TableHead>SKU</TableHead>
            <TableHead>Producto</TableHead>
            <TableHead className="text-right">Cant.</TableHead>
            <TableHead className="text-right">Costo unitario</TableHead>
            <TableHead className="text-right">Subtotal</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {lines.map((l) => (
            <TableRow key={l.id}>
              <TableCell className="font-mono text-xs text-muted-foreground">{l.sku ?? '—'}</TableCell>
              <TableCell className="font-medium">{lineName(l)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatQuantity(l.quantity)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatGTQ(l.unitCost)}</TableCell>
              <TableCell className="text-right font-medium tabular-nums">{formatGTQ(l.subtotal)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <ul className="flex flex-col divide-y md:hidden" aria-label="Líneas de la compra">
        {lines.map((l) => (
          <li key={l.id} className="flex flex-col gap-1 p-3">
            <p className="font-medium break-words">{lineName(l)}</p>
            {l.sku ? <p className="font-mono text-xs text-muted-foreground">{l.sku}</p> : null}
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="text-muted-foreground tabular-nums">
                {formatQuantity(l.quantity)} × {formatGTQ(l.unitCost)}
              </span>
              <span className="font-semibold tabular-nums">{formatGTQ(l.subtotal)}</span>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={cn('flex items-baseline justify-between gap-3', strong && 'text-base font-semibold')}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  )
}

/** Totales: la compra no lleva impuestos, así que total = subtotal. */
export function PurchaseDetailSummary({ po }: { po: PurchaseDetail }) {
  const units = po.lines.reduce((sum, l) => sum + l.quantity, 0)
  const balance = purchaseBalance(po.total, po.paidAmount)
  const received = po.status === 'received'
  return (
    <Card className="gap-3 p-4">
      <h2 className="font-heading text-base font-semibold">Resumen</h2>
      <p className="text-sm text-muted-foreground">
        {po.lines.length} {po.lines.length === 1 ? 'línea' : 'líneas'} · {formatQuantity(units)} {units === 1 ? 'unidad' : 'unidades'}
      </p>
      <dl className="flex flex-col gap-2 text-sm">
        <Row label="Total" value={formatGTQ(po.total)} strong />
        {received ? (
          <>
            <Row label="Pagado" value={formatGTQ(po.paidAmount)} />
            <div className={cn('flex items-baseline justify-between gap-3 rounded-lg px-2.5 py-2 font-semibold', balance > 0 ? 'bg-warning-subtle text-warning' : 'bg-success-subtle text-success')}>
              <dt>Saldo</dt>
              <dd className="tabular-nums">{formatGTQ(balance)}</dd>
            </div>
          </>
        ) : null}
      </dl>
      <p className="text-xs text-muted-foreground">Sin IVA.{received ? ' Anular retira las existencias de la bodega.' : null}</p>
    </Card>
  )
}

const KIND_LABELS = { initial: 'Pago al recibir', installment: 'Abono', reversal: 'Reintegro por anulación' } as const

/** Nota escrita por la persona; las descripciones automáticas del backend no se repiten. */
function noteOf(p: PurchasePayment): string {
  return p.kind === 'installment' && !p.description.startsWith('Abono a compra ') ? p.description : ''
}

function signed(p: PurchasePayment): string {
  return p.kind === 'reversal' ? `+ ${formatGTQ(p.amount)}` : formatGTQ(p.amount)
}

type PaymentsProps = { payments: PurchasePayment[] | undefined; pending: boolean; error: unknown }

/** Historial de pagos al proveedor (financial_movements de la compra). */
export function PurchasePayments({ payments, pending, error }: PaymentsProps) {
  return (
    <Card className="gap-3 p-4">
      <h2 className="font-heading text-base font-semibold">Pagos</h2>
      {error ? <FormAlert message={`No pudimos cargar los pagos. ${errorMessage(error)}`} /> : null}
      {pending ? (
        <Skeleton className="h-16 w-full" role="status" aria-label="Cargando pagos" />
      ) : payments && payments.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no hay pagos registrados.</p>
      ) : payments ? (
        <>
          <Table aria-label="Pagos de la compra" className="hidden md:table">
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Concepto</TableHead>
                <TableHead>Método</TableHead>
                <TableHead>Nota</TableHead>
                <TableHead className="text-right">Monto</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(p.date)}</TableCell>
                  <TableCell>{KIND_LABELS[p.kind]}</TableCell>
                  <TableCell>{methodLabel(p.method)}</TableCell>
                  <TableCell className="text-muted-foreground">{noteOf(p) || '—'}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{signed(p)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <ul className="flex flex-col divide-y md:hidden" aria-label="Pagos de la compra">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-col gap-0.5 py-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium">
                    {KIND_LABELS[p.kind]} · {methodLabel(p.method)}
                  </span>
                  <span className="font-semibold tabular-nums">{signed(p)}</span>
                </div>
                <span className="text-xs text-muted-foreground">{formatDateTime(p.date)}</span>
                {noteOf(p) ? <span className="text-xs text-muted-foreground break-words">{noteOf(p)}</span> : null}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </Card>
  )
}
