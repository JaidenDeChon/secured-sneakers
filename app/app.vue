<script setup lang="ts">
import { useCartStore } from '~/stores/cart'

const cart = useCartStore()
onMounted(() => { cart.load() })
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <DemoBanner />
    <SiteHeader />
    <main class="flex-1">
      <NuxtPage />
    </main>
    <SiteFooter />
    <CartDrawer />
  </div>
</template>
