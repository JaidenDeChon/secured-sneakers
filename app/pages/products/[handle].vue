<script setup lang="ts">
import { BadgeCheck, Box, ChevronLeft, RotateCcw, Rotate3d, Store } from 'lucide-vue-next'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '~/components/ui/accordion'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '~/components/ui/toggle-group'
import { conditionOf } from '~/lib/catalog-filters'
import { hasShoeModel } from '~/lib/colorways'
import { formatMoney, toCents } from '~/lib/money'
import { useCartStore } from '~/stores/cart'

const route = useRoute()
const commerce = useCommerce()
const cart = useCartStore()
const handle = computed(() => String(route.params.handle))

const { data } = await useAsyncData(
  () => `product:${handle.value}`,
  async () => {
    const product = await commerce.getProduct(handle.value)
    if (!product) return { product: null, related: [] }
    const home = product.collectionHandles.find(h => h !== 'new-arrivals') ?? product.collectionHandles[0]
    const related = home ? (await commerce.getProducts(home)).filter(p => p.id !== product.id).slice(0, 4) : []
    return { product, related }
  },
  { watch: [handle] },
)

const product = computed(() => data.value?.product ?? null)
const colorway = computed(() => {
  const id = product.value?.featuredImage?.url.split('/')[3]
  return id && hasShoeModel(id) ? id : null
})

// Gallery: slot 0 is the 3D view when the product has one, then the stills.
const view = ref(0)
const show3d = computed(() => colorway.value !== null && view.value === 0)
const images = computed(() => product.value?.images ?? [])
const activeImage = computed(() => images.value[colorway.value ? view.value - 1 : view.value] ?? images.value[0] ?? null)

const sizeOption = computed(() => product.value?.options.find(o => o.name === 'Size'))
// One-off items (every pair of sneakers) have a single variant: nothing to pick.
const oneOff = computed(() => product.value?.variants.length === 1)
const singleSize = computed(() => (oneOff.value ? sizeOption.value?.values[0] : undefined))
const size = ref<string>()
watch(handle, () => { size.value = undefined; view.value = 0 })

const variantFor = (value: string) => product.value?.variants.find(v =>
  v.selectedOptions.some(o => o.name === 'Size' && o.value === value))
const selected = computed(() => {
  const p = product.value
  if (!p) return null
  if (!sizeOption.value || oneOff.value) return p.variants[0] ?? null
  return size.value ? variantFor(size.value) ?? null : null
})
const price = computed(() => selected.value?.price ?? product.value?.priceRange.minVariantPrice)
const compareAt = computed(() => {
  const v = selected.value ?? product.value?.variants.find(x => x.compareAtPrice)
  return v?.compareAtPrice && toCents(v.compareAtPrice.amount) > toCents(v.price.amount) ? v.compareAtPrice : null
})
const condition = computed(() => (product.value ? conditionOf(product.value) : 'New'))

const adding = ref(false)
async function addToBag() {
  if (!selected.value) return
  adding.value = true
  await cart.add(selected.value.id)
  adding.value = false
}

const buttonLabel = computed(() => {
  if (!product.value?.availableForSale) return oneOff.value ? 'Sold' : 'Sold out'
  if (sizeOption.value && !oneOff.value && !size.value) return 'Pick a size'
  if (selected.value && !selected.value.availableForSale) return 'Sold out in this size'
  if (selected.value && cart.lines.some(l => l.merchandise.id === selected.value!.id) && oneOff.value) return 'In your bag'
  return 'Add to bag'
})

