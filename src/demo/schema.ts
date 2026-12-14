/**
 * Tipos de las filas que guarda la demo. Un tipo por tabla; los nombres de columna coinciden con los que
 * esperan los componentes. Fechas como texto ISO; dinero y cantidades como número.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Role = 'owner' | 'admin' | 'staff'

export type OrganizationRow = {
  id: string
  name: string
  slug: string
  business_type: string
  currency: string
  timezone: string
  logo_path: string | null
  modules: Json
  created_at: string
  updated_at: string
}

export type ProfileRow = {
  id: string
  full_name: string | null
  avatar: string | null
  created_at: string
  updated_at: string
}

export type MembershipRow = {
  id: string
  user_id: string
  organization_id: string
  role: Role
  created_at: string
}

export type InvitationRow = {
  id: string
  organization_id: string
  email: string
  role: string
  token: string
  expires_at: string | null
  accepted_at: string | null
  created_by: string | null
  created_at: string
}

export type AuditLogRow = {
  id: string
  organization_id: string
  user_id: string | null
  action: 'insert' | 'update' | 'delete'
  table_name: string
  record_id: string | null
  diff: Json
  created_at: string
}

export type CategoryRow = {
  id: string
  organization_id: string
  parent_id: string | null
  name: string
  slug: string
  description: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type BrandRow = {
  id: string
  organization_id: string
  name: string
  slug: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export type ProductRow = {
  id: string
  organization_id: string
  category_id: string | null
  brand_id: string | null
  item_type: 'product' | 'service'
  name: string
  slug: string
  description: string | null
  image_url: string | null
  custom_fields: Json
  is_active: boolean
  created_at: string
  updated_at: string
}

export type VariantRow = {
  id: string
  organization_id: string
  product_id: string
  name: string
  sku: string | null
  barcode: string | null
  options: Json
  cost: number
  price: number
  wholesale_price: number
  image_url: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type WarehouseRow = {
  id: string
  organization_id: string
  name: string
  code: string | null
  address: string | null
  is_default: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

export type StockLevelRow = {
  id: string
  organization_id: string
  warehouse_id: string
  variant_id: string
  quantity: number
  min_stock: number
  updated_at: string
}

export type StockMovementRow = {
  id: string
  organization_id: string
  warehouse_id: string
  target_warehouse_id: string | null
  variant_id: string
  movement_type: 'in' | 'out' | 'transfer'
  quantity: number
  reason: string | null
  reference_type: string | null
  reference_id: string | null
  created_by: string | null
  created_at: string
}

export type CustomerRow = {
  id: string
  organization_id: string
  customer_type: 'retail' | 'wholesale'
  name: string
  nit: string
  phone: string | null
  email: string | null
  address: string | null
  department: string | null
  is_active: boolean
  created_by: string | null
  created_at: string
  updated_at: string
}

export type CustomerNoteRow = {
  id: string
  organization_id: string
  customer_id: string
  interaction_type: string
  note: string
  created_by: string | null
  created_at: string
  updated_at: string
}

export type SupplierRow = {
  id: string
  organization_id: string
  name: string
  nit: string
  contact_name: string | null
  phone: string | null
  email: string | null
  address: string | null
  notes: string | null
  is_active: boolean
  created_by: string | null
  created_at: string
  updated_at: string
}

export type PromotionRow = {
  id: string
  organization_id: string
  name: string
  code: string | null
  description: string | null
  discount_type: 'percentage' | 'fixed'
  discount_value: number
  target_segment: 'all' | 'retail' | 'wholesale'
  min_purchase_amount: number
  max_uses: number | null
  uses_count: number
  starts_at: string
  ends_at: string | null
  is_active: boolean
  created_by: string | null
  created_at: string
  updated_at: string
}

export type SaleStatus = 'draft' | 'confirmed' | 'cancelled'
export type PaymentMethod = 'cash' | 'transfer' | 'card' | 'credit'
export type PaymentStatus = 'paid' | 'pending' | 'partial'

export type SaleRow = {
  id: string
  organization_id: string
  sale_number: string
  customer_id: string
  warehouse_id: string
  promotion_id: string | null
  price_tier: 'retail' | 'wholesale'
  billing_name: string
  billing_nit: string
  status: SaleStatus
  payment_method: PaymentMethod
  payment_status: PaymentStatus
  paid_amount: number
  subtotal: number
  discount_total: number
  promotion_discount: number
  total: number
  notes: string | null
  cancellation_reason: string | null
  confirmed_at: string | null
  cancelled_at: string | null
  cancelled_by: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export type SaleItemRow = {
  id: string
  organization_id: string
  sale_id: string
  variant_id: string
  quantity: number
  unit_cost: number
  unit_price: number
  discount: number
  subtotal: number
  /** Lo que se descontó del inventario al confirmar; la anulación repone exactamente esto. */
  stock_qty: number
  created_at: string
}

