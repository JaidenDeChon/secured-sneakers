// The static build is meant to work from any folder (for example a preview
// link), so its asset paths are relative. Nuxt joins a relative cdnURL with
// "/assets/" and later chunks resolve that against their own folder, giving
// "assets/assets/...". Resolving the base against the page once, at load, fixes it.
import { readFileSync, writeFileSync } from 'node:fs'

const files = ['index.html', '200.html', '404.html'].map(f => `.output/public/${f}`)
for (const file of files) {
  const html = readFileSync(file, 'utf8')
  const fixed = html.replace('cdnURL:"./"', 'cdnURL:new URL("./",document.baseURI).href')
  if (fixed === html && !html.includes('document.baseURI')) throw new Error(`No relative cdnURL found in ${file}`)
  writeFileSync(file, fixed)
}
console.log('Asset base fixed in', files.length, 'files')