useHead(() => ({ title: `${product.value?.title ?? 'Product'} · Secured Sneakers` }))
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-10">
    <template v-if="product">
      <NuxtLink to="/collections/all" class="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ChevronLeft class="size-4" /> Shop all
      </NuxtLink>

      <div class="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-12">
        <div class="space-y-3 lg:sticky lg:top-20 lg:self-start">
          <div class="relative aspect-square overflow-hidden rounded-lg border bg-card">
            <div class="absolute inset-0 bg-[radial-gradient(65%_55%_at_50%_45%,rgb(245_242_237/0.10),transparent_70%)]" />
            <ShoeCanvas v-if="show3d" :colorway="colorway!" mode="viewer" class="absolute inset-0">
              <template #fallback>
                <ProductImage :image="images[0] ?? null" eager class="absolute inset-0" />
              </template>
            </ShoeCanvas>
            <ProductImage v-else :image="activeImage" eager class="absolute inset-0" />
            <Badge v-if="show3d" variant="secondary" class="absolute left-3 top-3 gap-1"><Rotate3d class="size-3.5" /> Drag to spin</Badge>
          </div>

          <div v-if="images.length > 1 || colorway" class="grid grid-cols-5 gap-2">
            <button
              v-if="colorway"
              type="button"
              class="grid aspect-square place-items-center rounded-md border bg-card text-xs font-bold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
              :class="view === 0 ? 'border-foreground' : 'hover:border-foreground/50'"
              :aria-pressed="view === 0"
              @click="view = 0"
            >
              <span class="flex flex-col items-center gap-1"><Rotate3d class="size-5" /> 3D</span>
            </button>
            <button
              v-for="(img, i) in images"
              :key="img.url"
              type="button"
              class="relative aspect-square overflow-hidden rounded-md border bg-card outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
              :class="view === i + (colorway ? 1 : 0) ? 'border-foreground' : 'hover:border-foreground/50'"
              :aria-label="img.altText ?? `Image ${i + 1}`"
              @click="view = i + (colorway ? 1 : 0)"
            >
              <ProductImage :image="img" class="absolute inset-0" />
            </button>
          </div>
        </div>

        <div class="space-y-6">
          <div class="space-y-2">
            <div class="flex flex-wrap items-center gap-2">
              <p class="text-sm font-semibold text-muted-foreground">{{ product.vendor }}</p>
              <Badge :variant="condition === 'Used' ? 'outline' : 'muted'">{{ condition }}</Badge>
            </div>
            <h1 class="text-3xl font-black uppercase leading-tight tracking-tight sm:text-4xl">{{ product.title }}</h1>
            <div class="flex items-baseline gap-3" aria-live="polite">
              <p class="text-2xl font-bold">{{ price ? formatMoney(price) : '' }}</p>
              <p v-if="compareAt" class="text-muted-foreground line-through">{{ formatMoney(compareAt) }}</p>
            </div>
          </div>

          <div v-if="oneOff && product.productType === 'Sneakers'" class="flex items-center gap-4 rounded-lg border p-4">
            <div class="grid size-14 shrink-0 place-items-center rounded-md bg-muted text-xl font-black tabular-nums">
              {{ singleSize }}
            </div>
            <div>
              <p class="text-sm font-semibold">Size {{ singleSize }} <span class="font-normal text-muted-foreground">(US men's)</span></p>
              <p class="text-sm text-muted-foreground">
                {{ product.availableForSale ? 'One pair. When it sells, it’s gone.' : 'This pair has sold.' }}
              </p>
            </div>
          </div>
          <p v-else-if="oneOff && product.productType === 'Cards'" class="text-sm text-muted-foreground">
            {{ product.availableForSale ? 'One of one. When it sells, it’s gone.' : 'This one has sold.' }}
          </p>

          <div v-if="sizeOption && !oneOff" class="space-y-3">
            <div class="flex items-center justify-between">
              <p class="text-sm font-semibold">Size <span class="font-normal text-muted-foreground">(US men's)</span></p>
              <p v-if="size && selected" class="text-sm text-muted-foreground">
                {{ selected.availableForSale ? 'In stock' : 'Sold out' }}
              </p>
            </div>
            <ToggleGroup v-model="size" type="single" aria-label="Size" class="grid grid-cols-4 gap-2 sm:grid-cols-5">
              <ToggleGroupItem
                v-for="s in sizeOption.values"
                :key="s"
                :value="s"
                :disabled="!variantFor(s)?.availableForSale"
                class="min-w-0 tabular-nums"
              >
                {{ s }}
              </ToggleGroupItem>
            </ToggleGroup>
          </div>

          <div class="space-y-2">
            <Button
              size="lg"
              class="w-full"
              :disabled="!selected || !selected.availableForSale || adding || buttonLabel === 'In your bag'"
              @click="addToBag"
            >
              {{ adding ? 'Adding…' : buttonLabel }}
            </Button>
            <p v-if="cart.error" class="text-sm text-destructive" role="alert">{{ cart.error }}</p>
          </div>

          <ul class="grid gap-3 rounded-lg border bg-card p-4 text-sm">
            <li class="flex items-center gap-3"><BadgeCheck class="size-4 text-primary" /> Authenticated in our Scottsdale shop</li>
            <li class="flex items-center gap-3"><Store class="size-4 text-primary" /> Free pickup, Mon to Sat, 11 AM to 7 PM</li>
            <li class="flex items-center gap-3"><Box class="size-4 text-primary" /> Ships tracked and insured</li>
          </ul>

          <Accordion type="single" collapsible default-value="details">
            <AccordionItem value="details">
              <AccordionTrigger>Details</AccordionTrigger>
              <AccordionContent><p class="text-muted-foreground">{{ product.description }}</p></AccordionContent>
            </AccordionItem>
            <AccordionItem value="auth">
              <AccordionTrigger>How we authenticate</AccordionTrigger>
              <AccordionContent>
                <p class="text-muted-foreground">
                  Each item is checked by hand for stitching, materials, labels and box details before it's listed. If it isn't right, it doesn't go on the shelf.
                </p>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="returns">
              <AccordionTrigger><span class="flex items-center gap-2"><RotateCcw class="size-4" /> Shipping and returns</span></AccordionTrigger>
              <AccordionContent>
                <p class="text-muted-foreground">Sample policy text for the demo. The shop's real shipping and return terms would go here.</p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>

      <section v-if="data?.related.length" class="pt-20">
        <h2 class="mb-6 text-2xl font-black uppercase tracking-tight">You might also like</h2>
        <div class="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">
          <ProductCard v-for="p in data.related" :key="p.id" :product="p" />
        </div>
      </section>
    </template>

    <div v-else class="grid place-items-center gap-4 py-24 text-center">
      <p class="text-xl font-bold">We couldn't find that item</p>
      <Button as-child><NuxtLink to="/collections/all">Shop all</NuxtLink></Button>
    </div>
  </div>
</template>
