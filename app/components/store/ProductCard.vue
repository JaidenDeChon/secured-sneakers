<script setup lang="ts">
import { Badge } from '~/components/ui/badge'
import { conditionOf } from '~/lib/catalog-filters'
import { COLORWAYS } from '~/lib/colorways'
import { formatMoney, toCents } from '~/lib/money'
import type { Product } from '~/lib/shopify'

const props = defineProps<{ product: Product, eager?: boolean }>()

const condition = computed(() => conditionOf(props.product))
const onSale = computed(() => props.product.variants.some(v =>
  v.compareAtPrice && toCents(v.compareAtPrice.amount) > toCents(v.price.amount)))
const compareAt = computed(() => props.product.variants.find(v => v.compareAtPrice)?.compareAtPrice ?? null)
// One-off pairs carry a single size, shown on the card so shoppers can skip what won't fit.
const pairSize = computed(() => {
  if (props.product.variants.length !== 1) return null
  return props.product.variants[0]!.selectedOptions.find(o => o.name === 'Size')?.value ?? null
})
const swatch = computed(() => {
  const id = props.product.featuredImage?.url.split('/')[3]
  return id ? COLORWAYS[id]?.swatch : undefined
})
const secondImage = computed(() => props.product.images[1] ?? null)
</script>

<template>
  <NuxtLink
    :to="`/products/${product.handle}`"
    class="group flex flex-col gap-3 rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
  >
    <div class="relative aspect-square overflow-hidden rounded-lg border bg-card">
      <div class="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_45%,rgb(245_242_237/0.09),transparent_70%)]" />
      <ProductImage
        :image="product.featuredImage"
        :eager="eager"
        class="absolute inset-0 transition duration-500 ease-out group-hover:scale-[1.04]"
        :class="secondImage ? 'group-hover:opacity-0' : ''"
      />
      <ProductImage
        v-if="secondImage"
        :image="secondImage"
        class="absolute inset-0 opacity-0 transition duration-500 group-hover:opacity-100"
      />
      <div class="absolute left-3 top-3 flex flex-wrap gap-1.5">
        <Badge v-if="!product.availableForSale" variant="secondary">Sold</Badge>
        <Badge v-else-if="onSale">Price drop</Badge>
        <Badge v-if="condition === 'Used'" variant="outline" class="bg-background/70 backdrop-blur">Used</Badge>
      </div>
    </div>
    <div class="flex items-start justify-between gap-3 px-0.5">
      <div class="min-w-0">
        <p class="text-xs font-semibold text-muted-foreground">
          {{ product.vendor }}<span v-if="pairSize"> · Size {{ pairSize }}</span>
        </p>
        <h3 class="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug group-hover:underline underline-offset-4">
          {{ product.title }}
        </h3>
        <p class="mt-1.5 text-sm font-bold">
          <span v-if="product.priceRange.minVariantPrice.amount !== product.priceRange.maxVariantPrice.amount" class="font-medium text-muted-foreground">From </span>
          {{ formatMoney(product.priceRange.minVariantPrice) }}
          <s v-if="onSale && compareAt" class="ml-1 font-medium text-muted-foreground">{{ formatMoney(compareAt) }}</s>
        </p>
      </div>
      <span
        v-if="swatch"
        class="mt-1 size-4 shrink-0 rounded-full ring-1 ring-border"
        :style="{ background: `linear-gradient(135deg, ${swatch[0]} 50%, ${swatch[1]} 50%)` }"
        aria-hidden="true"
      />
    </div>
  </NuxtLink>
</template>
