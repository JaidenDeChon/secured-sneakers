// Sample catalog for the demo. Secured Sneakers buys one-off pairs rather
// than stocking runs of sizes, so every sneaker here is a single pair in a
// single size, and so is every card. Apart from the Air Jordan 1 in the hero,
// brands, models and prices are invented.
// It is expanded into Storefront API shaped JSON by buildCatalog(), so the
// rest of the app can't tell it apart from a real store.

import { money, toCents } from '../../money'
import type { RawProduct, ShopImage } from '../types'

export const APPAREL_SIZES = ['S', 'M', 'L', 'XL']

export interface CollectionSeed {
  handle: string
  title: string
  description: string
}

export const COLLECTIONS: CollectionSeed[] = [
  { handle: 'sneakers', title: 'Sneakers', description: 'One pair of each, checked by hand before it reaches the shelf.' },
  { handle: 'new-arrivals', title: 'New arrivals', description: 'The latest pairs to land in the shop.' },
  { handle: 'clothing', title: 'Clothing', description: 'Hoodies, tees and caps to go with the pairs.' },
  { handle: 'cards', title: 'Cards', description: 'Graded cards and sealed collectibles.' },
]

type Condition = 'New' | 'Used'

interface ProductSeed {
  handle: string
  title: string
  vendor: string
  type: 'Sneakers' | 'Clothing' | 'Cards'
  price: string
  compareAt?: string
  condition: Condition
  description: string
  collections: string[]
  tags?: string[]
  /** For sneakers: the colorway id in lib/colorways.ts (or 'aj1-chicago'). For others: the art spec. */
  art: string
  /** Sneakers: the one size this pair comes in (US men's). */
  size?: string
  /** The one-off item has already sold. */
  sold?: boolean
}

