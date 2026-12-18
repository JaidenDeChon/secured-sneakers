import type { CommerceApi } from '~/lib/shopify'

/** The storefront data source: the real Storefront API, or the sample catalog. */
export function useCommerce(): CommerceApi {
  return useNuxtApp().$commerce as CommerceApi
}
