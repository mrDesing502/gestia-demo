import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  byText,
  createPurchaseOrder,
  includesTerm,
  receivePurchaseOrder,
  run,
  selectRows,
  setPurchaseItems,
  updatePurchaseDraft,
} from '@/demo'
import type { RowOf } from '@/demo/schema'
import { purchaseResultSchema, type PurchaseResult } from './schemas'
import type { PaymentMethod, PaymentStatus, PurchaseItem, PurchaseVariant, SavedPurchase } from './types'

const root = (orgId: string) => ['purchases', orgId] as const

function toVariant(v: RowOf<'product_variants'>, p: RowOf<'products'>): PurchaseVariant {
  return {
    id: v.id,
    name: v.name,
    sku: v.sku,
    barcode: v.barcode,
    imageUrl: v.image_url ?? p.image_url,
    productName: p.name,
    isService: p.item_type === 'service',
    cost: Number(v.cost),
  }
}

/** Variantes activas de productos activos, listas para comprar. */
function purchasable(): PurchaseVariant[] {
  const products = new Map(selectRows('products').map((p) => [p.id, p]))
  const out: PurchaseVariant[] = []
  for (const v of selectRows('product_variants')) {
    const p = products.get(v.product_id)
    if (v.is_active && p?.is_active) out.push(toVariant(v, p))
  }
  return out
}

/** Productos y servicios activos por nombre, SKU o código de barras, con su costo actual. */
export function usePurchasableSearchQuery(orgId: string, term: string) {
  const clean = term.replace(/\s+/g, ' ').trim()
  return useQuery({
    queryKey: [...root(orgId), 'variant-search', clean],
    enabled: clean.length >= 2,
    placeholderData: keepPreviousData,
    queryFn: (): Promise<PurchaseVariant[]> =>
      run(() => {
        const all = purchasable()
        const own = all.filter((v) => includesTerm(clean, v.name, v.sku, v.barcode)).slice(0, 8)
        const viaProduct = all.filter((v) => includesTerm(clean, v.productName)).slice(0, 8)
        const seen = new Set<string>()
        const out: PurchaseVariant[] = []
        for (const v of [...own, ...viaProduct]) {
          if (seen.has(v.id)) continue
          seen.add(v.id)
          out.push(v)
        }
        return out.slice(0, 8)
      }),
  })
}

/** Proveedor por id (el de un borrador, aunque ya esté inactivo). */
export function usePurchaseSupplierQuery(orgId: string, supplierId: string | null) {
  return useQuery({
    queryKey: [...root(orgId), 'supplier', supplierId],
    enabled: Boolean(supplierId),
    queryFn: () => run(() => selectRows('suppliers').find((s) => s.id === supplierId) ?? null),
  })
}

function loadDraft(poId: string): SavedPurchase | null {
  const order = selectRows('purchase_orders').find((o) => o.id === poId)
  if (!order) return null
  const products = new Map(selectRows('products').map((p) => [p.id, p]))
  const variants = new Map(selectRows('product_variants').map((v) => [v.id, v]))
  const items: SavedPurchase['items'] = []
  const lines = selectRows('purchase_order_items')
    .filter((i) => i.purchase_order_id === poId)
    .toSorted((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : byText(a.id, b.id)))
  for (const item of lines as PurchaseItem[]) {
    const v = variants.get(item.variant_id)
    const p = v ? products.get(v.product_id) : undefined
    if (v && p) items.push({ ...item, variant: toVariant(v, p) })
  }
  return { order, items }
}

/** Borrador existente para reanudarlo (`?borrador=<id>`). */
export function usePurchaseDraftQuery(orgId: string, poId: string | null) {
  return useQuery({
    queryKey: [...root(orgId), 'draft', poId],
    enabled: Boolean(poId),
    staleTime: 0,
    gcTime: 0,
    queryFn: () => run(() => loadDraft(poId!)),
  })
}

export type SavePurchaseInput = {
  /** null = todavía no se ha guardado */
  poId: string | null
  /** Estado de pago guardado la última vez (para ordenar las llamadas) */
  savedPaymentStatus: string | null
  supplierId: string
  warehouseId: string
  items: Array<{ variantId: string; quantity: number; unitCost: number }>
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  paidAmount: number | null
  notes: string | null
  updateCost: boolean
}

function parseResult(data: unknown): PurchaseResult {
  return purchaseResultSchema.parse(data)
}

export function usePurchaseMutations(orgId: string) {
  const queryClient = useQueryClient()
  const items = (input: SavePurchaseInput) => input.items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity, unit_cost: i.unitCost }))
  const paid = (input: SavePurchaseInput) => (input.paymentStatus === 'partial' ? input.paidAmount : null)

  /** Crea el borrador o lo actualiza (líneas y cabecera) y devuelve lo que quedó guardado. */
  const saveDraft = useMutation({
    mutationFn: (input: SavePurchaseInput): Promise<SavedPurchase> =>
      run(() => {
        let poId = input.poId
        if (!poId) {
          const result = createPurchaseOrder({
            orgId,
            supplierId: input.supplierId,
            warehouseId: input.warehouseId,
            items: items(input),
            status: 'draft',
            paymentMethod: input.paymentMethod,
            paymentStatus: input.paymentStatus,
            paidAmount: paid(input),
            updateCost: input.updateCost,
            notes: input.notes,
          })
          poId = parseResult(result).purchase_order_id
        } else {
          // Con un pago parcial guardado, el nuevo total podría dejar el monto pagado fuera de rango:
          // se suelta a «pendiente» antes de cambiar las líneas y la cabecera final lo vuelve a fijar.
          if (input.savedPaymentStatus === 'partial') {
            updatePurchaseDraft({
              poId,
              supplierId: input.supplierId,
              warehouseId: input.warehouseId,
              paymentMethod: input.paymentMethod,
              paymentStatus: 'pending',
              notes: input.notes,
            })
          }
          setPurchaseItems(poId, items(input))
          updatePurchaseDraft({
            poId,
            supplierId: input.supplierId,
            warehouseId: input.warehouseId,
            paymentMethod: input.paymentMethod,
            paymentStatus: input.paymentStatus,
            paidAmount: paid(input),
            notes: input.notes,
          })
        }
        const draft = loadDraft(poId)
        if (!draft) throw new Error('Orden de compra no encontrada o sin permisos')
        return draft
      }),
  })

  const receive = useMutation({
    mutationFn: (v: { poId: string; updateCost: boolean }): Promise<PurchaseResult> =>
      run(() => parseResult(receivePurchaseOrder(v.poId, v.updateCost))),
    onSuccess: async () => {
      // Existencias, costos del catálogo y finanzas cambian al recibir.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['inventory', orgId] }),
        queryClient.invalidateQueries({ queryKey: ['catalog', orgId] }),
        queryClient.invalidateQueries({ queryKey: root(orgId) }),
      ])
    },
  })

  return { saveDraft, receive }
}
