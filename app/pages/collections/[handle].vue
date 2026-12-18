<script setup lang="ts">
import { SlidersHorizontal } from 'lucide-vue-next'
import { Button } from '~/components/ui/button'
import { NativeSelect } from '~/components/ui/native-select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '~/components/ui/sheet'
import { applyFilters, type CatalogFilters, emptyFilters } from '~/lib/catalog-filters'
import type { ProductSort } from '~/lib/shopify'

const route = useRoute()
const commerce = useCommerce()
const handle = computed(() => String(route.params.handle))

const { data } = await useAsyncData(
  () => `collection:${handle.value}`,
  async () => {
    const [collection, products] = await Promise.all([
      commerce.getCollection(handle.value),
      commerce.getProducts(handle.value === 'all' ? undefined : handle.value),
    ])
    return { collection, products }
  },
  { watch: [handle] },
)

const filters = ref<CatalogFilters>({ ...emptyFilters(), query: String(route.query.q ?? '') })
watch(() => route.query.q, q => { filters.value.query = String(q ?? '') })
watch(handle, () => { filters.value = { ...emptyFilters(), query: String(route.query.q ?? '') } })

const products = computed(() => data.value?.products ?? [])
const shown = computed(() => applyFilters(products.value, filters.value))
const filtersOpen = ref(false)

const sorts: { value: ProductSort, label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price, low to high' },
  { value: 'price-desc', label: 'Price, high to low' },
]
const sort = computed({
  get: () => filters.value.sort,
  set: v => { filters.value.sort = v as ProductSort },
})

useHead(() => ({ title: `${data.value?.collection?.title ?? 'Shop'} · Secured Sneakers` }))
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-10 sm:px-6">
    <template v-if="data?.collection">
      <header class="mb-8 space-y-2">
        <h1 class="text-3xl font-black uppercase tracking-tight sm:text-4xl">{{ data.collection.title }}</h1>
        <p v-if="data.collection.description" class="max-w-2xl text-muted-foreground">{{ data.collection.description }}</p>
      </header>

      <div class="grid gap-10 lg:grid-cols-[240px_1fr]">
        <aside class="hidden lg:block">
          <div class="sticky top-24">
            <FilterPanel v-model="filters" :products="products" />
          </div>
        </aside>

        <div>
          <div class="mb-6 flex flex-wrap items-center gap-3">
            <Button variant="outline" class="lg:hidden" @click="filtersOpen = true">
              <SlidersHorizontal class="size-4" /> Filters
            </Button>
            <p class="text-sm text-muted-foreground" aria-live="polite">
              {{ shown.length }} {{ shown.length === 1 ? 'item' : 'items' }}
              <template v-if="filters.query"> for “{{ filters.query }}”</template>
            </p>
            <label class="ml-auto flex items-center gap-2 text-sm">
              <span class="hidden text-muted-foreground sm:inline">Sort</span>
              <NativeSelect v-model="sort" class="w-48">
                <option v-for="s in sorts" :key="s.value" :value="s.value">{{ s.label }}</option>
              </NativeSelect>
            </label>
          </div>

          <div v-if="shown.length" class="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3">
            <ProductCard v-for="(p, i) in shown" :key="p.id" :product="p" :eager="i < 6" />
          </div>
          <div v-else class="grid place-items-center gap-3 rounded-lg border border-dashed py-20 text-center">
            <p class="font-semibold">Nothing matches those filters</p>
            <Button variant="outline" @click="filters = { ...emptyFilters(), sort: filters.sort }">Clear filters</Button>
          </div>
        </div>
      </div>

      <Sheet v-model:open="filtersOpen">
        <SheetContent side="left" class="overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Filter</SheetTitle>
            <SheetDescription>{{ shown.length }} items match</SheetDescription>
          </SheetHeader>
          <div class="px-5 pb-8">
            <FilterPanel v-model="filters" :products="products" />
          </div>
        </SheetContent>
      </Sheet>
    </template>

    <div v-else class="grid place-items-center gap-4 py-24 text-center">
      <p class="text-xl font-bold">We couldn't find that collection</p>
      <Button as-child><NuxtLink to="/collections/all">Shop all</NuxtLink></Button>
    </div>
  </div>
</template>
