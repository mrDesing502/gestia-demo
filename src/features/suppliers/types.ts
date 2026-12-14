import type { RowOf } from '@/demo/schema'

export type Supplier = RowOf<'suppliers'>

export type SupplierFilter = 'activos' | 'inactivos' | 'todos'

export type SupplierFilters = { q: string; filter: SupplierFilter }

export const LIST_PAGE_SIZE = 50
