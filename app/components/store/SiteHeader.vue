<script setup lang="ts">
import { Menu, Search, ShoppingBag, X } from 'lucide-vue-next'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '~/components/ui/sheet'
import { useCartStore } from '~/stores/cart'

export interface NavLink { label: string, to: string }

const NAV: NavLink[] = [
  { label: 'Home', to: '/' },
  { label: 'Shop all', to: '/collections/all' },
  { label: 'Sneakers', to: '/collections/sneakers' },
  { label: 'Clothing', to: '/collections/clothing' },
  { label: 'Cards', to: '/collections/cards' },
  { label: 'Sell & consign', to: '/sell' },
]

const cart = useCartStore()
const route = useRoute()
const menuOpen = ref(false)
const searchOpen = ref(false)
const query = ref('')
const searchInput = ref<InstanceType<typeof Input> | null>(null)

const scrolled = ref(false)
onMounted(() => {
  const onScroll = () => { scrolled.value = window.scrollY > 8 }
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
})

watch(() => route.fullPath, () => {
  menuOpen.value = false
  searchOpen.value = false
})

async function openSearch() {
  searchOpen.value = true
  await nextTick()
  ;(searchInput.value?.$el as HTMLInputElement | undefined)?.focus()
}

function submitSearch() {
  const q = query.value.trim()
  navigateTo({ path: '/collections/all', query: q ? { q } : {} })
}

const isActive = (to: string) => (to === '/' ? route.path === '/' : route.path.startsWith(to))
</script>

<template>
  <header
    class="sticky top-0 z-40 border-b transition-colors duration-300"
    :class="scrolled ? 'border-border bg-background/85 backdrop-blur-md' : 'border-transparent bg-background'"
  >
    <div class="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
      <Button variant="ghost" size="icon" class="-ml-2 lg:hidden" aria-label="Open menu" @click="menuOpen = true">
        <Menu class="size-5" />
      </Button>

      <NuxtLink to="/" class="shrink-0" aria-label="Secured Sneakers home">
        <BrandLogo class="h-8 w-auto sm:h-9" />
      </NuxtLink>

      <nav class="ml-6 hidden items-center gap-1 lg:flex" aria-label="Main">
        <NuxtLink
          v-for="link in NAV"
          :key="link.to"
          :to="link.to"
          class="rounded-md px-3 py-2 text-[13px] font-semibold uppercase tracking-wide transition-colors hover:text-foreground"
          :class="isActive(link.to) ? 'text-foreground' : 'text-muted-foreground'"
        >
          {{ link.label }}
        </NuxtLink>
      </nav>

      <div class="ml-auto flex items-center gap-1">
        <form v-if="searchOpen" class="hidden items-center gap-1 sm:flex" role="search" @submit.prevent="submitSearch">
          <Input ref="searchInput" v-model="query" placeholder="Search pairs, brands…" class="h-9 w-56" aria-label="Search" />
          <Button variant="ghost" size="icon" type="button" aria-label="Close search" @click="searchOpen = false">
            <X class="size-5" />
          </Button>
        </form>
        <Button v-else variant="ghost" size="icon" class="hidden sm:inline-flex" aria-label="Search" @click="openSearch">
          <Search class="size-5" />
        </Button>
        <Button variant="ghost" size="icon" class="relative" aria-label="Open bag" @click="cart.isOpen = true">
          <ShoppingBag class="size-5" />
          <span
            v-if="cart.count"
            class="absolute right-0.5 top-0.5 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-[11px] font-bold leading-5 text-primary-foreground"
          >{{ cart.count }}</span>
        </Button>
      </div>
    </div>

    <Sheet v-model:open="menuOpen">
      <SheetContent side="left" class="gap-0">
        <SheetHeader class="pb-4">
          <SheetTitle><BrandLogo class="h-8 w-auto" /></SheetTitle>
          <SheetDescription class="sr-only">Site menu</SheetDescription>
        </SheetHeader>
        <form class="px-5 pb-4" role="search" @submit.prevent="submitSearch">
          <Input v-model="query" placeholder="Search pairs, brands…" aria-label="Search" />
        </form>
        <nav class="flex flex-col px-3" aria-label="Mobile">
          <NuxtLink
            v-for="link in NAV"
            :key="link.to"
            :to="link.to"
            class="rounded-md px-2 py-3 text-base font-bold uppercase tracking-wide"
            :class="isActive(link.to) ? 'text-primary' : 'text-foreground'"
          >
            {{ link.label }}
          </NuxtLink>
        </nav>
      </SheetContent>
    </Sheet>
  </header>
</template>
