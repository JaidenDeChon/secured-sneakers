<script setup lang="ts">
// Flat illustrations for the sample clothing and card products.
// Spec format: "kind:color:accent", e.g. "hoodie:0b0b0b:ed2024" or "card:ember".
const props = defineProps<{ spec: string }>()

const parsed = computed(() => {
  const [kind = 'tee', a = '', b = ''] = props.spec.split(':')
  return { kind, color: `#${a || '0b0b0b'}`, accent: `#${b || 'ed2024'}`, name: a }
})

const CARD_THEMES: Record<string, { from: string, to: string, glow: string }> = {
  ember: { from: '#ff7a18', to: '#b3122a', glow: '#ffd166' },
  tide: { from: '#2bc0e4', to: '#1b3fa6', glow: '#b8f2ff' },
}
const card = computed(() => CARD_THEMES[parsed.value.name] ?? CARD_THEMES.ember!)
const uid = useId()
</script>

<template>
  <svg viewBox="0 0 400 400" class="size-full" role="img" :aria-label="parsed.kind">
    <!-- Hoodie -->
    <g v-if="parsed.kind === 'hoodie'">
      <ellipse cx="200" cy="352" rx="120" ry="12" fill="#000" opacity=".35" />
      <path :fill="parsed.color" d="M150 78c10-22 90-22 100 0l58 30c20 10 32 26 36 48l22 128c2 12-6 22-18 22h-22l-8-112v170H110V194l-8 112H80c-12 0-20-10-18-22l22-128c4-22 16-38 36-48z" />
      <path fill="#fff" opacity=".06" d="M150 78c10-22 90-22 100 0l-14 44c-12 20-60 20-72 0z" />
      <path fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="3" d="M164 84c6 34 66 34 72 0M186 120v40M214 120v40M128 300h144" />
      <rect x="150" y="226" width="100" height="56" rx="6" fill="#fff" opacity=".05" />
      <rect x="240" y="300" width="14" height="22" :fill="parsed.accent" />
    </g>
    <!-- Tee -->
    <g v-else-if="parsed.kind === 'tee'">
      <ellipse cx="200" cy="352" rx="116" ry="12" fill="#000" opacity=".35" />
      <path :fill="parsed.color" d="M156 72c10 18 78 18 88 0l70 30 30 70-46 20-12-26v170H114V166l-12 26-46-20 30-70z" />
      <path fill="none" :stroke="parsed.accent" stroke-opacity=".25" stroke-width="3" d="M160 76c12 22 68 22 80 0" />
      <rect x="168" y="140" width="64" height="22" :fill="parsed.accent" opacity=".9" />
    </g>
    <!-- Cap -->
    <g v-else-if="parsed.kind === 'cap'">
      <ellipse cx="200" cy="300" rx="130" ry="14" fill="#000" opacity=".35" />
      <path :fill="parsed.color" d="M90 236c0-76 50-126 112-126s110 50 110 126z" />
      <path fill="#000" opacity=".18" d="M200 110c-14 30-18 80-16 126h32c2-46-2-96-16-126z" />
      <path :fill="parsed.color" d="M86 232h170c40 0 70 12 82 28-8 10-30 14-60 14H96c-12 0-18-8-18-18 0-14 4-24 8-24z" />
      <path fill="#000" opacity=".22" d="M240 262h38c24 0 46-2 60-2-12 8-32 14-60 14h-38z" />
      <circle cx="202" cy="112" r="8" :fill="parsed.color" />
      <rect x="160" y="180" width="80" height="22" rx="3" :fill="parsed.accent" />
    </g>
    <!-- Graded card in a slab -->
    <g v-else-if="parsed.kind === 'card'">
      <defs>
        <linearGradient :id="`${uid}-art`" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" :stop-color="card.from" /><stop offset="1" :stop-color="card.to" />
        </linearGradient>
        <linearGradient :id="`${uid}-foil`" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#fff" stop-opacity="0" /><stop offset=".5" stop-color="#fff" stop-opacity=".35" /><stop offset="1" stop-color="#fff" stop-opacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx="200" cy="370" rx="100" ry="10" fill="#000" opacity=".35" />
      <rect x="104" y="20" width="192" height="342" rx="14" fill="#e9edf2" opacity=".14" stroke="#fff" stroke-opacity=".35" stroke-width="2" />
      <rect x="118" y="34" width="164" height="44" rx="4" fill="#f5f2ed" />
      <rect x="128" y="44" width="90" height="8" rx="2" fill="#0a0a0a" />
      <rect x="128" y="58" width="60" height="6" rx="2" fill="#0a0a0a" opacity=".5" />
      <text x="262" y="68" text-anchor="middle" font-family="Montserrat, sans-serif" font-weight="900" font-size="28" fill="#ed2024">{{ parsed.name === 'tide' ? '9' : '10' }}</text>
      <rect x="128" y="92" width="144" height="256" rx="8" fill="#f2d27a" />
      <rect x="136" y="100" width="128" height="240" rx="5" :fill="`url(#${uid}-art)`" />
      <circle cx="200" cy="186" r="46" :fill="card.glow" opacity=".55" />
      <path fill="#0a0a0a" opacity=".55" d="M168 214c10-40 30-62 52-70-6 14-4 26 4 34 10-10 22-12 30-8-14 8-18 22-12 44z" />
      <rect x="144" y="272" width="112" height="8" rx="2" fill="#fff" opacity=".8" />
      <rect x="144" y="288" width="84" height="6" rx="2" fill="#fff" opacity=".55" />
      <rect x="144" y="300" width="96" height="6" rx="2" fill="#fff" opacity=".55" />
      <rect x="104" y="20" width="192" height="342" rx="14" :fill="`url(#${uid}-foil)`" />
    </g>
    <!-- Sealed booster box -->
    <g v-else>
      <ellipse cx="200" cy="340" rx="140" ry="14" fill="#000" opacity=".35" />
      <path fill="#3b1d73" d="M70 140l130-50 130 50v170l-130 30-130-30z" />
      <path fill="#5b33a8" d="M70 140l130 40v160l-130-30z" />
      <path fill="#2a1352" d="M330 140l-130 40v160l130-30z" />
      <path fill="#7a52cc" d="M70 140l130-50 130 50-130 40z" />
      <path fill="#f2d27a" d="M106 214l60 18v40l-60-18z" />
      <path fill="#fff" opacity=".18" d="M76 146l124 38v12L76 158z" />
    </g>
  </svg>
</template>
