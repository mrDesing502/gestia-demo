import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  byText,
  getDb,
  includesTerm,
  insertRow,
  newestFirst,
  recordStockMovement,
  run,
  selectRows,
  setStockMinLevel,
  updateRow,
} from '@/demo'
import type { RowOf } from '@/demo/schema'
import { PAGE_SIZE, type MovementFilters, type StockLevel, type StockMovement, type StockVariant, type Warehouse } from './types'

const root = (orgId: string) => ['inventory', orgId] as const
/** Guatemala no usa horario de verano: siempre UTC-6. */
const GT_OFFSET = '-06:00'

/** Variantes activas de productos activos que no son servicios, con el nombre y la imagen de su producto. */
function stockVariants(): StockVariant[] {
  const products = new Map(selectRows('products').map((p) => [p.id, p]))
  const out: StockVariant[] = []
  for (const v of selectRows('product_variants')) {
    const p = products.get(v.product_id)
    if (!v.is_active || !p || !p.is_active || p.item_type !== 'product') continue
    out.push(toStockVariant(v, p))
  }
  return out
}

function toStockVariant(v: RowOf<'product_variants'>, p: RowOf<'products'>): StockVariant {
  return {
    id: v.id,
    name: v.name,
    sku: v.sku,
    barcode: v.barcode,
    imageUrl: v.image_url ?? p.image_url,
    productId: v.product_id,
    productName: p.name,
    categoryId: p.category_id,
  }
}

export function useWarehousesQuery(orgId: string) {
  return useQuery({
    queryKey: [...root(orgId), 'warehouses'],
    queryFn: (): Promise<Warehouse[]> =>
      run(() => selectRows('warehouses').toSorted((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0))),
  })
}

/** Variantes activas de productos activos (los servicios no manejan existencias). */
export function useStockVariantsQuery(orgId: string) {
  return useQuery({
    queryKey: [...root(orgId), 'variants'],
    queryFn: (): Promise<StockVariant[]> => run(stockVariants),
  })
}

export function useStockLevelsQuery(orgId: string) {
  return useQuery({
    queryKey: [...root(orgId), 'levels'],
    queryFn: (): Promise<StockLevel[]> => run(() => selectRows('stock_levels')),
  })
}

/** Buscador de variantes para el panel de movimientos. */
export function useVariantSearchQuery(orgId: string, term: string) {
  const clean = term.replace(/\s+/g, ' ').trim()
  return useQuery({
    queryKey: [...root(orgId), 'variant-search', clean],
    enabled: clean.length >= 2,
    placeholderData: keepPreviousData,
    queryFn: (): Promise<StockVariant[]> =>
      run(() => {
        const all = stockVariants()
        const own = all.filter((v) => includesTerm(clean, v.name, v.sku, v.barcode))
        const viaProduct = all.filter((v) => includesTerm(clean, v.productName))
        const seen = new Set<string>()
        const out: StockVariant[] = []
        for (const v of [...own.slice(0, 8), ...viaProduct.slice(0, 8)]) {
          if (seen.has(v.id)) continue
          seen.add(v.id)
          out.push(v)
        }
        return out.slice(0, 8)
      }),
  })
}

/** Existencias de una variante en todas las bodegas (para la vista previa del movimiento). */
export function useVariantLevelsQuery(orgId: string, variantId: string | null) {
  return useQuery({
    queryKey: [...root(orgId), 'variant-levels', variantId],
    enabled: Boolean(variantId),
    queryFn: (): Promise<StockLevel[]> => run(() => selectRows('stock_levels').filter((l) => l.variant_id === variantId)),
  })
}

export type MovementDetail = { productName: string; variantName: string; sku: string | null }
export type MovementsResult = {
  rows: StockMovement[]
  total: number
  variants: Map<string, MovementDetail>
  authors: Map<string, string>
  /** Número legible de la venta o la compra de origen, por id del documento */
  documents: Map<string, string>
}

/** Fecha 'YYYY-MM-DD' sumando días, sin pasar por zonas horarias. */
function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