const SEEDS: ProductSeed[] = [
  { handle: 'air-jordan-1-retro-high-og-chicago', title: 'Air Jordan 1 Retro High OG "Chicago"', vendor: 'Jordan', type: 'Sneakers', price: '2150.00', condition: 'New', art: 'aj1-chicago', size: '10', collections: ['sneakers', 'new-arrivals'], tags: ['featured'],
    description: 'White, varsity red and black, the colorway that started it. Deadstock with the original box, lace bag and receipt. Sample listing.' },
  { handle: 'velo-runner-1-bred-signal', title: 'Velo Runner 1 "Bred Signal"', vendor: 'Velo', type: 'Sneakers', price: '240.00', condition: 'New', art: 'bred-signal', size: '10.5', collections: ['sneakers', 'new-arrivals'], tags: ['featured'],
    description: 'Black knit upper with signal-red pull tabs and a sculpted white midsole. Deadstock, with the original box and spare laces.' },
  { handle: 'northpaw-court-hi-emerald-vault', title: 'Northpaw Court Hi "Emerald Vault"', vendor: 'Northpaw', type: 'Sneakers', price: '385.00', condition: 'New', art: 'emerald-vault', size: '9', collections: ['sneakers', 'new-arrivals'], tags: ['featured'],
    description: 'A limited court silhouette in black and emerald. Deadstock, verified on arrival, never tried on.' },
  { handle: 'kinetic-boost-350-glacier', title: 'Kinetic Boost 350 "Glacier"', vendor: 'Kinetic', type: 'Sneakers', price: '275.00', condition: 'New', art: 'glacier', size: '11', collections: ['sneakers', 'new-arrivals'], tags: ['featured'],
    description: 'Bright white knit with icy blue overlays and a full-length cushioned sole. Deadstock.' },
  { handle: 'velo-runner-1-midnight-tide', title: 'Velo Runner 1 "Midnight Tide"', vendor: 'Velo', type: 'Sneakers', price: '220.00', compareAt: '250.00', condition: 'New', art: 'midnight-tide', size: '9.5', collections: ['sneakers'], tags: ['featured'],
    description: 'Black upper with ocean-blue panels. Deadstock, priced down to move.' },
  { handle: 'northpaw-court-hi-desert-sun', title: 'Northpaw Court Hi "Desert Sun"', vendor: 'Northpaw', type: 'Sneakers', price: '310.00', condition: 'New', art: 'desert-sun', size: '8', collections: ['sneakers', 'new-arrivals'],
    description: 'Off-white leather with a warm orange heel and tongue. A West Valley favorite. Deadstock.' },
  { handle: 'kinetic-boost-350-violet-haze', title: 'Kinetic Boost 350 "Violet Haze"', vendor: 'Kinetic', type: 'Sneakers', price: '260.00', condition: 'New', art: 'violet-haze', size: '10', collections: ['sneakers'], sold: true,
    description: 'Black primeknit with violet accents that shift under the lights. Deadstock.' },
  { handle: 'velo-runner-1-cream-signal', title: 'Velo Runner 1 "Cream Signal"', vendor: 'Velo', type: 'Sneakers', price: '255.00', condition: 'New', art: 'cream-signal', size: '12', collections: ['sneakers'],
    description: 'The reverse of the Bred Signal: a cream upper with the same red hits. Deadstock.' },
  { handle: 'northpaw-court-hi-phantom', title: 'Northpaw Court Hi "Phantom"', vendor: 'Northpaw', type: 'Sneakers', price: '420.00', condition: 'New', art: 'phantom', size: '11.5', collections: ['sneakers'],
    description: 'Tonal black and graphite, one of the hardest pairs we have found this year. Deadstock.' },
  { handle: 'kinetic-boost-350-solar-lime', title: 'Kinetic Boost 350 "Solar Lime"', vendor: 'Kinetic', type: 'Sneakers', price: '245.00', condition: 'New', art: 'solar-lime', size: '13', collections: ['sneakers', 'new-arrivals'],
    description: 'White base with loud lime overlays. Deadstock.' },
  { handle: 'daybreak-trail-copper-canyon', title: 'Daybreak Trail "Copper Canyon"', vendor: 'Daybreak', type: 'Sneakers', price: '165.00', compareAt: '190.00', condition: 'Used', art: 'copper-canyon', size: '9', collections: ['sneakers'],
    description: 'Worn twice, cleaned and checked. Light creasing on the toe box; soles look like new. Comes with the original box.' },
  { handle: 'daybreak-trail-rose-quartz', title: 'Daybreak Trail "Rose Quartz"', vendor: 'Daybreak', type: 'Sneakers', price: '180.00', condition: 'New', art: 'rose-quartz', size: '7.5', collections: ['sneakers'], sold: true,
    description: 'Soft rose suede over a white sole. Deadstock.' },
  { handle: 'daybreak-trail-ice-pink', title: 'Daybreak Trail "Ice Pink"', vendor: 'Daybreak', type: 'Sneakers', price: '150.00', condition: 'Used', art: 'ice-pink', size: '8.5', collections: ['sneakers'],
    description: 'Worn a handful of times. Small mark on the left heel, shown in photos in store. No box.' },

  { handle: 'northpaw-heavyweight-hoodie-black', title: 'Heavyweight Hoodie, Black', vendor: 'Northpaw', type: 'Clothing', price: '95.00', condition: 'New', art: 'hoodie:0b0b0b:ed2024', collections: ['clothing', 'new-arrivals'],
    description: '450 gsm brushed fleece with a boxy fit and a red tonal tab. New with tags.' },
  { handle: 'velo-box-tee-bone', title: 'Box Tee, Bone', vendor: 'Velo', type: 'Clothing', price: '48.00', condition: 'New', art: 'tee:efe9df:0b0b0b', collections: ['clothing'],
    description: 'Midweight cotton tee with a dropped shoulder. New with tags.' },
  { handle: 'kinetic-six-panel-cap-red', title: 'Six-Panel Cap, Red', vendor: 'Kinetic', type: 'Clothing', price: '42.00', condition: 'New', art: 'cap:c41418:f5f2ed', collections: ['clothing'],
    description: 'Unstructured cotton twill cap with an adjustable strap. One size.' },

  { handle: 'ember-drake-holo-grade-10', title: 'Ember Drake Holo, Grade 10', vendor: 'Mythic TCG', type: 'Cards', price: '640.00', condition: 'New', art: 'card:ember', collections: ['cards', 'new-arrivals'],
    description: 'First-print holo in a sealed grading case, graded 10. Sample listing.' },
  { handle: 'tide-serpent-full-art-grade-9', title: 'Tide Serpent Full Art, Grade 9', vendor: 'Mythic TCG', type: 'Cards', price: '210.00', condition: 'New', art: 'card:tide', collections: ['cards'],
    description: 'Full-art card in a sealed grading case, graded 9. Sample listing.' },
  { handle: 'mythic-booster-box-sealed', title: 'Booster Box, Factory Sealed', vendor: 'Mythic TCG', type: 'Cards', price: '165.00', condition: 'New', art: 'box:violet', collections: ['cards'],
    description: '36 packs in the original shrink wrap. Sample listing.' },
]

