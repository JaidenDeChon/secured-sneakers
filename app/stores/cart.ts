import { defineStore } from 'pinia'
import type { Cart } from '~/lib/shopify'

const CART_ID_KEY = 'secured-demo-cart-id'

function readCartId(): string | null {
  try { return localStorage.getItem(CART_ID_KEY) }
  catch { return null }
}

function writeCartId(id: string | null) {
  try {
    if (id) localStorage.setItem(CART_ID_KEY, id)
    else localStorage.removeItem(CART_ID_KEY)
  }
  catch { /* storage unavailable: the cart lasts for this visit only */ }
}

export const useCartStore = defineStore('cart', () => {
  const api = useCommerce()
  const cart = ref<Cart | null>(null)
  const isOpen = ref(false)
  const busy = ref(false)
  const error = ref<string | null>(null)

  const count = computed(() => cart.value?.totalQuantity ?? 0)
  const lines = computed(() => cart.value?.lines ?? [])

  async function load() {
    const id = readCartId()
    if (!id) return
    cart.value = await api.getCart(id).catch(() => null)
    if (!cart.value) writeCartId(null)
  }

  async function run(action: () => Promise<Cart>) {
    busy.value = true
    error.value = null
    try {
      cart.value = await action()
      writeCartId(cart.value.id)
      return true
    }
    catch (e) {
      error.value = e instanceof Error ? e.message : 'Something went wrong with the bag'
      return false
    }
    finally {
      busy.value = false
    }
  }

  async function add(merchandiseId: string, quantity = 1) {
    const lines = [{ merchandiseId, quantity }]
    const current = cart.value
    const ok = await run(() => current ? api.addLines(current.id, lines) : api.createCart(lines))
    if (ok) isOpen.value = true
    return ok
  }

  function setQuantity(lineId: string, quantity: number) {
    const current = cart.value
    if (!current) return Promise.resolve(false)
    return run(() => api.updateLines(current.id, [{ id: lineId, quantity }]))
  }

  function remove(lineId: string) {
    const current = cart.value
    if (!current) return Promise.resolve(false)
    return run(() => api.removeLines(current.id, [lineId]))
  }

  return { cart, lines, count, isOpen, busy, error, load, add, setQuantity, remove }
})
