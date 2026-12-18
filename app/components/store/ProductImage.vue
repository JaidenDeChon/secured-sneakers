<script setup lang="ts">
import type { ShoeView } from '~/lib/colorways'
import type { ShopImage } from '~/lib/shopify'
import { cn } from '~/lib/utils'

// Shows a product image. Real store images are plain URLs; the sample catalog
// uses mock:// URLs that are drawn in the browser (3D shoe stills or SVG art).
const props = defineProps<{ image: ShopImage | null, class?: string, eager?: boolean }>()

const kind = computed(() => {
  const url = props.image?.url ?? ''
  if (url.startsWith('mock://shoe/')) {
    const [, , , colorway = '', view = 'hero'] = url.split('/')
    return { type: 'shoe' as const, colorway, view: view as ShoeView }
  }
  if (url.startsWith('mock://art/')) return { type: 'art' as const, spec: url.slice('mock://art/'.length) }
  if (url) return { type: 'url' as const, url }
  return { type: 'none' as const }
})

const shoeSrc = ref<string | null>(null)
const failed = ref(false)
const root = ref<HTMLElement | null>(null)

let observer: IntersectionObserver | null = null
onBeforeUnmount(() => observer?.disconnect())

// Render shoe stills only once the image scrolls near the viewport.
onMounted(() => {
  const k = kind.value
  if (k.type !== 'shoe') return
  const start = () => {
    import('~/lib/three/shoe-snapshots')
      .then(({ shoeSnapshot }) => shoeSnapshot(k.colorway, k.view))
      .then((src) => { shoeSrc.value = src })
      .catch(() => { failed.value = true })
  }
  if (props.eager || !('IntersectionObserver' in window)) return start()
  observer = new IntersectionObserver((entries) => {
    if (entries.some(e => e.isIntersecting)) {
      observer?.disconnect()
      start()
    }
  }, { rootMargin: '300px' })
  if (root.value) observer.observe(root.value)
})
</script>

<template>
  <div ref="root" :class="cn('relative grid place-items-center overflow-hidden', props.class)">
    <template v-if="kind.type === 'shoe'">
      <img
        v-if="shoeSrc"
        :src="shoeSrc"
        :alt="image?.altText ?? ''"
        class="size-full object-contain animate-in fade-in duration-500"
        draggable="false"
      >
      <div v-else-if="failed" class="text-xs text-muted-foreground">Image unavailable</div>
      <div v-else class="absolute inset-[18%] animate-pulse rounded-full bg-foreground/5" />
    </template>
    <ProductArt v-else-if="kind.type === 'art'" :spec="kind.spec" class="p-[8%]" />
    <img
      v-else-if="kind.type === 'url'"
      :src="kind.url"
      :alt="image?.altText ?? ''"
      :loading="eager ? 'eager' : 'lazy'"
      class="size-full object-cover"
    >
  </div>
</template>