export function useMovementsQuery(orgId: string, filters: MovementFilters, canSeeDocuments: boolean) {
  return useQuery({
    queryKey: [...root(orgId), 'movements', filters, canSeeDocuments],
    placeholderData: keepPreviousData,
    queryFn: (): Promise<MovementsResult> =>
      run(() => {
        const products = new Map(selectRows('products').map((p) => [p.id, p]))
        const variants = new Map(selectRows('product_variants').map((v) => [v.id, v]))
        const term = filters.q.replace(/\s+/g, ' ').trim()
        const fromMs = filters.from ? Date.parse(`${filters.from}T00:00:00${GT_OFFSET}`) : null
        const toMs = filters.to ? Date.parse(`${addDays(filters.to, 1)}T00:00:00${GT_OFFSET}`) : null

        const matching = selectRows('stock_movements')
          .filter((m) => {
            if (filters.variantId && m.variant_id !== filters.variantId) return false
            if (term && !filters.variantId) {
              const v = variants.get(m.variant_id)
              const productName = v ? products.get(v.product_id)?.name : undefined
              if (!v || !includesTerm(term, v.name, v.sku, v.barcode, productName)) return false
            }
            if (filters.type && m.movement_type !== filters.type) return false
            if (filters.warehouseId && m.warehouse_id !== filters.warehouseId && m.target_warehouse_id !== filters.warehouseId) return false
            const at = Date.parse(m.created_at)
            if (fromMs !== null && at < fromMs) return false
            if (toMs !== null && at >= toMs) return false
            return true
          })
          .toSorted((a, b) => newestFirst(a.created_at, b.created_at) || byText(a.id, b.id))
        const from = (filters.page - 1) * PAGE_SIZE
        const rows = matching.slice(from, from + PAGE_SIZE)

        const sales = canSeeDocuments ? new Map(selectRows('sales').map((s) => [s.id, s.sale_number])) : new Map<string, string>()
        const orders = canSeeDocuments ? new Map(selectRows('purchase_orders').map((o) => [o.id, o.po_number])) : new Map<string, string>()
        const documents = new Map<string, string>()
        const detail = new Map<string, MovementDetail>()
        for (const m of rows) {
          const v = variants.get(m.variant_id)
          if (v) detail.set(v.id, { productName: products.get(v.product_id)?.name ?? 'Producto', variantName: v.name, sku: v.sku })
          if (m.reference_id) {
            const number = sales.get(m.reference_id) ?? orders.get(m.reference_id)
            if (number) documents.set(m.reference_id, number)
          }
        }
        const profiles = new Map(getDb().profiles.map((p) => [p.id, p.full_name ?? 'Sin nombre']))
        const authors = new Map<string, string>()
        for (const m of rows) if (m.created_by && profiles.has(m.created_by)) authors.set(m.created_by, profiles.get(m.created_by)!)
        return { rows, total: matching.length, variants: detail, authors, documents }
      }),
  })
}

export type WarehouseInput = { name: string; code: string | null; address: string | null }

export type MovementResult = {
  movement_id: string
  warehouse_id: string
  variant_id: string
  new_quantity: number
  min_stock: number
  low_stock_alert: boolean
}

export type MovementArgs = {
  type: 'in' | 'out' | 'transfer'
  warehouseId: string
  targetWarehouseId: string | null
  variantId: string
  quantity: number
  reason: string | null
}

/** Mutaciones de inventario; todas refrescan lo que cuelga de `['inventory', orgId]`. */
export function useInventoryMutations(orgId: string) {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: root(orgId) })

  const recordMovement = useMutation({
    mutationFn: (a: MovementArgs): Promise<MovementResult> =>
      run(() =>
        recordStockMovement({
          orgId,
          warehouseId: a.warehouseId,
          variantId: a.variantId,
          movementType: a.type,
          quantity: a.quantity,
          targetWarehouseId: a.targetWarehouseId,
          reason: a.reason,
        }),
      ),
    onSuccess: refresh,
  })

  const setMinStock = useMutation({
    mutationFn: (v: { warehouseId: string; variantId: string; minStock: number }) =>
      run(() => void setStockMinLevel({ orgId, warehouseId: v.warehouseId, variantId: v.variantId, minStock: v.minStock })),
    onSuccess: refresh,
  })

  /** Solo puede haber una principal: primero se libera la actual y luego se marca la nueva. */
  function promote(id: string, currentDefaultId: string | null) {
    if (currentDefaultId === id) return
    if (currentDefaultId) updateRow('warehouses', currentDefaultId, { is_default: false })
    try {
      updateRow('warehouses', id, { is_default: true })
    } catch (error) {
      if (currentDefaultId) updateRow('warehouses', currentDefaultId, { is_default: true })
      throw error
    }
  }

  const saveWarehouse = useMutation({
    mutationFn: (v: { id?: string; warehouse: WarehouseInput; makeDefault: boolean; currentDefaultId: string | null }) =>
      run(() => {
        let id = v.id
        if (id) updateRow('warehouses', id, v.warehouse)
        else id = insertRow('warehouses', { ...v.warehouse, is_default: false }).id
        if (v.makeDefault) promote(id, v.currentDefaultId)
      }),
    onSettled: refresh,
  })

  const makeDefault = useMutation({
    mutationFn: (v: { id: string; currentDefaultId: string | null }) => run(() => promote(v.id, v.currentDefaultId)),
    onSettled: refresh,
  })

  const setWarehouseActive = useMutation({
    mutationFn: (v: { id: string; active: boolean }) => run(() => void updateRow('warehouses', v.id, { is_active: v.active })),
    onSettled: refresh,
  })

  return { recordMovement, setMinStock, saveWarehouse, makeDefault, setWarehouseActive }
}
