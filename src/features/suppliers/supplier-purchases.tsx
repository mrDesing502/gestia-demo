import { useQuery } from '@tanstack/react-query'
import { newestFirst, run, selectRows } from '@/demo'
import { Link } from 'react-router-dom'
import { FormAlert } from '@/components/form-alert'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { PurchasePaymentBadge, PurchaseStatusBadge } from '@/features/purchases/purchase-badges'
import { errorMessage } from '@/lib/errors'
import { formatDate, formatGTQ } from '@/lib/format'

const LIMIT = 20

function useSupplierPurchasesQuery(orgId: string, supplierId: string) {
  return useQuery({
    queryKey: ['suppliers', orgId, 'purchases', supplierId],
    queryFn: () =>
      run(() => {
        const all = selectRows('purchase_orders')
          .filter((p) => p.supplier_id === supplierId)
          .toSorted((x, y) => newestFirst(x.created_at, y.created_at))
        return { rows: all.slice(0, LIMIT), total: all.length }
      }),
  })
}

/** Compras del proveedor en su ficha. Solo owner/admin (las compras son solo para ellos). */
export function SupplierPurchases({ orgId, supplierId }: { orgId: string; supplierId: string }) {
  const q = useSupplierPurchasesQuery(orgId, supplierId)
  return (
    <Card className="gap-3 p-4">
      <h3 className="text-sm font-medium">Compras</h3>
      {q.error ? <FormAlert message={`No pudimos cargar las compras. ${errorMessage(q.error)}`} /> : null}
      {q.isPending ? (
        <Skeleton className="h-16 w-full" role="status" aria-label="Cargando compras" />
      ) : q.data && q.data.rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no hay compras a este proveedor.</p>
      ) : q.data ? (
        <>
          <ul className="flex flex-col divide-y" aria-label="Compras del proveedor">
            {q.data.rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <Link to={r.status === 'draft' ? `/compras/nueva?borrador=${r.id}` : `/compras/${r.id}`} className="w-fit font-mono text-sm text-primary hover:underline">
                    {r.po_number}
                  </Link>
                  <span className="text-xs text-muted-foreground">{formatDate(r.created_at)}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <PurchaseStatusBadge status={r.status} />
                  <PurchasePaymentBadge status={r.payment_status} purchaseStatus={r.status} />
                  <span className="min-w-20 text-right text-sm font-medium tabular-nums">{formatGTQ(Number(r.total))}</span>
                </div>
              </li>
            ))}
          </ul>
          {q.data.total > LIMIT ? (
            <p className="text-xs text-muted-foreground">
              Se muestran las {LIMIT} más recientes de {q.data.total}. <Link to="/compras" className="text-primary hover:underline">Buscar en Compras</Link>
            </p>
          ) : null}
        </>
      ) : null}
    </Card>
  )
}
