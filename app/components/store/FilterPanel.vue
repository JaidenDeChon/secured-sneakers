<script setup lang="ts">
import { Button } from '~/components/ui/button'
import { Checkbox } from '~/components/ui/checkbox'
import { Separator } from '~/components/ui/separator'
import { Slider } from '~/components/ui/slider'
import { type CatalogFilters, conditionOf, emptyFilters, priceBounds, sizesIn } from '~/lib/catalog-filters'
import type { Product } from '~/lib/shopify'

const props = defineProps<{ products: Product[] }>()
const filters = defineModel<CatalogFilters>({ required: true })

const vendors = computed(() => [...new Set(props.products.map(p => p.vendor))].sort())
const sizes = computed(() => sizesIn(props.products))
const conditions = computed(() => [...new Set(props.products.map(conditionOf))].sort())
const bounds = computed(() => priceBounds(props.products))

const price = computed({
  get: () => [filters.value.minPrice ?? bounds.value[0], filters.value.maxPrice ?? bounds.value[1]],
  set: ([min, max]) => {
    filters.value.minPrice = min === bounds.value[0] ? null : (min ?? null)
    filters.value.maxPrice = max === bounds.value[1] ? null : (max ?? null)
  },
})

function toggle(list: 'vendors' | 'sizes' | 'conditions', value: string, on: boolean | 'indeterminate') {
  const current = filters.value[list]
  filters.value[list] = on === true ? [...current, value] : current.filter(v => v !== value)
}

function toggleSize(size: string) {
  toggle('sizes', size, !filters.value.sizes.includes(size))
}

const active = computed(() => {
  const f = filters.value
  return f.vendors.length + f.sizes.length + f.conditions.length
    + (f.minPrice !== null || f.maxPrice !== null ? 1 : 0) + (f.inStockOnly ? 1 : 0)
})

function clear() {
  filters.value = { ...emptyFilters(), query: filters.value.query, sort: filters.value.sort }
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <p class="text-sm font-bold uppercase tracking-wider">Filters</p>
      <Button v-if="active" variant="link" size="sm" class="h-auto p-0 text-muted-foreground" @click="clear">
        Clear all ({{ active }})
      </Button>
    </div>

    <label class="flex items-center gap-3 text-sm font-medium">
      <Checkbox :model-value="filters.inStockOnly" @update:model-value="v => (filters.inStockOnly = v === true)" />
      Hide sold items
    </label>

    <template v-if="sizes.length">
      <Separator />
      <fieldset>
        <legend class="mb-3 text-sm font-semibold">Size</legend>
        <div class="grid grid-cols-4 gap-1.5">
          <button
            v-for="size in sizes"
            :key="size"
            type="button"
            :aria-pressed="filters.sizes.includes(size)"
            class="h-9 rounded-md border text-sm font-semibold tabular-nums transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            :class="filters.sizes.includes(size) ? 'border-foreground bg-foreground text-background' : 'hover:border-foreground/50'"
            @click="toggleSize(size)"
          >
            {{ size }}
          </button>
        </div>
      </fieldset>
    </template>

    <Separator />
    <fieldset v-if="bounds[1] > bounds[0]">
      <legend class="mb-4 flex w-full justify-between text-sm font-semibold">
        <span>Price</span>
        <span class="font-medium text-muted-foreground tabular-nums">${{ price[0] }} to ${{ price[1] }}</span>
      </legend>
      <Slider v-model="price" :min="bounds[0]" :max="bounds[1]" :step="5" :min-steps-between-thumbs="1" aria-label="Price range" />
    </fieldset>

    <template v-if="vendors.length > 1">
      <Separator />
      <fieldset>
        <legend class="mb-3 text-sm font-semibold">Brand</legend>
        <div class="space-y-2.5">
          <label v-for="v in vendors" :key="v" class="flex items-center gap-3 text-sm">
            <Checkbox :model-value="filters.vendors.includes(v)" @update:model-value="on => toggle('vendors', v, on)" />
            {{ v }}
          </label>
        </div>
      </fieldset>
    </template>

    <template v-if="conditions.length > 1">
      <Separator />
      <fieldset>
        <legend class="mb-3 text-sm font-semibold">Condition</legend>
        <div class="space-y-2.5">
          <label v-for="c in conditions" :key="c" class="flex items-center gap-3 text-sm">
            <Checkbox :model-value="filters.conditions.includes(c)" @update:model-value="on => toggle('conditions', c, on)" />
            {{ c }}
          </label>
        </div>
      </fieldset>
    </template>
  </div>
</template>
