import tailwindcss from '@tailwindcss/vite'

// Static, client-rendered build with hash routing so the demo can be hosted
// as plain files anywhere (Netlify, an S3 bucket, a shared preview link).
// For a production storefront, switch ssr back on and drop hashMode.
export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  ssr: false,
  devtools: { enabled: false },
  // Chunks import the entry by relative path instead of through an import map,
  // so the static build runs from any folder.
  experimental: { entryImportMap: false },
  modules: ['@pinia/nuxt'],
  // UI primitives (components/ui) are imported explicitly, shadcn-style.
  components: [{ path: '~/components/store', pathPrefix: false }],
  css: ['~/assets/css/main.css'],
  vite: { plugins: [tailwindcss()], assetsInclude: ['**/*.glb'] },
  router: { options: { hashMode: true } },
  app: {
    // Relative asset paths so the generated site works from any sub-folder.
    cdnURL: './',
    // Preview hosting reserves names that start with "_", so no /_nuxt/ folder.
    buildAssetsDir: '/assets/',
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Secured Sneakers · Storefront concept',
      meta: [
        { name: 'claude:search', content: 'A concept online store for a sneaker shop: a dark storefront with a 3D shoe you can spin and recolor, product grids with size and price filters, product pages with a size picker, and a slide-out shopping bag. Sample sneakers, streetwear and trading cards. Similar to a Shopify or Nike-style headless storefront demo.' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Concept storefront for Secured Sneakers, built headless on the Shopify Storefront API.' },
        { name: 'theme-color', content: '#0a0a0a' },
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800;900&display=swap' },
      ],
    },
  },
  runtimeConfig: {
    public: {
      // Leave storeDomain empty to run on the bundled mock catalog.
      // Set NUXT_PUBLIC_SHOPIFY_STORE_DOMAIN / _STOREFRONT_TOKEN to use a real store.
      shopify: {
        storeDomain: '',
        storefrontToken: '',
        apiVersion: '2026-10',
      },
    },
  },
})
