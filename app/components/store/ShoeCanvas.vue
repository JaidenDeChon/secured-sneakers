<script setup lang="ts">
import { cn } from '~/lib/utils'

// Hosts a ShoeStage (three.js). The 3D code is loaded only when this mounts.
const props = defineProps<{ colorway: string, mode: 'hero' | 'viewer', class?: string }>()
const emit = defineEmits<{ ready: [], error: [] }>()

const el = ref<HTMLElement | null>(null)
const ready = ref(false)
const failed = ref(false)
let stage: import('~/lib/three/shoe-stage').ShoeStage | null = null
let unmounted = false

onMounted(async () => {
  try {
    const { ShoeStage } = await import('~/lib/three/shoe-stage')
    if (unmounted || !el.value) return
    stage = new ShoeStage(el.value, {
      mode: props.mode,
      colorway: props.colorway,
      onReady: () => { ready.value = true; emit('ready') },
      onError: () => { failed.value = true; emit('error') },
    })
  }
  catch {
    failed.value = true
    emit('error')
  }
})

watch(() => props.colorway, id => stage?.setColorway(id))

onBeforeUnmount(() => {
  unmounted = true
  stage?.dispose()
  stage = null
})
</script>

<template>
  <div :class="cn('relative', props.class)">
    <div ref="el" class="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing" :class="ready ? 'opacity-100' : 'opacity-0'" style="transition: opacity .6s ease" />
    <div v-if="!ready && !failed" class="pointer-events-none absolute inset-0 grid place-items-center">
      <div class="size-10 animate-spin rounded-full border-2 border-foreground/15 border-t-primary" />
    </div>
    <slot v-if="failed" name="fallback" />
  </div>
</template>
