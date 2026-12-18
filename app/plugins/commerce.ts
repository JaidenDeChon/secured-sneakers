import { createCommerceApi } from '~/lib/shopify'

export default defineNuxtPlugin(() => {
  const { shopify } = useRuntimeConfig().public
  return { provide: { commerce: createCommerceApi(shopify) } }
})
