import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { byText, cancelSale as cancelSaleRule, recordSalePayment, run, selectRows } from '@/demo'
import { cancelResultSchema, paymentResultSchema, type PaymentValues } from './detail-schemas'
import type { SaleDetail, SaleDetailLine, SalePayment } from './detail-types'

const detailKey = (orgId: string, saleId: string) => ['sales', orgId, 'detail', saleId] as const

function loadDetail(saleId: string): SaleDetail | null {
  const row = selectRows('sales').find((s) => s.id === saleId)
  if (!row) return null
  const customer = selectRows('customers').find((c) => c.id === row.customer_id)
  const warehouse = selectRows('warehouses').find((w) => w.id === row.warehouse_id)
  const promotion = row.promotion_id ? selectRows('promotions').find((p) => p.id === row.promotion_id) : undefined
  const products = new Map(selectRows('products').map((p) => [p.id, p]))
  const variants = new Map(selectRows('product_variants').map((v) => [v.id, v]))
  const lines = selectRows('sale_items')
    .filter((i) => i.sale_id === saleId)
    .toSorted((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : byText(a.id, b.id)))
    .map((i): SaleDetailLine => {
      const variant = variants.get(i.variant_id)
      return {
        id: i.id,
        sku: variant?.sku ?? null,
        productName: (variant && products.get(variant.product_id)?.name) ?? 'Producto',
        variantName: variant?.name ?? '',
        quantity: Number(i.quantity),
        unitPrice: Number(i.unit_price),
        discount: Number(i.discount),
        subtotal: Number(i.subtotal),
      }
    })
  return {
    id: row.id,
    saleNumber: row.sale_number,
    status: row.status,
    paymentStatus: row.payment_status,
    priceTier: row.price_tier,
    createdAt: row.created_at,
    confirmedAt: row.confirmed_at,
    cancelledAt: row.cancelled_at,
    cancellationReason: row.cancellation_reason,
    notes: row.notes,
    billingName: row.billing_name,
    billingNit: row.billing_nit,
    subtotal: Number(row.subtotal),
    discountTotal: Number(row.discount_total),
    promotionDiscount: Number(row.promotion_discount),
    total: Number(row.total),
    paidAmount: Number(row.paid_amount),
    customer: customer ? { id: customer.id, name: customer.name, nit: customer.nit, phone: customer.phone } : null,
    warehouseName: warehouse?.name ?? '—',
    promotionName: promotion?.name ?? null,
    lines,
  }
}

export function useSaleDetailQuery(orgId: string, saleId: string) {
  return useQuery({ queryKey: detailKey(orgId, saleId), queryFn: () => run(() => loadDetail(saleId)) })
}

/** Cobros de la venta: movimientos de finanzas con `reference_type = 'sale'` (pago inicial, abonos y reverso por anulación). Solo dueño y admin los leen. */
export function useSalePaymentsQuery(orgId: string, saleId: string) {
  return useQuery({
    queryKey: [...detailKey(orgId, saleId), 'payments'],
    queryFn: (): Promise<SalePayment[]> =>
      run(() =>
        selectRows('financial_movements')
          .filter((m) => m.reference_type === 'sale' && m.reference_id === saleId)
          .toSorted((a, b) => (a.movement_date < b.movement_date ? -1 : a.movement_date > b.movement_date ? 1 : a.created_at < b.created_at ? -1 : 1))
          .map(
            (m): SalePayment => ({
              id: m.id,
              kind: m.movement_type === 'expense' ? 'reversal' : m.category === 'cobro_credito' ? 'installment' : 'initial',
              amount: Number(m.amount),
              method: m.payment_method,
              description: m.description,
              date: m.movement_date,
            }),
          ),
      ),
  })
}

export function useSaleDetailMutations(orgId: string, saleId: string) {
  const queryClient = useQueryClient()
  // Venta, lista de ventas, ficha del cliente e inventario (anular repone existencias).
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['sales', orgId] }),
      queryClient.invalidateQueries({ queryKey: ['sales-list', orgId] }),
      queryClient.invalidateQueries({ queryKey: ['customers', orgId] }),
      queryClient.invalidateQueries({ queryKey: ['inventory', orgId] }),
    ])

  const recordPayment = useMutation({
    mutationFn: (values: PaymentValues) =>
      run(() =>
        paymentResultSchema.parse(
          recordSalePayment({ saleId, amount: Number(values.amount), paymentMethod: values.method, notes: values.notes || null }),
        ),
      ),
    onSuccess: refresh,
  })

  const cancelSale = useMutation({
    mutationFn: (reason: string) => run(() => cancelResultSchema.parse(cancelSaleRule(saleId, reason))),
    onSuccess: refresh,
  })

  return { recordPayment, cancelSale }
}
