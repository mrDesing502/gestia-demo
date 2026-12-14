import { FormAlert } from '@/components/form-alert'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { errorMessage } from '@/lib/errors'
import { formatDateTime, formatGTQ } from '@/lib/format'
import type { SalePayment } from './detail-types'
import { isPaymentMethod, PAYMENT_METHOD_LABELS } from './types'

const KIND_LABELS = { initial: 'Pago al confirmar', installment: 'Abono', reversal: 'Reverso por anulación' } as const

function methodLabel(m: string): string {
  return isPaymentMethod(m) ? PAYMENT_METHOD_LABELS[m] : m
}

/** Nota escrita por la persona; las descripciones automáticas del backend no se repiten. */
function noteOf(p: SalePayment): string {
  if (p.kind === 'installment' && !p.description.startsWith('Abono a venta ')) return p.description
  return ''
}

function signed(p: SalePayment): string {
  return p.kind === 'reversal' ? `− ${formatGTQ(p.amount)}` : formatGTQ(p.amount)
}

type Props = { payments: SalePayment[] | undefined; pending: boolean; error: unknown }

/** Historial de cobros: pago inicial, abonos y, si se anuló, el reverso (financial_movements de la venta). */
export function SalePayments({ payments, pending, error }: Props) {
  return (
    <Card className="gap-3 p-4">
      <h2 className="font-heading text-base font-semibold">Cobros</h2>
      {error ? <FormAlert message={`No pudimos cargar los cobros. ${errorMessage(error)}`} /> : null}
      {pending ? (
        <Skeleton className="h-16 w-full" role="status" aria-label="Cargando cobros" />
      ) : payments && payments.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no hay cobros registrados.</p>
      ) : payments ? (
        <>
          <Table aria-label="Cobros de la venta" className="hidden md:table">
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
                  <TableCell className={p.kind === 'reversal' ? 'text-right font-medium tabular-nums text-destructive' : 'text-right font-medium tabular-nums'}>{signed(p)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <ul className="flex flex-col divide-y md:hidden" aria-label="Cobros de la venta">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-col gap-0.5 py-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium">
                    {KIND_LABELS[p.kind]} · {methodLabel(p.method)}
                  </span>
                  <span className={p.kind === 'reversal' ? 'font-semibold tabular-nums text-destructive' : 'font-semibold tabular-nums'}>{signed(p)}</span>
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
