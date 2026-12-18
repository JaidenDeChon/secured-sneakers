# Secured Sneakers storefront concept

A headless storefront demo for Secured Sneakers (Scottsdale): Nuxt 4, TypeScript,
Tailwind v4 and shadcn-vue style components, with the three.js Air Jordan 1 fly-in hero from the earlier Sneaker Hero demo.

The shop sells one-off pairs: each sneaker is a single pair in one size, so the
product page shows that size instead of a picker, and the bag never holds more than one.

## Run it

```sh
bun install
bun run dev        # local dev server
bun run test       # unit tests (cart math, filters, sample catalog)
bun run typecheck
bun run generate   # static build in .output/public, works from any folder
```

## Where the data comes from

The app talks to one interface, `CommerceApi` (`app/lib/shopify/types.ts`), with two
implementations:

- **Shopify Storefront API** (`app/lib/shopify/shopify-api.ts` + `queries.ts`): real GraphQL
  queries for collections, products, product detail and the Cart API
  (cartCreate / cartLinesAdd / cartLinesUpdate / cartLinesRemove).
- **Sample catalog** (`app/lib/shopify/mock/`): 19 sample products (13 sneakers, 3 clothing,
  3 cards) returned in the same raw Storefront API JSON shape and run through the same
  normalizers. The cart lives in localStorage. This is what the preview uses.

Mock parts: the products, prices, stock and the cart. Apart from the Air Jordan 1 listing,
brand names (Velo, Northpaw, Kinetic, Daybreak, Mythic TCG) are made up. Product stills are rendered in the browser
from the 3D model (`mock://shoe/...`) or drawn as SVG (`mock://art/...`). Checkout is
switched off in the demo; with a real store the bag's Checkout button goes to
Shopify's own hosted checkout (`cart.checkoutUrl`).

## Point it at a real Shopify store

1. In the shop's Shopify admin (or a free development store from a Shopify Partner
   account), install the **Headless** sales channel and create a storefront.
2. Copy the public **Storefront API access token**.
3. Add each pair as its own product with one variant, a `Size` option and inventory of 1.
   The app reads the variant's `quantityAvailable`, so give the storefront the
   `unauthenticated_read_product_inventory` scope. House clothing can keep several sizes.
   Add collections
   with the handles `sneakers`, `new-arrivals`, `clothing` and `cards`. Tag used pairs
   `condition:used` and hero pairs `featured`.
4. Set the environment variables and build:

```sh
NUXT_PUBLIC_SHOPIFY_STORE_DOMAIN=your-store.myshopify.com
NUXT_PUBLIC_SHOPIFY_STOREFRONT_TOKEN=xxxxxxxx
NUXT_PUBLIC_SHOPIFY_API_VERSION=2026-10   # check Shopify's current supported version
```

With both set, the app uses the Storefront API and the demo banner disappears. Real product
photos replace the rendered stills; the 3D view only shows for sample products today
(a real build would map products to models via a metafield).

## 3D models

**Air Jordan 1 (hero and its product page):** the same model as the Sneaker Hero demo
(`app/assets/models/aj1.glb`). It came from a public GitHub project with no stated author
or license, so it's fine for a private pitch but must be replaced, ideally with scans of
the shop's own pairs, before anything goes live. The hero itself is
`app/lib/three/jordan-hero.ts` with `app/components/store/JordanHero.vue`.

**Other sample sneakers:** "MaterialsVariantsShoe" from the Khronos glTF Sample Assets, © 2021 Shopify, licensed
CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Shrunk and split into one mesh
(`app/assets/models/shoe.glb`, bundled inline so no fetch is needed) plus three painted
textures in `public/models/`. Extra colorways are made in the shader
(`app/lib/three/shoe-material.ts`): hue rotation, saturation and a black/white swap.

## Notes

- `ssr: false` and hash routing, so the static build runs from any folder or preview link.
- `scripts/fix-asset-base.mjs` resolves the relative asset base at load time
  (Nuxt otherwise asks for `assets/assets/...` from a relative base). Build assets go in `assets/`, since the preview host reserves names starting with `_`.
- Branding: near-black #0A0A0A, warm off-white #F5F2ED, red #ED2024, Montserrat, square-ish
  corners, logo from the shop's site.
