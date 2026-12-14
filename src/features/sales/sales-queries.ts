import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  byText,
  confirmSale,
  createSaleWithItems,
  includesTerm,
  run,
  selectRows,
  setSaleItems,
  setSalePromotion,
  updateSaleDraft,
} from '@/demo'
import type { RowOf } from '@/demo/schema'
import { saleResultSchema, type SaleResult } from './schemas'
import type { PaymentMethod, PaymentStatus, PromotionOption, SaleItem, SaleVariant, SavedDraft } from './types'

const root = (orgId: string) => ['sales', orgId] as const

function toVariant(v: RowOf<'product_variants'>, p: RowOf<'products'>): SaleVariant {
  return {
    id: v.id,
    name: v.name,
    sku: v.sku,
    barcode: v.barcode,
    imageUrl: v.image_url ?? p.image_url,
    productName: p.name,
    isService: p.item_type === 'service',
    price: Number(v.price),
    wholesalePrice: Number(v.wholesale_price),
  }
}

/** Variantes activas de productos activos, listas para vender. */
function sellable(): SaleVariant[] {
  const products = new Map(selectRows('products').map((p) => [p.id, p]))
  const out: SaleVariant[] = []
  for (const v of selectRows('product_variants')) {
    const p = products.get(v.product_id)
    if (v.is_active && p?.is_active) out.push(toVariant(v, p))
  }
  return out
}

/** Clientes activos para el buscador de la venta (8 resultados). */
export function useCustomerSearchQuery(orgId: string, term: string) {
  const clean = term.replace(/\s+/g, ' ').trim()
  return useQuery({
    queryKey: [...root(orgId), 'customer-search', clean],
    placeholderData: keepPreviousData,
    queryFn: () =>
      run(() =>
        selectRows('customers')
          .filter((c) => c.is_active && includesTerm(clean, c.name, c.nit, c.phone))
          .toSorted((a, b) => byText(a.name, b.name))
          .slice(0, 8),
      ),
  })
}

/** Cliente por id (preseleccionado con `?cliente=` o el de un borrador). */
export function useSaleCustomerQuery(orgId: string, customerId: string | null) {
  return useQuery({
    queryKey: [...root(orgId), 'customer', customerId],
    enabled: Boolean(customerId),
    queryFn: () => run(() => selectRows('customers').find((c) => c.id === customerId) ?? null),
  })
}

/** Productos y servicios activos por nombre, SKU o código de barras. */
export function useSellableSearchQuery(orgId: string, term: string) {
  const clean = term.replace(/\s+/g, ' ').trim()
  return useQuery({
    queryKey: [...root(orgId), 'variant-search', clean],
    enabled: clean.length >= 2,
    placeholderData: keepPreviousData,
    queryFn: (): Promise<SaleVariant[]> =>
      run(() => {
        const all = sellable()
        const own = all.filter((v) => includesTerm(clean, v.name, v.sku, v.barcode)).slice(0, 8)
        const viaProduct = all.filter((v) => includesTerm(clean, v.productName)).slice(0, 8)
        const seen = new Set<string>()
        const out: SaleVariant[] = []
        for (const v of [...own, ...viaProduct]) {
          if (seen.has(v.id)) continue
          seen.add(v.id)
          out.push(v)
        }
        return out.slice(0, 8)
      }),
  })
}

/** Existencias de las variantes elegidas en una bodega: variant_id → cantidad. */
export function useAvailableQuery(orgId: string, warehouseId: string, variantIds: string[]) {
  const key = [...variantIds].sort().join(',')
  return useQuery({
    queryKey: [...root(orgId), 'available', warehouseId, key],
    enabled: Boolean(warehouseId) && variantIds.length > 0,
    placeholderData: keepPreviousData,
    queryFn: (): Promise<Map<string, number>> =>
      run(
        () =>
          new Map(
            selectRows('stock_levels')
              .filter((l) => l.warehouse_id === warehouseId && variantIds.includes(l.variant_id))
              .map((l) => [l.variant_id, Number(l.quantity)]),
          ),
      ),
  })
}

export function usePromotionsQuery(orgId: string) {
  return useQuery({
    queryKey: [...root(orgId), 'promotions'],
    queryFn: (): Promise<PromotionOption[]> =>
      run(() => {
        const now = Date.now()
        return selectRows('promotions')
          .filter((p) => p.is_active)
          .toSorted((a, b) => byText(a.name, b.name))
          .map((p) => ({
            ...p,
            current: new Date(p.starts_at).getTime() <= now && (p.ends_at === null || new Date(p.ends_at).getTime() > now),
          }))
      }),
  })
}

