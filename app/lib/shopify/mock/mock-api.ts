// An in-browser stand-in for the Storefront API, used when no real store is
// configured. It answers with the same raw JSON shapes as Shopify and runs
// them through the same normalizers. The cart is kept in localStorage.

import { lineTotalCents, money, sumCents } from '../../money'
import { normalizeCart, normalizeProduct } from '../normalize'
import type { CommerceApi, RawCart, RawProduct } from '../types'
import { buildCatalog, COLLECTIONS } from './catalog'

/** Highest quantity allowed on one cart line in the demo. */
export const MAX_LINE_QUANTITY = 10

interface StoredLine { id: string, merchandiseId: string, quantity: number }
interface StoredCart { id: string, lines: StoredLine[] }

export interface CartStorage {
  load(id: string): StoredCart | null
  save(cart: StoredCart): void
}

export function memoryStorage(): CartStorage {
  const carts = new Map<string, StoredCart>()
  return {
    load: id => structuredClone(carts.get(id) ?? null),
    save: cart => void carts.set(cart.id, structuredClone(cart)),
  }
}

export function localStorageCarts(prefix = 'secured-demo-cart:'): CartStorage {
  const fallback = memoryStorage()
  return {
    load(id) {
      try {
        const raw = localStorage.getItem(prefix + id)
        return raw ? JSON.parse(raw) as StoredCart : null
      }
      catch { return fallback.load(id) }
    },
    save(cart) {
      try { localStorage.setItem(prefix + cart.id, JSON.stringify(cart)) }
      catch { fallback.save(cart) }
    },
  }
}

let counter = 0
const newId = (kind: string) =>
  `gid://shopify/${kind}/${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`

/** Keep a line between 0 and what's left of the item (one-off pairs: 1). */
const clampQuantity = (quantity: number, available: number | null) =>
  Math.max(0, Math.min(MAX_LINE_QUANTITY, available ?? MAX_LINE_QUANTITY, Math.floor(quantity)))

export function createMockApi(storage: CartStorage = memoryStorage()): CommerceApi {
  const products: RawProduct[] = buildCatalog()

  const variantIndex = new Map(products.flatMap(product =>
    product.variants.edges.map(({ node }) => [node.id, { product, variant: node }] as const)))

  function toRawCart(stored: StoredCart): RawCart {
    const lines = stored.lines.flatMap((line) => {
      const hit = variantIndex.get(line.merchandiseId)
      if (!hit) return []
      const { product, variant } = hit
      return [{
        id: line.id,
        quantity: line.quantity,
        cost: { totalAmount: money(lineTotalCents(variant.price, line.quantity)) },
        merchandise: {
          id: variant.id,
          title: variant.title,
          quantityAvailable: variant.quantityAvailable,
          selectedOptions: variant.selectedOptions,
          price: variant.price,
          image: product.featuredImage,
          product: { handle: product.handle, title: product.title, vendor: product.vendor },
        },
      }]
    })
    const subtotal = sumCents(lines.map(line => lineTotalCents(line.merchandise.price, line.quantity)))
    return {
      id: stored.id,
      // A real store returns its hosted checkout URL here.
      checkoutUrl: '',
      totalQuantity: lines.reduce((n, line) => n + line.quantity, 0),
      cost: { subtotalAmount: money(subtotal), totalAmount: money(subtotal) },
      lines: { edges: lines.map(node => ({ node })) },
    }
  }

  function requireCart(cartId: string): StoredCart {
    const cart = storage.load(cartId)
    if (!cart) throw new Error('Cart not found')
    return cart
  }

  function addTo(cart: StoredCart, lines: { merchandiseId: string, quantity: number }[]) {
    for (const { merchandiseId, quantity } of lines) {
      const hit = variantIndex.get(merchandiseId)
      if (!hit) throw new Error('That item is no longer available')
      if (!hit.variant.availableForSale) throw new Error('That one has already sold')
      const available = hit.variant.quantityAvailable
      const existing = cart.lines.find(line => line.merchandiseId === merchandiseId)
      if (existing) existing.quantity = clampQuantity(existing.quantity + quantity, available)
      else cart.lines.push({ id: newId('CartLine'), merchandiseId, quantity: clampQuantity(quantity, available) })
    }
    cart.lines = cart.lines.filter(line => line.quantity > 0)
  }

  const finish = (cart: StoredCart) => {
    storage.save(cart)
    return normalizeCart(toRawCart(cart))
  }

  // Small delay so loading states show up the way they would against a network.
  const tick = () => new Promise(resolve => setTimeout(resolve, 120))

  const collections = COLLECTIONS.map((c, i) => ({ id: `gid://shopify/Collection/${i + 1}`, ...c }))

  return {
    isMock: true,

    async getCollections() {
      return collections
    },

    async getCollection(handle) {
      if (handle === 'all') return { id: 'all', handle: 'all', title: 'Shop all', description: 'Sneakers, clothing and cards, all checked in Scottsdale.' }
      return collections.find(c => c.handle === handle) ?? null
    },

    async getProducts(collectionHandle = 'all') {
      const list = collectionHandle === 'all'
        ? products
        : products.filter(p => p.collections.edges.some(e => e.node.handle === collectionHandle))
      return list.map(normalizeProduct)
    },

    async getProduct(handle) {
      const raw = products.find(p => p.handle === handle)
      return raw ? normalizeProduct(raw) : null
    },

    async getCart(cartId) {
      const stored = storage.load(cartId)
      return stored ? normalizeCart(toRawCart(stored)) : null
    },

    async createCart(lines) {
      await tick()
      const cart: StoredCart = { id: newId('Cart'), lines: [] }
      addTo(cart, lines)
      return finish(cart)
    },

    async addLines(cartId, lines) {
      await tick()
      const cart = requireCart(cartId)
      addTo(cart, lines)
      return finish(cart)
    },

    async updateLines(cartId, lines) {
      await tick()
      const cart = requireCart(cartId)
      for (const { id, quantity } of lines) {
        const line = cart.lines.find(l => l.id === id)
        if (line) line.quantity = clampQuantity(quantity, variantIndex.get(line.merchandiseId)?.variant.quantityAvailable ?? null)
      }
      cart.lines = cart.lines.filter(line => line.quantity > 0)
      return finish(cart)
    },

    async removeLines(cartId, lineIds) {
      await tick()
      const cart = requireCart(cartId)
      cart.lines = cart.lines.filter(line => !lineIds.includes(line.id))
      return finish(cart)
    },
  }
}
