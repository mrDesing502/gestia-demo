import { setRole } from './session'
import { configureLatency, getDb, reset, setClock } from './store'
import type { DemoDb } from './store'
import type { CustomerRow, Role, VariantRow, WarehouseRow } from './schema'

/** Estado limpio (datos de ejemplo recién sembrados) y rol elegido, con la latencia apagada. */
export function setup(role: Role = 'owner'): DemoDb {
  configureLatency({ enabled: false })
  setClock(null)
  reset()
  setRole(role)
  return getDb()
}

export function orgId(): string {
  return getDb().organizations[0].id
}

export function warehouse(code: 'BC' | 'Z4'): WarehouseRow {
  return getDb().warehouses.find((w) => w.code === code) as WarehouseRow
}

export function variantByName(productName: string, variantName?: string): VariantRow {
  const db = getDb()
  const product = db.products.find((p) => p.name === productName)
  if (!product) throw new Error(`Producto no encontrado: ${productName}`)
  const v = db.product_variants.find((x) => x.product_id === product.id && (variantName === undefined || x.name === variantName))
  if (!v) throw new Error(`Variante no encontrada: ${productName} ${variantName ?? ''}`)
  return v
}

export function customer(type: 'retail' | 'wholesale', withNit = true): CustomerRow {
  const c = getDb().customers.find(
    (x) => x.is_active && x.customer_type === type && (withNit ? x.nit.toUpperCase() !== 'CF' : x.nit.toUpperCase() === 'CF'),
  )
  if (!c) throw new Error('Cliente no encontrado')
  return c
}

export function stockQty(wh: WarehouseRow, variantId: string): number {
  return getDb().stock_levels.find((l) => l.warehouse_id === wh.id && l.variant_id === variantId)?.quantity ?? 0
}

/** Mensaje del error que lanza `fn`, o null si no lanza. */
export function errorOf(fn: () => unknown): string | null {
  try {
    fn()
    return null
  } catch (e) {
    return e instanceof Error ? e.message : String(e)
  }
}