function loadDraft(saleId: string): SavedDraft | null {
  const sale = selectRows('sales').find((s) => s.id === saleId)
  if (!sale) return null
  const products = new Map(selectRows('products').map((p) => [p.id, p]))
  const variants = new Map(selectRows('product_variants').map((v) => [v.id, v]))
  const items: SavedDraft['items'] = []
  const lines = selectRows('sale_items')
    .filter((i) => i.sale_id === saleId)
    .toSorted((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : byText(a.id, b.id)))
  for (const item of lines as SaleItem[]) {
    const v = variants.get(item.variant_id)
    const p = v ? products.get(v.product_id) : undefined
    if (v && p) items.push({ ...item, variant: toVariant(v, p) })
  }
  return { sale, items }
}

/** Borrador existente para reanudarlo (`?borrador=<id>`). */
export function useDraftQuery(orgId: string, saleId: string | null) {
  return useQuery({
    queryKey: [...root(orgId), 'draft', saleId],
    enabled: Boolean(saleId),
    staleTime: 0,
    gcTime: 0,
    queryFn: () => run(() => loadDraft(saleId!)),
  })
}

export type SaveDraftInput = {
  /** null = todavía no se ha guardado */
  saleId: string | null
  /** Tipo de tarifa y promoción guardados la última vez (para ordenar las llamadas) */
  saved: { tier: string; promotionId: string | null } | null
  customerId: string
  customerTier: string
  warehouseId: string
  promotionId: string | null
  items: Array<{ variantId: string; quantity: number }>
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  paidAmount: number | null
  notes: string | null
}

function parseResult(data: unknown): SaleResult {
  return saleResultSchema.parse(data)
}

export function useSaleMutations(orgId: string) {
  const queryClient = useQueryClient()
  const items = (input: SaveDraftInput) => input.items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity }))

  /** Crea el borrador o lo actualiza (líneas, cabecera, promoción) y devuelve lo que quedó guardado. */
  const saveDraft = useMutation({
    mutationFn: (input: SaveDraftInput): Promise<SavedDraft> =>
      run(() => {
        let saleId = input.saleId
        if (!saleId) {
          const result = createSaleWithItems({
            orgId,
            customerId: input.customerId,
            warehouseId: input.warehouseId,
            items: items(input),
            status: 'draft',
            paymentMethod: input.paymentMethod,
            paymentStatus: input.paymentStatus,
            paidAmount: input.paymentStatus === 'partial' ? input.paidAmount : null,
            notes: input.notes,
            promotionId: input.promotionId,
          })
          saleId = parseResult(result).sale_id
        } else {
          // Si cambia el tipo de cliente, la promoción vieja podría dejar de aplicar: se quita y se vuelve a poner al final.
          const tierChanged = input.saved !== null && input.saved.tier !== input.customerTier
          if (tierChanged && input.saved?.promotionId) setSalePromotion(saleId, null)
          setSaleItems(saleId, items(input))
          updateSaleDraft({
            saleId,
            customerId: input.customerId,
            warehouseId: input.warehouseId,
            paymentMethod: input.paymentMethod,
            paymentStatus: input.paymentStatus,
            paidAmount: input.paymentStatus === 'partial' ? input.paidAmount : null,
            notes: input.notes,
          })
          const savedPromotion = tierChanged ? null : (input.saved?.promotionId ?? null)
          if (savedPromotion !== input.promotionId) setSalePromotion(saleId, input.promotionId)
        }
        const draft = loadDraft(saleId)
        if (!draft) throw new Error('Venta no encontrada o sin permisos')
        return draft
      }),
  })

  const confirm = useMutation({
    mutationFn: (saleId: string): Promise<SaleResult> => run(() => parseResult(confirmSale(saleId))),
    onSuccess: async () => {
      // Existencias, ventas del cliente e historial de inventario cambian al confirmar.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['inventory', orgId] }),
        queryClient.invalidateQueries({ queryKey: ['customers', orgId] }),
        queryClient.invalidateQueries({ queryKey: root(orgId) }),
      ])
    },
  })

  return { saveDraft, confirm }
}
