import { useQuery } from '@tanstack/react-query'
import { byText, includesTerm, newestFirst, run, selectRows } from '@/demo'

export const MIN_CHARS = 2
const LIMIT = 5

/** Compacta los espacios del texto buscado. */
export function safeTerm(term: string): string {
  return term.replace(/\s+/g, ' ').trim()
}

export type SearchScope = { orgId: string; products: boolean; customers: boolean; sales: boolean }

export type ProductHit = { id: string; name: string; sku: string | null }
export type CustomerHit = { id: string; name: string; detail: string | null }
/** Sin montos: la paleta nunca muestra totales. */
export type SaleHit = { id: string; saleNumber: string; customerName: string; createdAt: string }

export type SearchResults = { products: ProductHit[]; customers: CustomerHit[]; sales: SaleHit[] }

function searchProducts(term: string): ProductHit[] {
  const variants = selectRows('product_variants')
  const skuByProduct = new Map<string, string | null>()
  for (const v of variants) {
    if (includesTerm(term, v.sku, v.barcode) && !skuByProduct.has(v.product_id)) skuByProduct.set(v.product_id, v.sku)
  }
  return selectRows('products')
    .filter((p) => includesTerm(term, p.name) || skuByProduct.has(p.id))
    .toSorted((a, b) => byText(a.name, b.name))
    .slice(0, LIMIT)
    .map((p) => ({
      id: p.id,
      name: p.name,
      sku: skuByProduct.get(p.id) ?? variants.find((v) => v.product_id === p.id)?.sku ?? null,
    }))
}

function searchCustomers(term: string): CustomerHit[] {
  return selectRows('customers')
    .filter((c) => includesTerm(term, c.name, c.phone, c.email, c.nit))
    .toSorted((a, b) => byText(a.name, b.name))
    .slice(0, LIMIT)
    .map((c) => ({ id: c.id, name: c.name, detail: c.phone || c.email || c.nit || null }))
}

function searchSales(term: string): SaleHit[] {
  const customers = new Map(selectRows('customers').map((c) => [c.id, c]))
  return selectRows('sales')
    .filter((s) => {
      const c = customers.get(s.customer_id)
      return includesTerm(term, s.sale_number, c?.name, c?.nit)
    })
    .toSorted((a, b) => newestFirst(a.created_at, b.created_at))
    .slice(0, LIMIT)
    .map((s) => ({ id: s.id, saleNumber: s.sale_number, createdAt: s.created_at, customerName: customers.get(s.customer_id)?.name ?? s.billing_name }))
}

/** Busca solo en los grupos permitidos; `term` ya viene con debounce. */
export function useGlobalSearch(scope: SearchScope, term: string, enabled: boolean) {
  const clean = safeTerm(term)
  const active = enabled && clean.length >= MIN_CHARS
  return useQuery({
    queryKey: ['global-search', scope, clean],
    enabled: active,
    staleTime: 30_000,
    queryFn: (): Promise<SearchResults> =>
      run(() => ({
        products: scope.products ? searchProducts(clean) : [],
        customers: scope.customers ? searchCustomers(clean) : [],
        sales: scope.sales ? searchSales(clean) : [],
      })),
  })
}
