<script setup lang="ts">
import { ArrowRight, BadgeCheck, MapPin, Store, Truck } from 'lucide-vue-next'
import { Button } from '~/components/ui/button'

const commerce = useCommerce()
const { data } = await useAsyncData('home', async () => {
  const fresh = await commerce.getProducts('new-arrivals')
  return { fresh: fresh.slice(0, 8) }
})

const categories = [
  { title: 'Sneakers', to: '/collections/sneakers', note: 'One-off pairs, every one checked', image: { url: 'mock://shoe/emerald-vault/hero', altText: 'Sneakers' } },
  { title: 'Clothing', to: '/collections/clothing', note: 'House streetwear and staples', image: { url: 'mock://art/hoodie:0b0b0b:ed2024', altText: 'Clothing' } },
  { title: 'Cards', to: '/collections/cards', note: 'Graded singles and sealed boxes', image: { url: 'mock://art/card:ember', altText: 'Trading cards' } },
]

const trust = [
  { icon: BadgeCheck, title: 'All items authenticated', text: 'Inspected by hand before they ship.' },
  { icon: Store, title: 'Free local pickup', text: 'Grab your order at the Scottsdale shop.' },
  { icon: Truck, title: 'Ships across the US', text: 'Tracked and insured on every order.' },
]
</script>

<template>
  <div>
    <JordanHero />

    <section class="border-b">
      <div class="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:grid-cols-3 sm:px-6">
        <div v-for="t in trust" :key="t.title" class="flex items-start gap-3">
          <component :is="t.icon" class="mt-0.5 size-5 shrink-0 text-primary" />
          <div>
            <p class="text-sm font-bold">{{ t.title }}</p>
            <p class="text-sm text-muted-foreground">{{ t.text }}</p>
          </div>
        </div>
      </div>
    </section>

    <section v-if="data?.fresh.length" class="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
      <div class="mb-6 flex items-end justify-between gap-4">
        <h2 class="text-2xl font-black uppercase tracking-tight sm:text-3xl">Just dropped</h2>
        <NuxtLink to="/collections/new-arrivals" class="flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
          View all <ArrowRight class="size-4" />
        </NuxtLink>
      </div>
      <div class="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        <ProductCard
          v-for="p in data.fresh"
          :key="p.id"
          :product="p"
          class="w-[70vw] shrink-0 snap-start sm:w-auto"
        />
      </div>
    </section>

    <section class="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
      <h2 class="mb-6 text-2xl font-black uppercase tracking-tight sm:text-3xl">Shop by category</h2>
      <div class="grid gap-4 sm:grid-cols-3">
        <NuxtLink
          v-for="c in categories"
          :key="c.to"
          :to="c.to"
          class="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-lg border bg-card p-5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 sm:aspect-[3/4]"
        >
          <ProductImage :image="c.image" class="absolute inset-0 transition-transform duration-500 group-hover:scale-105" />
          <div class="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
          <div class="relative">
            <p class="text-xl font-black uppercase">{{ c.title }}</p>
            <p class="text-sm text-muted-foreground">{{ c.note }}</p>
          </div>
        </NuxtLink>
      </div>
    </section>

    <section class="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
      <div class="relative overflow-hidden rounded-lg bg-primary px-6 py-10 text-primary-foreground sm:px-10 sm:py-14">
        <p aria-hidden="true" class="pointer-events-none absolute -right-6 -top-8 select-none text-[9rem] font-black uppercase leading-none text-black/10 sm:text-[14rem]">Sell</p>
        <div class="relative max-w-lg space-y-4">
          <h2 class="text-3xl font-black uppercase leading-none tracking-tight sm:text-4xl">Got pairs sitting in the closet?</h2>
          <p class="text-primary-foreground/85">Sell them outright or consign with us. Bring them by the shop for an offer.</p>
          <Button as-child variant="secondary" size="lg">
            <NuxtLink to="/sell">Sell &amp; consign <ArrowRight class="size-4" /></NuxtLink>
          </Button>
        </div>
      </div>
    </section>

    <section class="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
      <div class="grid gap-6 rounded-lg border bg-card p-6 sm:grid-cols-[auto_1fr] sm:items-center sm:p-8">
        <MapPin class="size-8 text-primary" />
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <p class="text-lg font-black uppercase">Visit the shop</p>
            <p class="text-sm text-muted-foreground">15435 N. Scottsdale Rd., Ste 110, Scottsdale, AZ</p>
          </div>
          <div class="sm:text-right">
            <p class="text-sm font-semibold">Mon to Sat</p>
            <p class="text-sm text-muted-foreground">11 AM to 7 PM</p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
