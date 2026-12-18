<script setup lang="ts">
import { Lock, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-vue-next'
import { Button } from '~/components/ui/button'
import { Separator } from '~/components/ui/separator'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '~/components/ui/sheet'
import { MAX_LINE_QUANTITY } from '~/lib/shopify/mock/mock-api'
import { formatMoney } from '~/lib/money'
import type { CartLine } from '~/lib/shopify'
import { useCartStore } from '~/stores/cart'

const cart = useCartStore()
const commerce = useCommerce()

// One-off pairs can only be bought once; other items stop at what's left.
const maxFor = (line: CartLine) =>
  Math.min(MAX_LINE_QUANTITY, line.merchandise.quantityAvailable ?? MAX_LINE_QUANTITY)

const sizeOf = (options: { name: string, value: string }[]) =>
  options.find(o => o.name === 'Size')?.value
</script>

<template>
  <Sheet v-model:open="cart.isOpen">
    <SheetContent class="gap-0">
      <SheetHeader class="pb-4">
        <SheetTitle>Your bag <span v-if="cart.count" class="text-muted-foreground">({{ cart.count }})</span></SheetTitle>
        <SheetDescription class="sr-only">Items in your bag</SheetDescription>
      </SheetHeader>
      <Separator />

      <div v-if="!cart.lines.length" class="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <div class="grid size-16 place-items-center rounded-full bg-muted">
          <ShoppingBag class="size-7 text-muted-foreground" />
        </div>
        <p class="font-semibold">Your bag is empty</p>
        <Button as-child @click="cart.isOpen = false">
          <NuxtLink to="/collections/sneakers">Shop sneakers</NuxtLink>
        </Button>
      </div>

      <ul v-else class="flex-1 divide-y overflow-y-auto px-5" :aria-busy="cart.busy">
        <li v-for="line in cart.lines" :key="line.id" class="flex gap-4 py-4">
          <NuxtLink
            :to="`/products/${line.merchandise.product.handle}`"
            class="size-24 shrink-0 overflow-hidden rounded-md border bg-card"
            @click="cart.isOpen = false"
          >
            <ProductImage :image="line.merchandise.image" eager class="size-full" />
          </NuxtLink>
          <div class="flex min-w-0 flex-1 flex-col">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="text-xs font-semibold text-muted-foreground">{{ line.merchandise.product.vendor }}</p>
                <p class="line-clamp-2 text-sm font-semibold leading-snug">{{ line.merchandise.product.title }}</p>
                <p v-if="sizeOf(line.merchandise.selectedOptions)" class="mt-0.5 text-xs text-muted-foreground">
                  Size {{ sizeOf(line.merchandise.selectedOptions) }}
                </p>
              </div>
              <p class="text-sm font-bold">{{ formatMoney(line.cost.totalAmount) }}</p>
            </div>
            <div class="mt-auto flex items-center justify-between pt-2">
              <p v-if="maxFor(line) === 1" class="text-xs font-semibold text-muted-foreground">One of one</p>
              <div v-else class="flex items-center rounded-md border">
                <Button
                  variant="ghost" size="icon" class="size-8" :disabled="cart.busy"
                  :aria-label="`One fewer ${line.merchandise.product.title}`"
                  @click="cart.setQuantity(line.id, line.quantity - 1)"
                >
                  <Minus class="size-3.5" />
                </Button>
                <span class="w-7 text-center text-sm font-semibold tabular-nums" aria-live="polite">{{ line.quantity }}</span>
                <Button
                  variant="ghost" size="icon" class="size-8" :disabled="cart.busy || line.quantity >= maxFor(line)"
                  :aria-label="`One more ${line.merchandise.product.title}`"
                  @click="cart.setQuantity(line.id, line.quantity + 1)"
                >
                  <Plus class="size-3.5" />
                </Button>
              </div>
              <Button
                variant="ghost" size="sm" class="text-muted-foreground" :disabled="cart.busy"
                @click="cart.remove(line.id)"
              >
                <Trash2 class="size-3.5" /> Remove
              </Button>
            </div>
          </div>
        </li>
      </ul>

      <SheetFooter v-if="cart.cart && cart.lines.length" class="border-t bg-card/60">
        <p v-if="cart.error" class="text-sm text-destructive" role="alert">{{ cart.error }}</p>
        <div class="flex items-center justify-between">
          <span class="text-sm font-semibold">Subtotal</span>
          <span class="text-lg font-bold tabular-nums">{{ formatMoney(cart.cart.cost.subtotalAmount, { trimZeroCents: false }) }}</span>
        </div>
        <p class="text-xs text-muted-foreground">Taxes and shipping are worked out at checkout. Free pickup at the Scottsdale shop.</p>
        <Button v-if="!commerce.isMock && cart.cart.checkoutUrl" as-child size="lg">
          <a :href="cart.cart.checkoutUrl"><Lock class="size-4" /> Checkout</a>
        </Button>
        <template v-else>
          <Button size="lg" disabled><Lock class="size-4" /> Checkout</Button>
          <p class="text-center text-xs text-muted-foreground">
            Demo store: checkout opens Shopify's secure checkout once this is connected to the shop's store.
          </p>
        </template>
      </SheetFooter>
    </SheetContent>
  </Sheet>
</template>
