<script setup lang="ts">
import { ArrowRight, Hand, RotateCcw } from 'lucide-vue-next'
import { Button } from '~/components/ui/button'
import type { JordanHero } from '~/lib/three/jordan-hero'

// Home page hero: the Air Jordan 1 fly-in from the Sneaker Hero demo, sized to the page
// instead of the full window, with the copy and buttons drawn in Vue on top of it.
const JORDAN_HANDLE = 'air-jordan-1-retro-high-og-chicago'

const host = ref<HTMLElement | null>(null)
const ready = ref(false)
const failed = ref(false)
const showCopy = ref(false)
const playing = ref(true)
let hero: JordanHero | null = null

onMounted(async () => {
  if (!host.value) return
  try {
    const { JordanHero } = await import('~/lib/three/jordan-hero')
    if (!host.value) return
    hero = new JordanHero(host.value, {
      onReady: () => { ready.value = true },
      onError: () => { failed.value = true; showCopy.value = true },
      onCopy: (show) => { showCopy.value = show },
      onIntro: (p) => { playing.value = p },
    })
  }
  catch {
    failed.value = true
    showCopy.value = true
  }
})

onBeforeUnmount(() => {
  hero?.dispose()
  hero = null
})

function replay() {
  hero?.replay()
}
</script>

<template>
  <section class="dark relative isolate h-[86svh] min-h-[560px] max-h-[880px] overflow-hidden border-b bg-[#0a0a0a] text-[#f5f2ed]">
    <div class="absolute inset-0 -z-10 bg-[radial-gradient(70%_60%_at_50%_45%,rgb(237_32_36/0.16),transparent_70%)]" />
    <div class="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(120%_90%_at_50%_40%,transparent_55%,rgb(0_0_0/0.55))]" />

    <div ref="host" class="absolute inset-0" />

    <div v-if="failed" class="absolute inset-0 grid place-items-center p-10">
      <ProductImage
        :image="{ url: 'mock://shoe/aj1-chicago/hero', altText: 'Air Jordan 1 Retro High OG Chicago' }"
        class="aspect-square w-full max-w-lg"
      />
    </div>

    <div
      v-if="!ready && !failed"
      class="absolute inset-0 grid place-items-center"
      role="status"
    >
      <p class="text-xs font-bold uppercase tracking-[0.3em] text-[#f5f2ed]/60 motion-safe:animate-pulse">
        Lacing up
      </p>
    </div>

    <div
      class="absolute inset-x-0 bottom-0 z-20 mx-auto max-w-7xl px-4 pb-10 transition-all duration-700 sm:px-6 lg:pb-14"
      :class="showCopy ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'"
    >
      <p class="text-xs font-bold uppercase tracking-[0.2em] text-[#ed2024]">One pair in the shop</p>
      <h1 class="mt-2 text-4xl font-black uppercase leading-[0.95] tracking-tight sm:text-6xl">
        Air Jordan 1
      </h1>
      <p class="mt-2 text-[#f5f2ed]/75">Retro High OG, Chicago colorway</p>
      <p class="mt-1 text-sm text-[#f5f2ed]/60">Men's size 10. Once it sells, it's gone.</p>
      <div class="mt-6 flex flex-wrap gap-3">
        <Button as-child size="lg">
          <NuxtLink :to="`/products/${JORDAN_HANDLE}`">Shop this pair <ArrowRight class="size-4" /></NuxtLink>
        </Button>
        <Button as-child size="lg" variant="outline" class="border-[#f5f2ed]/30 bg-transparent text-[#f5f2ed] hover:bg-[#f5f2ed]/10 hover:text-[#f5f2ed]">
          <NuxtLink to="/collections/sneakers">All grails</NuxtLink>
        </Button>
      </div>
    </div>

    <div v-if="ready && !failed" class="absolute right-4 top-4 z-20 flex items-center gap-3 sm:right-6">
      <p
        class="hidden items-center gap-1.5 text-xs text-[#f5f2ed]/60 transition-opacity sm:flex"
        :class="playing ? 'opacity-0' : 'opacity-100'"
      >
        <Hand class="size-3.5" /> Drag to spin
      </p>
      <Button
        size="icon"
        variant="outline"
        class="rounded-full border-[#f5f2ed]/25 bg-transparent text-[#f5f2ed] hover:bg-[#f5f2ed]/10 hover:text-[#f5f2ed]"
        aria-label="Replay the intro"
        :disabled="playing"
        @click="replay"
      >
        <RotateCcw class="size-4" />
      </Button>
    </div>
  </section>
</template>
