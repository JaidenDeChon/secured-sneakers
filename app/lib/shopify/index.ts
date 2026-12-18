import { createMockApi, localStorageCarts } from './mock/mock-api'
import { createShopifyApi, type ShopifyConfig } from './shopify-api'
import type { CommerceApi } from './types'

export * from './types'

/** Uses the real Storefront API when a store domain and token are set, otherwise the sample catalog. */
export function createCommerceApi(config: Partial<ShopifyConfig>): CommerceApi {
  if (config.storeDomain && config.storefrontToken) {
    return createShopifyApi({
      storeDomain: config.storeDomain,
      storefrontToken: config.storefrontToken,
      apiVersion: config.apiVersion || '2026-10',
    })
  }
  return createMockApi(localStorageCarts())
}
