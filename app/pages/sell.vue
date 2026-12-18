<script setup lang="ts">
import { BadgeCheck, Banknote, Handshake, MapPin } from 'lucide-vue-next'
import { Button } from '~/components/ui/button'

useHead({ title: 'Sell & consign · Secured Sneakers' })

const ways = [
  { icon: Banknote, title: 'Sell outright', text: 'Bring your pairs in, get an offer on the spot, and walk out paid.' },
  { icon: Handshake, title: 'Consign', text: 'We list, authenticate and sell for you, and you get paid when it sells.' },
]
const steps = [
  'Bring your items to the Scottsdale shop during open hours.',
  'We check condition and authenticity with you at the counter.',
  'Pick an outright offer or a consignment price, and we handle the rest.',
]
</script>

<template>
  <div class="mx-auto max-w-5xl px-4 py-12 sm:px-6">
    <header class="max-w-2xl space-y-4">
      <p class="text-xs font-bold uppercase tracking-[0.2em] text-primary">Sell &amp; consign</p>
      <h1 class="text-4xl font-black uppercase leading-none tracking-tight sm:text-5xl">Turn your closet into cash.</h1>
      <p class="text-muted-foreground">Sneakers, streetwear and cards. In the real build, this page would hold the shop's own terms and a form to book a drop-off.</p>
    </header>

    <div class="mt-10 grid gap-4 sm:grid-cols-2">
      <div v-for="w in ways" :key="w.title" class="space-y-3 rounded-lg border bg-card p-6">
        <component :is="w.icon" class="size-7 text-primary" />
        <p class="text-xl font-black uppercase">{{ w.title }}</p>
        <p class="text-muted-foreground">{{ w.text }}</p>
      </div>
    </div>

    <section class="mt-14">
      <h2 class="mb-6 text-2xl font-black uppercase tracking-tight">How it works</h2>
      <ol class="grid gap-4 sm:grid-cols-3">
        <li v-for="(s, i) in steps" :key="s" class="space-y-2 rounded-lg border p-5">
          <p class="text-3xl font-black text-primary tabular-nums">0{{ i + 1 }}</p>
          <p class="text-sm">{{ s }}</p>
        </li>
      </ol>
    </section>

    <section class="mt-14 grid gap-6 rounded-lg bg-primary p-6 text-primary-foreground sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
      <div class="flex items-start gap-3">
        <MapPin class="mt-1 size-6 shrink-0" />
        <div>
          <p class="text-lg font-black uppercase">15435 N. Scottsdale Rd., Ste 110</p>
          <p class="text-primary-foreground/85">Scottsdale, AZ · Mon to Sat, 11 AM to 7 PM</p>
        </div>
      </div>
      <Button as-child variant="secondary" size="lg">
        <NuxtLink to="/collections/all"><BadgeCheck class="size-4" /> Shop authenticated</NuxtLink>
      </Button>
    </section>
  </div>
</template>
