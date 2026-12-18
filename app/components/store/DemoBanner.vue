<script setup lang="ts">
const commerce = useCommerce()
</script>

<template>
  <div v-if="commerce.isMock" class="bg-primary text-primary-foreground">
    <p class="mx-auto max-w-7xl px-4 py-2 text-center text-xs font-semibold sm:px-6">
      Storefront concept for Secured Sneakers. Sample products and prices, no real orders.
    </p>
  </div>
</template>
