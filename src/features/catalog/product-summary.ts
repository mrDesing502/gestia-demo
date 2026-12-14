import { formatRange } from './money'
import type { ProductListRow } from './types'

export function summarize(row: ProductListRow) {
  const active = row.variants.filter((v) => v.is_active)
  const pool = active.length > 0 ? active : row.variants
  const sku = row.variants.find((v) => v.sku)?.sku ?? null
  return {
    variantCount: row.variants.length,
    sku,
    price: formatRange(pool.map((v) => v.price)),
    wholesale: formatRange(pool.map((v) => v.wholesale_price)),
  }
}
