import { nodes, normalizeCart, normalizeProduct } from './normalize'
import * as Q from './queries'
import type { CommerceApi, Connection, RawCart, RawProduct, UserError } from './types'

export interface ShopifyConfig {
  storeDomain: string
  storefrontToken: string
  apiVersion: string
}

/** A data source backed by a real Shopify store's Storefront API. */
export function createShopifyApi(config: ShopifyConfig): CommerceApi {
  const domain = config.storeDomain.replace(/^https?:\/\//, '').replace(/\/$/, '')
  const endpoint = `https://${domain}/api/${config.apiVersion}/graphql.json`

  async function request<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': config.storefrontToken,
      },
      body: JSON.stringify({ query, variables }),
    })
    if (!response.ok) throw new Error(`Storefront API returned ${response.status}`)
    const body = await response.json() as { data?: T, errors?: { message: string }[] }
    if (body.errors?.length) throw new Error(body.errors.map(e => e.message).join('; '))
    return body.data as T
  }

  async function cartMutation(query: string, key: string, variables: Record<string, unknown>) {
    const data = await request<Record<string, { cart: RawCart | null, userErrors: UserError[] }>>(query, variables)
    const result = data[key]
    if (!result) throw new Error(`Missing ${key} in response`)
    if (result.userErrors.length) throw new Error(result.userErrors.map(e => e.message).join('; '))
    if (!result.cart) throw new Error('Cart missing from response')
    return normalizeCart(result.cart)
  }

  return {
    isMock: false,

    async getCollections() {
      const data = await request<{ collections: Connection<{ id: string, handle: string, title: string, description: string }> }>(Q.COLLECTIONS_QUERY)
      return nodes(data.collections)
    },

    async getCollection(handle) {
      // "all" is Shopify's built-in catalog page, not a real collection.
      if (handle === 'all') return { id: 'all', handle: 'all', title: 'Shop all', description: '' }
      const data = await request<{ collection: { id: string, handle: string, title: string, description: string } | null }>(Q.COLLECTION_QUERY, { handle })
      return data.collection
    },

    async getProducts(collectionHandle = 'all') {
      if (collectionHandle === 'all') {
        const data = await request<{ products: Connection<RawProduct> }>(Q.PRODUCTS_QUERY, { first: 100 })
        return nodes(data.products).map(normalizeProduct)
      }
      const data = await request<{ collection: { products: Connection<RawProduct> } | null }>(
        Q.COLLECTION_PRODUCTS_QUERY, { handle: collectionHandle, first: 100 })
      return nodes(data.collection?.products).map(normalizeProduct)
    },

    async getProduct(handle) {
      const data = await request<{ product: RawProduct | null }>(Q.PRODUCT_QUERY, { handle })
      return data.product ? normalizeProduct(data.product) : null
    },

    async getCart(cartId) {
      const data = await request<{ cart: RawCart | null }>(Q.CART_QUERY, { cartId })
      return data.cart ? normalizeCart(data.cart) : null
    },

    createCart: lines => cartMutation(Q.CART_CREATE, 'cartCreate', { lines }),
    addLines: (cartId, lines) => cartMutation(Q.CART_LINES_ADD, 'cartLinesAdd', { cartId, lines }),
    updateLines: (cartId, lines) => cartMutation(Q.CART_LINES_UPDATE, 'cartLinesUpdate', { cartId, lines }),
    removeLines: (cartId, lineIds) => cartMutation(Q.CART_LINES_REMOVE, 'cartLinesRemove', { cartId, lineIds }),
  }
}
