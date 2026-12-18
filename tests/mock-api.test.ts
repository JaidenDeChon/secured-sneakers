import { describe, expect, it } from 'vitest'
import { applyFilters, emptyFilters, sizesIn } from '~/lib/catalog-filters'
import { buildCatalog } from '~/lib/shopify/mock/catalog'
import { createMockApi, MAX_LINE_QUANTITY, memoryStorage } from '~/lib/shopify/mock/mock-api'
import { normalizeProduct } from '~/lib/shopify/normalize'
import { hasShoeModel } from '~/lib/colorways'

describe('sample catalog', () => {
  const raw = buildCatalog()

  it('uses the Storefront API connection shape', () => {
    const first = raw[0]!
    expect(first.id).toMatch(/^gid:\/\/shopify\/Product\//)
    expect(first.variants.edges[0]!.node.id).toMatch(/^gid:\/\/shopify\/ProductVariant\//)
    expect(first.options[0]!.optionValues.length).toBeGreaterThan(0)
  })

  it('has unique handles and variant ids', () => {
    expect(new Set(raw.map(p => p.handle)).size).toBe(raw.length)
    const ids = raw.flatMap(p => p.variants.edges.map(e => e.node.id))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('points every sneaker at a 3D model', () => {
    for (const p of raw.filter(p => p.productType === 'Sneakers')) {
      const id = p.featuredImage!.url.split('/')[3]!
      expect(hasShoeModel(id), p.handle).toBe(true)
    }
  })

  it('keeps price ranges consistent with variants', () => {
    for (const p of raw.map(normalizeProduct)) {
      const cents = p.variants.map(v => Math.round(Number(v.price.amount) * 100))
      expect(Math.round(Number(p.priceRange.minVariantPrice.amount) * 100)).toBe(Math.min(...cents))
      expect(Math.round(Number(p.priceRange.maxVariantPrice.amount) * 100)).toBe(Math.max(...cents))
      expect(p.availableForSale).toBe(p.variants.some(v => v.availableForSale))
    }
  })
})

describe('mock cart', () => {
  const api = createMockApi(memoryStorage())

  async function firstAvailableVariant(handle: string) {
    const product = (await api.getProduct(handle))!
    return product.variants.find(v => v.availableForSale)!
  }

  it('creates a cart, merges repeat adds and totals correctly', async () => {
    const runner = await firstAvailableVariant('velo-runner-1-bred-signal')      // $240
    const tee = await firstAvailableVariant('velo-box-tee-bone')                 // $48
    let cart = await api.createCart([{ merchandiseId: tee.id, quantity: 1 }])
    cart = await api.addLines(cart.id, [{ merchandiseId: tee.id, quantity: 2 }, { merchandiseId: runner.id, quantity: 1 }])

    expect(cart.lines).toHaveLength(2)
    expect(cart.totalQuantity).toBe(4)
    expect(cart.lines[0]!.cost.totalAmount.amount).toBe('144.00')
    expect(cart.lines[1]!.cost.totalAmount.amount).toBe('240.00')
    expect(cart.cost.subtotalAmount.amount).toBe('384.00')
  })

  it('sells each pair of sneakers as a one-off in a single size', async () => {
    const sneakers = await api.getProducts('sneakers')
    for (const p of sneakers) {
      expect(p.variants).toHaveLength(1)
      expect(p.options).toEqual([{ name: 'Size', values: [p.variants[0]!.title] }])
    }
    const jordan = (await api.getProduct('air-jordan-1-retro-high-og-chicago'))!
    expect(jordan.variants[0]!.title).toBe('10')
    expect(jordan.variants[0]!.quantityAvailable).toBe(1)
  })

  it('never puts more than one of a one-off pair in the bag', async () => {
    const pair = await firstAvailableVariant('velo-runner-1-bred-signal')
    let cart = await api.createCart([{ merchandiseId: pair.id, quantity: 3 }])
    expect(cart.lines[0]!.quantity).toBe(1)
    cart = await api.addLines(cart.id, [{ merchandiseId: pair.id, quantity: 1 }])
    expect(cart.totalQuantity).toBe(1)
    cart = await api.updateLines(cart.id, [{ id: cart.lines[0]!.id, quantity: 2 }])
    expect(cart.lines[0]!.quantity).toBe(1)
    expect(cart.cost.subtotalAmount.amount).toBe('240.00')
  })

  it('updates, clamps and removes lines', async () => {
    const tee = await firstAvailableVariant('velo-box-tee-bone')
    let cart = await api.createCart([{ merchandiseId: tee.id, quantity: 1 }])
    const lineId = cart.lines[0]!.id
    cart = await api.updateLines(cart.id, [{ id: lineId, quantity: 99 }])
    expect(cart.lines[0]!.quantity).toBe(MAX_LINE_QUANTITY)
    cart = await api.updateLines(cart.id, [{ id: lineId, quantity: 0 }])
    expect(cart.lines).toHaveLength(0)
    expect(cart.cost.subtotalAmount.amount).toBe('0.00')

    cart = await api.addLines(cart.id, [{ merchandiseId: tee.id, quantity: 2 }])
    cart = await api.removeLines(cart.id, [cart.lines[0]!.id])
    expect(cart.totalQuantity).toBe(0)
  })

  it('refuses pairs that have sold', async () => {
    const product = (await api.getProduct('kinetic-boost-350-violet-haze'))!
    expect(product.availableForSale).toBe(false)
    await expect(api.createCart([{ merchandiseId: product.variants[0]!.id, quantity: 1 }])).rejects.toThrow(/already sold/)
  })

  it('reloads a saved cart', async () => {
    const tee = await firstAvailableVariant('velo-box-tee-bone')
    const cart = await api.createCart([{ merchandiseId: tee.id, quantity: 2 }])
    const again = await api.getCart(cart.id)
    expect(again?.cost.subtotalAmount.amount).toBe('96.00')
  })
})

describe('collection filters', async () => {
  const api = createMockApi(memoryStorage())
  const sneakers = await api.getProducts('sneakers')

  it('only returns products in the collection', async () => {
    expect(sneakers.every(p => p.productType === 'Sneakers')).toBe(true)
    expect((await api.getProducts('all')).length).toBeGreaterThan(sneakers.length)
  })

  it('filters by size, brand, condition and price', () => {
    const size9 = applyFilters(sneakers, { ...emptyFilters(), sizes: ['9'] })
    expect(size9.map(p => p.handle).sort()).toEqual(['daybreak-trail-copper-canyon', 'northpaw-court-hi-emerald-vault'])

    expect(applyFilters(sneakers, { ...emptyFilters(), vendors: ['Kinetic'] }).every(p => p.vendor === 'Kinetic')).toBe(true)
    expect(applyFilters(sneakers, { ...emptyFilters(), conditions: ['Used'] }).every(p => p.tags.includes('condition:used'))).toBe(true)
    const cheap = applyFilters(sneakers, { ...emptyFilters(), maxPrice: 200 })
    expect(cheap.every(p => Number(p.priceRange.minVariantPrice.amount) <= 200)).toBe(true)
  })

  it('sorts by price both ways', () => {
    const asc = applyFilters(sneakers, { ...emptyFilters(), sort: 'price-asc' }).map(p => Number(p.priceRange.minVariantPrice.amount))
    expect(asc).toEqual([...asc].sort((a, b) => a - b))
    const desc = applyFilters(sneakers, { ...emptyFilters(), sort: 'price-desc' }).map(p => Number(p.priceRange.minVariantPrice.amount))
    expect(desc).toEqual([...desc].sort((a, b) => b - a))
  })

  it('searches titles and brands', () => {
    expect(applyFilters(sneakers, { ...emptyFilters(), query: 'glacier' }).map(p => p.handle)).toEqual(['kinetic-boost-350-glacier'])
  })

  it('lists sizes in order', () => {
    expect(sizesIn(sneakers).slice(0, 3)).toEqual(['7.5', '8', '8.5'])
  })
})
