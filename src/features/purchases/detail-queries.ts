import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { paymentResultSchema, type PaymentValues } from '@/features/sales/detail-schemas'
import { byText, cancelPurchaseOrder, recordPurchasePayment, run, selectRows } from '@/demo'
import { z } from 'zod'
import type { PurchaseDetail, PurchaseDetailLine, PurchasePayment } from './detail-types'

const detailKey = (orgId: string, poId: string) => ['purchases', orgId, 'detail', poId] as const

const cancelResultSchema = z.object({ po_number: z.string(), stock_reverted: z.boolean() })

function loadDetail(poId: string): PurchaseDetail | null {
  const row = selectRows('purchase_orders').find((o) => o.id === poId)
  if (!row) return null
  const supplier = selectRows('suppliers').find((s) => s.id === row.supplier_id)
  const warehouse = selectRows('warehouses').find((w) => w.id === row.warehouse_id)
  const products = new Map(selectRows('products').map((p) => [p.id, p]))
  const variants = new Map(selectRows('product_variants').map((v) => [v.id, v]))
  const lines = selectRows('purchase_order_items')
    .filter((i) => i.purchase_order_id === poId)
    .toSorted((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : byText(a.id, b.id)))
    .map((i): PurchaseDetailLine => {
      const variant = variants.get(i.variant_id)
      return {
        id: i.id,
        sku: variant?.sku ?? null,
        productName: (variant && products.get(variant.product_id)?.name) ?? 'Producto',
        variantName: variant?.name ?? '',
        quantity: Number(i.quantity),
        unitCost: Number(i.unit_cost),
        subtotal: Number(i.subtotal),
      }
    })
  return {
    id: row.id,
    poNumber: row.po_number,
    status: row.status,
    paymentStatus: row.payment_status,
    paymentMethod: row.payment_method,
    createdAt: row.created_at,
    receivedAt: row.received_at,
    cancelledAt: row.cancelled_at,
    cancellationReason: row.cancellation_reason,
    notes: row.notes,
    total: Number(row.total),
    paidAmount: Number(row.paid_amount),
    supplier: supplier
      ? { id: supplier.id, name: supplier.name, nit: supplier.nit, phone: supplier.phone }
      : { id: row.supplier_id, name: 'Proveedor', nit: '—', phone: null },
    warehouseName: warehouse?.name ?? '—',
    lines,
  }
}

export function usePurchaseDetailQuery(orgId: string, poId: string) {
  return useQuery({ queryKey: detailKey(orgId, poId), queryFn: () => run(() => loadDetail(poId)) })
}

/** Pagos de la compra: movimientos de finanzas con `reference_type = 'purchase_order'` (pago al recibir, abonos y reintegro por anulación). */
export function usePurchasePaymentsQuery(orgId: string, poId: string) {
  return useQuery({
    queryKey: [...detailKey(orgId, poId), 'payments'],
    queryFn: (): Promise<PurchasePayment[]> =>
      run(() =>
        selectRows('financial_movements')
          .filter((m) => m.reference_type === 'purchase_order' && m.reference_id === poId)
          .toSorted((a, b) => (a.movement_date < b.movement_date ? -1 : a.movement_date > b.movement_date ? 1 : a.created_at < b.created_at ? -1 : 1))
          .map(
            (m): PurchasePayment => ({
              id: m.id,
              kind: m.movement_type === 'income' ? 'reversal' : m.category === 'pago_proveedor' ? 'installment' : 'initial',
              amount: Number(m.amount),
              method: m.payment_method,
              description: m.description,
              date: m.movement_date,
            }),
          ),
      ),
  })
}

export function usePurchaseDetailMutations(orgId: string, poId: string) {
  const queryClient = useQueryClient()
  // Compra, lista de compras, proveedor, inventario y finanzas.
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['purchases', orgId] }),
      queryClient.invalidateQueries({ queryKey: ['purchases-list', orgId] }),
      queryClient.invalidateQueries({ queryKey: ['suppliers', orgId] }),
      queryClient.invalidateQueries({ queryKey: ['inventory', orgId] }),
      queryClient.invalidateQueries({ queryKey: ['finance', orgId] }),
    ])

  const recordPayment = useMutation({
    mutationFn: (values: PaymentValues) =>
      run(() =>
        paymentResultSchema.parse(
          recordPurchasePayment({ poId, amount: Number(values.amount), paymentMethod: values.method, notes: values.notes || null }),
        ),
      ),
    onSuccess: refresh,
  })

  const cancelPurchase = useMutation({
    mutationFn: (reason: string) => run(() => cancelResultSchema.parse(cancelPurchaseOrder(poId, reason))),
    onSuccess: refresh,
  })

  return { recordPayment, cancelPurchase }
}
