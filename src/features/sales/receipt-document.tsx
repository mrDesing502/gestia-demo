import { formatGTQ, formatLocalDateTime, formatQuantity } from '@/lib/format'
import { cn } from '@/lib/utils'
import { receiptLineName, type Receipt } from './receipt-schema'
import { isPaymentMethod, PAYMENT_METHOD_LABELS } from './types'

export type ReceiptFormat = 'carta' | 'ticket'

function Row({ label, value, strong, muted }: { label: string; value: string; strong?: boolean; muted?: boolean }) {
  return (
    <div className={cn('flex items-baseline justify-between gap-3', strong && 'border-t border-foreground pt-2 text-base font-semibold', muted && 'text-muted-foreground')}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  )
}

function Totals({ receipt, ticket }: { receipt: Receipt; ticket: boolean }) {
  const { sale } = receipt
  const cancelled = sale.status === 'cancelled'
  const method = sale.payment_method && isPaymentMethod(sale.payment_method) ? PAYMENT_METHOD_LABELS[sale.payment_method].toLowerCase() : null
  return (
    <dl className={cn('flex flex-col gap-1.5 text-sm', ticket ? 'w-full' : 'w-72 self-end')}>
      <Row label="Subtotal" value={formatGTQ(sale.subtotal)} />
      {sale.discount_total > 0 ? <Row label="Descuentos" value={`− ${formatGTQ(sale.discount_total)}`} /> : null}
      <Row label="Total" value={formatGTQ(sale.total)} strong />
      {cancelled ? null : (
        <>
          <Row label={`Pagado${method ? ` (${method})` : ''}`} value={formatGTQ(sale.paid_amount)} muted />
          <div className="flex items-baseline justify-between gap-3 font-semibold">
            <dt>Saldo</dt>
            <dd className="tabular-nums">{formatGTQ(Math.max(0, sale.balance))}</dd>
          </div>
        </>
      )}
    </dl>
  )
}

function LinesTable({ receipt }: { receipt: Receipt }) {
  return (
    <table className="w-full border-collapse text-sm" aria-label="Productos del recibo">
      <thead>
        <tr className="border-b-2 border-foreground text-left text-xs font-semibold">
          <th scope="col" className="py-2 pr-2">Producto</th>
          <th scope="col" className="px-2 py-2 text-right">Cant.</th>
          <th scope="col" className="px-2 py-2 text-right">Precio</th>
          <th scope="col" className="py-2 pl-2 text-right">Importe</th>
        </tr>
      </thead>
      <tbody>
        {receipt.items.map((l, i) => (
          <tr key={i} className="border-b align-top">
            <td className="py-2 pr-2">
              {receiptLineName(l)}
              {l.sku ? <span className="block font-mono text-xs text-muted-foreground">{l.sku}</span> : null}
              {l.discount > 0 ? <span className="block text-xs text-muted-foreground">Descuento − {formatGTQ(l.discount)}</span> : null}
            </td>
            <td className="px-2 py-2 text-right tabular-nums">{formatQuantity(l.quantity)}</td>
            <td className="px-2 py-2 text-right whitespace-nowrap tabular-nums">{formatGTQ(l.unit_price)}</td>
            <td className="py-2 pl-2 text-right font-medium whitespace-nowrap tabular-nums">{formatGTQ(l.line_total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function LinesList({ receipt }: { receipt: Receipt }) {
  return (
    <ul className="flex flex-col divide-y border-y text-sm" aria-label="Productos del recibo">
      {receipt.items.map((l, i) => (
        <li key={i} className="flex flex-col gap-0.5 py-1.5">
          <span>{receiptLineName(l)}</span>
          <span className="flex justify-between gap-2 tabular-nums">
            <span className="text-muted-foreground">
              {formatQuantity(l.quantity)} × {formatGTQ(l.unit_price)}
              {l.discount > 0 ? ` (− ${formatGTQ(l.discount)})` : ''}
            </span>
            <span className="font-medium">{formatGTQ(l.line_total)}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Recibo de venta sin IVA, en hoja carta o ticket de 80 mm. La clase `paper` fija colores claros aunque la app esté en oscuro. */
export function ReceiptDocument({ receipt, format }: { receipt: Receipt; format: ReceiptFormat }) {
  const { sale, customer } = receipt
  const ticket = format === 'ticket'
  const cancelled = sale.status === 'cancelled'
  const date = formatLocalDateTime(sale.confirmed_at ?? sale.created_at)
  const billing = sale.billing_name ?? customer?.name ?? null
  const nit = sale.billing_nit ?? customer?.nit ?? null
  return (
    <article
      aria-label={`Recibo ${receipt.receipt_number}`}
      className={cn(
        'paper print-sheet flex w-full flex-col gap-4 rounded-md border bg-card text-card-foreground shadow-card',
        ticket ? 'max-w-[80mm] p-4' : 'max-w-2xl gap-5 p-6 sm:p-10',
      )}
    >
      <header className={cn('flex gap-3', ticket ? 'flex-col text-center' : 'flex-wrap items-start justify-between')}>
        <h1 className="text-lg font-semibold">{receipt.organization.name}</h1>
        <div className={ticket ? '' : 'text-right'}>
          <p className="text-xs font-semibold text-muted-foreground">Recibo de venta</p>
          <p className="font-mono text-base font-medium">{receipt.receipt_number}</p>
          <p className="text-xs text-muted-foreground">{date}</p>
        </div>
      </header>
      {cancelled ? (
        <p role="status" className="rounded-md border border-destructive px-3 py-2 text-sm font-semibold text-destructive">
          Venta anulada{sale.cancelled_at ? ` el ${formatLocalDateTime(sale.cancelled_at)}` : ''}
          {sale.cancellation_reason ? <span className="block font-normal">Motivo: {sale.cancellation_reason}</span> : null}
        </p>
      ) : null}
      <dl className="flex flex-wrap gap-x-6 gap-y-2 rounded-md bg-muted px-3 py-2 text-sm">
        <div className="min-w-0 flex-1 basis-40">
          <dt className="text-xs text-muted-foreground">Cliente</dt>
          <dd className="font-medium break-words">{customer?.name ?? billing ?? '—'}</dd>
          {customer?.phone ? <dd className="text-xs text-muted-foreground">{customer.phone}</dd> : null}
        </div>
        <div className="min-w-0 flex-1 basis-40">
          <dt className="text-xs text-muted-foreground">Facturar a</dt>
          <dd className="font-medium break-words">{billing ?? '—'}</dd>
          {nit ? <dd className="font-mono text-xs text-muted-foreground">NIT {nit}</dd> : null}
        </div>
      </dl>
      {ticket ? <LinesList receipt={receipt} /> : <LinesTable receipt={receipt} />}
      <Totals receipt={receipt} ticket={ticket} />
      {sale.notes ? <p className="text-xs text-muted-foreground">Notas: {sale.notes}</p> : null}
      <footer className="flex flex-col gap-1 border-t border-dashed pt-3 text-center text-xs text-muted-foreground">
        <p>Comprobante interno de venta. No es factura; precios sin desglose de IVA.</p>
        <p>Gracias por su compra.</p>
      </footer>
    </article>
  )
}
