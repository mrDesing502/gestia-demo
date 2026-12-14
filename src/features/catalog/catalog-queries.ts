import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { byText, deleteRow, includesTerm, insertRow, run, selectRows, updateRow } from '@/demo'
import type { RowOf } from '@/demo/schema'
import { descendantIds } from './category-tree'
import { PAGE_SIZE, type Brand, type Category, type Product, type ProductFilters, type ProductListRow, type Variant } from './types'

const root = (orgId: string) => ['catalog', orgId] as const

export function useCategoriesQuery(orgId: string) {
  return useQuery({
    queryKey: [...root(orgId), 'categories'],
    queryFn: (): Promise<Category[]> => run(() => selectRows('categories').toSorted((a, b) => byText(a.name, b.name))),
  })
}

export function useBrandsQuery(orgId: string) {
  return useQuery({
    queryKey: [...root(orgId), 'brands'],
    queryFn: (): Promise<Brand[]> => run(() => selectRows('brands').toSorted((a, b) => byText(a.name, b.name))),
  })
}

/** Cuántos productos hay por categoría y por marca (para las pantallas de categorías y marcas). */
export function useProductCountsQuery(orgId: string) {
  return useQuery({
    queryKey: [...root(orgId), 'counts'],
    queryFn: () =>
      run(() => {
        const byCategory = new Map<string, number>()
        const byBrand = new Map<string, number>()
        for (const p of selectRows('products')) {
          if (p.category_id) byCategory.set(p.category_id, (byCategory.get(p.category_id) ?? 0) + 1)
          if (p.brand_id) byBrand.set(p.brand_id, (byBrand.get(p.brand_id) ?? 0) + 1)
        }
        return { byCategory, byBrand }
      }),
  })
}

export function useTotalsQuery(orgId: string) {
  return useQuery({
    queryKey: [...root(orgId), 'totals'],
    queryFn: () => run(() => ({ products: selectRows('products').length, variants: selectRows('product_variants').length })),
  })
}

export function useProductsQuery(orgId: string, filters: ProductFilters, categories: Category[]) {
  return useQuery({
    queryKey: [...root(orgId), 'products', filters],
    placeholderData: keepPreviousData,
    queryFn: (): Promise<{ rows: ProductListRow[]; total: number }> =>
      run(() => {
        const variants = selectRows('product_variants')
        const byProduct = new Map<string, Variant[]>()
        for (const v of variants) byProduct.set(v.product_id, [...(byProduct.get(v.product_id) ?? []), v])
        const categoryIds = filters.categoryId ? descendantIds(categories, filters.categoryId) : null
        const matching = selectRows('products')
          .filter((p) => {
            if (filters.q.trim()) {
              const own = includesTerm(filters.q, p.name)
              const viaVariant = (byProduct.get(p.id) ?? []).some((v) => includesTerm(filters.q, v.sku, v.barcode))
              if (!own && !viaVariant) return false
            }
            if (categoryIds && !(p.category_id && categoryIds.has(p.category_id))) return false
            if (filters.brandId && p.brand_id !== filters.brandId) return false
            if (filters.status !== 'todos' && p.is_active !== (filters.status === 'activos')) return false
            if (filters.servicesOnly && p.item_type !== 'service') return false
            return true
          })
          .toSorted((a, b) => byText(a.name, b.name))
        const from = (filters.page - 1) * PAGE_SIZE
        const rows = matching.slice(from, from + PAGE_SIZE).map((p) => ({
          ...p,
          variants: (byProduct.get(p.id) ?? []).map((v) => ({
            id: v.id,
            sku: v.sku,
            price: v.price,
            wholesale_price: v.wholesale_price,
            is_active: v.is_active,
          })),
        }))
        return { rows, total: matching.length }
      }),
  })
}

export function useProductQuery(orgId: string, productId: string | undefined) {
  return useQuery({
    queryKey: [...root(orgId), 'product', productId],
    enabled: Boolean(productId),
    queryFn: (): Promise<Product | null> => run(() => selectRows('products').find((p) => p.id === productId) ?? null),
  })
}

export function useVariantsQuery(orgId: string, productId: string | undefined) {
  return useQuery({
    queryKey: [...root(orgId), 'variants', productId],
    enabled: Boolean(productId),
    queryFn: (): Promise<Variant[]> =>
      run(() =>
        selectRows('product_variants')
          .filter((v) => v.product_id === productId)
          .toSorted((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0)),
      ),
  })
}

export type ProductInput = {
  name: string
  slug: string
  item_type: string
  category_id: string | null
  brand_id: string | null
  description: string | null
  image_url: string | null
  is_active: boolean
}
export type VariantInput = {
  name: string
  sku: string | null
  barcode: string | null
  options: Record<string, string>
  cost: number
  price: number
  wholesale_price: number
  image_url: string | null
  is_active: boolean
}
export type CategoryInput = { name: string; parent_id: string | null; description: string | null; is_active: boolean }
export type BrandInput = { name: string; is_active: boolean }

/** Mutaciones del catálogo; todas refrescan lo que cuelga de `['catalog', orgId]`. */
export function useCatalogMutations(orgId: string) {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: root(orgId) })

  const createProduct = useMutation({
    mutationFn: (v: { product: ProductInput; variant: VariantInput }): Promise<Product> =>
      run(() => {
        const product = insertRow('products', v.product as Partial<RowOf<'products'>>)
        try {
          insertRow('product_variants', { ...v.variant, product_id: product.id })
        } catch (error) {
          deleteRow('products', product.id)
          throw error
        }
        return product
      }),
    onSuccess: refresh,
  })

  const updateProduct = useMutation({
    mutationFn: (v: { id: string; product: ProductInput }) =>
      run(() => void updateRow('products', v.id, v.product as Partial<RowOf<'products'>>)),
    onSuccess: refresh,
  })

  const saveVariant = useMutation({
    mutationFn: (v: { id?: string; productId: string; variant: VariantInput }) =>
      run(() => {
        if (v.id) updateRow('product_variants', v.id, v.variant)
        else insertRow('product_variants', { ...v.variant, product_id: v.productId })
      }),
    onSuccess: refresh,
  })

  const saveCategory = useMutation({
    mutationFn: (v: { id?: string; slug: string; category: CategoryInput }) =>
      run(() => {
        if (v.id) updateRow('categories', v.id, v.category)
        else insertRow('categories', { ...v.category, slug: v.slug })
      }),
    onSuccess: refresh,
  })

  const saveBrand = useMutation({
    mutationFn: (v: { id?: string; slug: string; brand: BrandInput }) =>
      run(() => {
        if (v.id) updateRow('brands', v.id, v.brand)
        else insertRow('brands', { ...v.brand, slug: v.slug })
      }),
    onSuccess: refresh,
  })

  return { createProduct, updateProduct, saveVariant, saveCategory, saveBrand }
}
