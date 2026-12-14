import { z } from 'zod'

const num = z.coerce.number()

/** Respuesta jsonb de `get_operational_dashboard`. Para staff el total del día no viene. */
export const operationalSchema = z.object({
  today_confirmed_sales_count: num,
  today_confirmed_sales_total: num.nullish(),
  pending_draft_sales_count: num,
  active_promotions_count: num,
  low_stock_items: z.array(
    z.object({
      warehouse_id: z.string(),
      warehouse_name: z.string(),
      variant_id: z.string(),
      product_name: z.string(),
      variant_name: z.string().nullable(),
      sku: z.string().nullable(),
      quantity: num,
      min_stock: num,
      shortfall: num,
    }),
  ),
  top_selling_items: z.array(
    z.object({
      variant_id: z.string(),
      product_name: z.string(),
      variant_name: z.string().nullable(),
      item_type: z.string(),
      total_units: num,
    }),
  ),
})
export type OperationalDashboard = z.infer<typeof operationalSchema>
export type LowStockItem = OperationalDashboard['low_stock_items'][number]
export type TopSellingItem = OperationalDashboard['top_selling_items'][number]

/** Respuesta jsonb de `get_financial_dashboard` (solo owner/admin). */
export const financialSchema = z.object({
  total_income: num,
  total_expense: num,
  net_cashflow: num,
  sales_total: num,
  promotion_discount_total: num,
  accounts_receivable: num,
  accounts_payable: num,
  profitability_by_type: z.array(
    z.object({ item_type: z.string(), gross_revenue: num, total_cost: num, gross_profit: num }),
  ),
})
export type FinancialDashboard = z.infer<typeof financialSchema>
export type ProfitabilityRow = FinancialDashboard['profitability_by_type'][number]

export const ITEM_TYPE_LABELS: Record<string, string> = { product: 'Productos', service: 'Servicios' }
export const itemTypeLabel = (t: string) => ITEM_TYPE_LABELS[t] ?? t

export const TOP_DAYS = [7, 30, 90] as const
export type TopDays = (typeof TOP_DAYS)[number]

export type SalesDay = { date: string; total: number; count: number }
