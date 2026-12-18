<script setup lang="ts">
import type { ToggleGroupItemProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { ToggleGroupItem, useForwardProps } from 'reka-ui'
import { cn } from '~/lib/utils'

const props = defineProps<ToggleGroupItemProps & { class?: HTMLAttributes['class'] }>()
const delegated = reactiveOmit(props, 'class')
const forwarded = useForwardProps(delegated)
</script>

<template>
  <ToggleGroupItem
    data-slot="toggle-group-item"
    v-bind="forwarded"
    :class="cn(
      'inline-flex h-11 min-w-14 items-center justify-center rounded-md border border-input px-3 text-sm font-semibold transition-colors outline-none hover:border-foreground/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=on]:border-foreground data-[state=on]:bg-foreground data-[state=on]:text-background data-[disabled]:cursor-not-allowed data-[disabled]:text-muted-foreground/60 data-[disabled]:line-through data-[disabled]:hover:border-input',
      props.class,
    )"
  >
    <slot />
  </ToggleGroupItem>
</template>
