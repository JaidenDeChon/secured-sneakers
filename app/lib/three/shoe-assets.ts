// Loads the 3D shoe once and shares it between the hero, the product viewer
// and the thumbnail renderer.
//
// Model: "Materials Variants Shoe" from the Khronos glTF Sample Assets,
// © 2021 Shopify, licensed CC BY 4.0. Textures were resized to 1024 px and the
// three painted versions split into separate JPEGs (public/models/).
//
// The mesh is bundled into this chunk as base64 and parsed in memory, so the
// page needs no fetch() for it and can run on hosts that only serve common
// file types or block fetch (like the preview link).

import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import shoeGlbDataUrl from '~/assets/models/shoe.glb?inline'
import type { ShoeBase } from '../colorways'

/** Length of the shoe in scene units after normalizing (toe points along +X). */
export const SHOE_LENGTH = 2.6

export interface ShoeAssets {
  /** The shoe mesh, centered on X/Z with its sole resting on y = 0. Clone before use. */
  template: THREE.Mesh
  textures: Record<ShoeBase, THREE.Texture>
}

let pending: Promise<ShoeAssets> | null = null

function parseShoeGlb() {
  const base64 = shoeGlbDataUrl.slice(shoeGlbDataUrl.indexOf(',') + 1)
  const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0))
  const loader = new GLTFLoader()
  // Decode the model's own textures with <img> elements rather than fetch(),
  // which some hosts' content security policies block for blob: URLs.
  loader.register((parser) => {
    const textureLoader = new THREE.TextureLoader(parser.options.manager)
    textureLoader.setCrossOrigin(parser.options.crossOrigin)
    parser.textureLoader = textureLoader
    return { name: 'shoe_image_element_textures' }
  })
  return loader.parseAsync(bytes.buffer, '')
}

const assetUrl = (path: string) => new URL(path, document.baseURI).href

export function loadShoeAssets(): Promise<ShoeAssets> {
  pending ??= (async () => {
    const textureLoader = new THREE.TextureLoader()
    const loadTexture = async (base: ShoeBase) => {
      const texture = await textureLoader.loadAsync(assetUrl(`models/shoe-${base}.jpg`))
      // glTF textures are not flipped, and these were painted for that layout.
      texture.flipY = false
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = 8
      return texture
    }

    const [gltf, midnight, beach, street] = await Promise.all([
      parseShoeGlb(),
      loadTexture('midnight'),
      loadTexture('beach'),
      loadTexture('street'),
    ])

    let mesh: THREE.Mesh | null = null
    gltf.scene.updateMatrixWorld(true)
    gltf.scene.traverse((child) => {
      if (!mesh && (child as THREE.Mesh).isMesh) mesh = child as THREE.Mesh
    })
    if (!mesh) throw new Error('Shoe model has no mesh')
    const found = mesh as THREE.Mesh

    // Bake the node transform into the geometry, then center and scale it.
    const geometry = found.geometry.clone()
    geometry.applyMatrix4(found.matrixWorld)
    geometry.computeBoundingBox()
    const box = geometry.boundingBox!
    const size = box.getSize(new THREE.Vector3())
    const scale = SHOE_LENGTH / size.x
    const center = box.getCenter(new THREE.Vector3())
    geometry.translate(-center.x, -box.min.y, -center.z)
    geometry.scale(scale, scale, scale)
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()

    const template = new THREE.Mesh(geometry, found.material)
    template.castShadow = true
    return { template, textures: { midnight, beach, street } }
  })()
  pending.catch(() => { pending = null })
  return pending
}