export type PurchaseStatus = 'draft' | 'received' | 'cancelled'

export type PurchaseOrderRow = {
  id: string
  organization_id: string
  po_number: string
  supplier_id: string
  warehouse_id: string
  status: PurchaseStatus
  payment_method: PaymentMethod
  payment_status: PaymentStatus
  paid_amount: number
  subtotal: number
  total: number
  notes: string | null
  cancellation_reason: string | null
  received_at: string | null
  cancelled_at: string | null
  cancelled_by: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export type PurchaseItemRow = {
  id: string
  organization_id: string
  purchase_order_id: string
  variant_id: string
  quantity: number
  unit_cost: number
  subtotal: number
  /** Lo que se sumó al inventario al recibir; la anulación retira exactamente esto. */
  stock_qty: number
  /** Costo de la variante antes de que esta compra lo actualizara (null si no lo actualizó). */
  previous_cost: number | null
  created_at: string
}

export type FinancialMovementRow = {
  id: string
  organization_id: string
  movement_type: 'income' | 'expense'
  category: string
  amount: number
  payment_method: 'cash' | 'transfer' | 'card'
  description: string
  reference_type: 'sale' | 'purchase_order' | 'manual'
  reference_id: string | null
  movement_date: string
  created_by: string | null
  created_at: string
  updated_at: string
}

export type CounterRow = { organization_id: string; last_value: number }

/** Todas las tablas de la demo. */
export type Tables = {
  organizations: OrganizationRow[]
  profiles: ProfileRow[]
  memberships: MembershipRow[]
  invitations: InvitationRow[]
  audit_log: AuditLogRow[]
  categories: CategoryRow[]
  brands: BrandRow[]
  products: ProductRow[]
  product_variants: VariantRow[]
  warehouses: WarehouseRow[]
  stock_levels: StockLevelRow[]
  stock_movements: StockMovementRow[]
  customers: CustomerRow[]
  customer_notes: CustomerNoteRow[]
  suppliers: SupplierRow[]
  promotions: PromotionRow[]
  sales: SaleRow[]
  sale_items: SaleItemRow[]
  purchase_orders: PurchaseOrderRow[]
  purchase_order_items: PurchaseItemRow[]
  financial_movements: FinancialMovementRow[]
  sale_counters: CounterRow[]
  purchase_counters: CounterRow[]
}

export type TableName = keyof Tables
export type RowOf<T extends TableName> = Tables[T][number]

export const TABLE_NAMES: readonly TableName[] = [
  'organizations',
  'profiles',
  'memberships',
  'invitations',
  'audit_log',
  'categories',
  'brands',
  'products',
  'product_variants',
  'warehouses',
  'stock_levels',
  'stock_movements',
  'customers',
  'customer_notes',
  'suppliers',
  'promotions',
  'sales',
  'sale_items',
  'purchase_orders',
  'purchase_order_items',
  'financial_movements',
  'sale_counters',
  'purchase_counters',
]

/** Tablas cuyas mutaciones quedan en la bitácora (el resto, como las existencias, no). */
export const AUDITED_TABLES: readonly TableName[] = [
  'organizations',
  'memberships',
  'invitations',
  'categories',
  'brands',
  'products',
  'product_variants',
  'warehouses',
  'customers',
  'customer_notes',
  'sales',
  'sale_items',
  'suppliers',
  'purchase_orders',
  'purchase_order_items',
  'financial_movements',
  'promotions',
]
