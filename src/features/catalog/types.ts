import type { RowOf } from '@/demo/schema'

export type Category = RowOf<'categories'>
export type Brand = RowOf<'brands'>
export type Product = RowOf<'products'>
export type Variant = RowOf<'product_variants'>

export type ItemType = 'product' | 'service'

export function isItemType(value: string): value is ItemType {
  return value === 'product' || value === 'service'
}

/** Fila de la lista: producto con el resumen de sus variantes (sin costos). */
export type ProductListRow = Product & {
  variants: Pick<Variant, 'id' | 'sku' | 'price' | 'wholesale_price' | 'is_active'>[]
}

export type StatusFilter = 'activos' | 'inactivos' | 'todos'

export type ProductFilters = {
  q: string
  categoryId: string | null
  brandId: string | null
  status: StatusFilter
  servicesOnly: boolean
  page: number
}

export const PAGE_SIZE = 25
