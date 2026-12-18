<template>
  <footer class="mt-24 border-t bg-[#070707]">
    <div class="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
      <div class="space-y-4">
        <BrandLogo class="h-10 w-auto" />
        <p class="max-w-xs text-sm text-muted-foreground">
          Authenticated sneakers, streetwear and collectibles, checked by hand in Scottsdale.
        </p>
      </div>
      <div>
        <h3 class="text-xs font-bold uppercase tracking-wider">Shop</h3>
        <ul class="mt-4 space-y-2.5 text-sm text-muted-foreground">
          <li><NuxtLink to="/collections/sneakers" class="hover:text-foreground">Sneakers</NuxtLink></li>
          <li><NuxtLink to="/collections/clothing" class="hover:text-foreground">Clothing</NuxtLink></li>
          <li><NuxtLink to="/collections/cards" class="hover:text-foreground">Cards</NuxtLink></li>
          <li><NuxtLink to="/collections/new-arrivals" class="hover:text-foreground">New arrivals</NuxtLink></li>
        </ul>
      </div>
      <div>
        <h3 class="text-xs font-bold uppercase tracking-wider">Sell</h3>
        <ul class="mt-4 space-y-2.5 text-sm text-muted-foreground">
          <li><NuxtLink to="/sell" class="hover:text-foreground">Sell &amp; consign</NuxtLink></li>
          <li><NuxtLink to="/sell" class="hover:text-foreground">How we authenticate</NuxtLink></li>
        </ul>
      </div>
      <div>
        <h3 class="text-xs font-bold uppercase tracking-wider">Visit</h3>
        <address class="mt-4 space-y-1 text-sm not-italic text-muted-foreground">
          <p>15435 N. Scottsdale Rd., Ste 110</p>
          <p>Scottsdale, AZ</p>
          <p class="pt-2">Mon to Sat, 11 AM to 7 PM</p>
        </address>
      </div>
    </div>
    <div class="border-t">
      <div class="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-muted-foreground sm:px-6 md:flex-row md:justify-between">
        <p>Storefront concept with sample products and prices. Built headless on the Shopify Storefront API.</p>
        <p>
          3D shoe model © 2021 Shopify,
          <a href="https://creativecommons.org/licenses/by/4.0/" class="underline underline-offset-2 hover:text-foreground">CC BY 4.0</a>,
          from the Khronos glTF Sample Assets. Air Jordan 1 model for this private demo only.
        </p>
      </div>
    </div>
  </footer>
</template>
