import { toCents } from './money'
import type { Product, ProductSort } from './shopify/types'

export interface CatalogFilters {
  query: string
  vendors: string[]
  sizes: string[]
  conditions: string[]
  /** Price bounds in whole dollars; null means no bound. */
  minPrice: number | null
  maxPrice: number | null
  inStockOnly: boolean
  sort: ProductSort
}

export const emptyFilters = (): CatalogFilters => ({
  query: '',
  vendors: [],
  sizes: [],
  conditions: [],
  minPrice: null,
  maxPrice: null,
  inStockOnly: false,
  sort: 'featured',
})

export function conditionOf(product: Product): string {
  const tag = product.tags.find(t => t.startsWith('condition:'))
  return tag === 'condition:used' ? 'Used' : 'New'
}

const priceOf = (p: Product) => toCents(p.priceRange.minVariantPrice.amount)

function hasSizeInStock(product: Product, sizes: string[]) {
  return product.variants.some(v =>
    v.availableForSale && v.selectedOptions.some(o => o.name === 'Size' && sizes.includes(o.value)))
}

export function applyFilters(products: Product[], f: CatalogFilters): Product[] {
  const q = f.query.trim().toLowerCase()
  const result = products.filter((p) => {
    if (q && !`${p.title} ${p.vendor} ${p.productType}`.toLowerCase().includes(q)) return false
    if (f.vendors.length && !f.vendors.includes(p.vendor)) return false
    if (f.conditions.length && !f.conditions.includes(conditionOf(p))) return false
    if (f.sizes.length && !hasSizeInStock(p, f.sizes)) return false
    if (f.inStockOnly && !p.availableForSale) return false
    const price = priceOf(p)
    if (f.minPrice !== null && price < f.minPrice * 100) return false
    if (f.maxPrice !== null && price > f.maxPrice * 100) return false
    return true
  })

  // Original order is the store's own order ("featured", newest first).
  const indexed = result.map((p, i) => ({ p, i }))
  const featuredRank = (p: Product) => (p.tags.includes('featured') ? 0 : 1)
  indexed.sort((a, b) => {
    switch (f.sort) {
      case 'price-asc': return priceOf(a.p) - priceOf(b.p) || a.i - b.i
      case 'price-desc': return priceOf(b.p) - priceOf(a.p) || a.i - b.i
      case 'newest': return a.i - b.i
      default: return featuredRank(a.p) - featuredRank(b.p) || a.i - b.i
    }
  })
  return indexed.map(x => x.p)
}

/** Every size offered in a set of products, in size order. */
export function sizesIn(products: Product[]): string[] {
  const sizes = new Set<string>()
  for (const p of products)
    for (const v of p.variants)
      for (const o of v.selectedOptions)
        if (o.name === 'Size') sizes.add(o.value)
  const order = ['XS', 'S', 'M', 'L', 'XL', 'XXL']
  return [...sizes].sort((a, b) => {
    const na = Number(a), nb = Number(b)
    if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb
    return order.indexOf(a) - order.indexOf(b)
  })
}

export function priceBounds(products: Product[]): [number, number] {
  if (!products.length) return [0, 0]
  const prices = products.map(p => priceOf(p) / 100)
  return [Math.floor(Math.min(...prices)), Math.ceil(Math.max(...prices))]
}