function imagesFor(seed: ProductSeed): ShopImage[] {
  if (seed.type === 'Sneakers') {
    return ['hero', 'side', 'back', 'top'].map(view => ({
      url: `mock://shoe/${seed.art}/${view}`,
      altText: `${seed.title}, ${view === 'hero' ? 'three-quarter' : view} view`,
      width: 1200,
      height: 1200,
    }))
  }
  return [{ url: `mock://art/${seed.art}`, altText: seed.title, width: 1200, height: 1200 }]
}

function variantsFor(seed: ProductSeed, productIndex: number) {
  const priceFields = {
    price: money(toCents(seed.price)),
    compareAtPrice: seed.compareAt ? money(toCents(seed.compareAt)) : null,
  }
  const variantId = (i: number) => `gid://shopify/ProductVariant/${(productIndex + 1) * 1000 + i}`

  // A one-off pair: one variant, its single size, and only one to sell.
  if (seed.type === 'Sneakers') {
    const size = seed.size ?? '10'
    return [{
      id: variantId(0),
      title: size,
      availableForSale: !seed.sold,
      quantityAvailable: seed.sold ? 0 : 1,
      ...priceFields,
      selectedOptions: [{ name: 'Size', value: size }],
    }]
  }

  // House clothing comes in a run of sizes; caps and cards don't.
  const sizes = seed.type === 'Clothing' && !seed.art.startsWith('cap') ? APPAREL_SIZES : null
  const stock = seed.type === 'Cards' ? 1 : 12
  if (!sizes) {
    return [{
      id: variantId(0),
      title: 'Default Title',
      availableForSale: !seed.sold,
      quantityAvailable: seed.sold ? 0 : stock,
      ...priceFields,
      selectedOptions: [{ name: 'Title', value: 'Default Title' }],
    }]
  }
  return sizes.map((size, i) => ({
    id: variantId(i),
    title: size,
    availableForSale: true,
    quantityAvailable: stock,
    ...priceFields,
    selectedOptions: [{ name: 'Size', value: size }],
  }))
}

export function buildCatalog(): RawProduct[] {
  return SEEDS.map((seed, index) => {
    const variants = variantsFor(seed, index)
    const cents = variants.map(v => toCents(v.price.amount))
    const images = imagesFor(seed)
    const sizeValues = variants[0]!.selectedOptions[0]!.name === 'Title'
      ? null
      : variants.map(v => v.title)
    return {
      id: `gid://shopify/Product/${index + 1}`,
      handle: seed.handle,
      title: seed.title,
      vendor: seed.vendor,
      productType: seed.type,
      description: seed.description,
      tags: [`condition:${seed.condition.toLowerCase()}`, ...(seed.tags ?? [])],
      availableForSale: variants.some(v => v.availableForSale),
      priceRange: {
        minVariantPrice: money(Math.min(...cents)),
        maxVariantPrice: money(Math.max(...cents)),
      },
      featuredImage: images[0] ?? null,
      images: { edges: images.map(node => ({ node })) },
      options: sizeValues
        ? [{ name: 'Size', optionValues: sizeValues.map(name => ({ name })) }]
        : [{ name: 'Title', optionValues: [{ name: 'Default Title' }] }],
      variants: { edges: variants.map(node => ({ node })) },
      collections: { edges: seed.collections.map(handle => ({ node: { handle } })) },
    }
  })
}
