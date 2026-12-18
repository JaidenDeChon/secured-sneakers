import { describe, expect, it } from 'vitest'
import { applyFilters, emptyFilters, priceBounds, sizesIn } from '~/lib/catalog-filters'
import { createMockApi, memoryStorage } from '~/lib/shopify/mock/mock-api'

const api = createMockApi(memoryStorage())

describe('catalog filters', async () => {
  const all = await api.getProducts()
  const sneakers = await api.getProducts('sneakers')

  it('puts featured pairs first by default', () => {
    const out = applyFilters(sneakers, emptyFilters())
    expect(out[0]!.tags).toContain('featured')
    expect(out).toHaveLength(sneakers.length)
  })

  it('filters one-off pairs by their size and skips sold ones', () => {
    expect(applyFilters(sneakers, { ...emptyFilters(), sizes: ['13'] }).map(p => p.handle))
      .toEqual(['kinetic-boost-350-solar-lime'])
    // Two pairs come in size 10, and the Violet Haze has already sold.
    expect(applyFilters(sneakers, { ...emptyFilters(), sizes: ['10'] }).map(p => p.handle))
      .toEqual(['air-jordan-1-retro-high-og-chicago'])
  })

  it('filters by price and condition together', () => {
    const out = applyFilters(sneakers, { ...emptyFilters(), conditions: ['Used'], maxPrice: 170 })
    expect(out.map(p => p.handle).sort()).toEqual(['daybreak-trail-copper-canyon', 'daybreak-trail-ice-pink'])
  })

  it('sorts by price both ways', () => {
    const up = applyFilters(all, { ...emptyFilters(), sort: 'price-asc' }).map(p => Number(p.priceRange.minVariantPrice.amount))
    expect(up).toEqual([...up].sort((a, b) => a - b))
    const down = applyFilters(all, { ...emptyFilters(), sort: 'price-desc' }).map(p => Number(p.priceRange.minVariantPrice.amount))
    expect(down).toEqual([...down].sort((a, b) => b - a))
  })

  it('lists sizes in shoe-size then apparel order and finds price bounds', () => {
    expect(sizesIn(sneakers)[0]).toBe('7.5')
    expect(sizesIn(sneakers).at(-1)).toBe('13')
    expect(priceBounds(all)[0]).toBeLessThan(priceBounds(all)[1])
  })
})
