// Loads the Air Jordan 1 "Chicago" model used by the home page hero, its
// product page viewer and its product stills.
//
// This is the same model as the earlier "Sneaker Hero" demo. It came from a
// public GitHub project with no stated author or license, so it is only fit
// for a private pitch. Swap in scans of the shop's own pairs before launch.
//
// Like the other shoe, the file is bundled into this chunk as base64 and
// parsed in memory, so the preview host never has to serve a .glb file.

import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import jordanGlbDataUrl from '~/assets/models/aj1.glb?inline'
import { SHOE_LENGTH } from './shoe-assets'

export interface JordanAssets {
  /**
   * The shoe, toe along +X, centered on X/Z with its sole on y = 0 and
   * SHOE_LENGTH long. Clone it before adding it to a scene: clones share
   * geometry and the matte materials below, so don't dispose those.
   */
  template: THREE.Group
  /** Height of the normalized shoe. */
  height: number
}

let pending: Promise<JordanAssets> | null = null

export function loadJordanAssets(): Promise<JordanAssets> {
  pending ??= (async () => {
    const base64 = jordanGlbDataUrl.slice(jordanGlbDataUrl.indexOf(',') + 1)
    const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0))
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const gltf = await loader.parseAsync(bytes.buffer, '')
    const model = gltf.scene

    // Matte finish, as tuned in the hero demo.
    const materials = new Map<THREE.Material, THREE.MeshStandardMaterial>()
    model.traverse((child) => {
      const mesh = child as THREE.Mesh
      if (!mesh.isMesh) return
      const source = mesh.material as THREE.MeshStandardMaterial
      let matte = materials.get(source)
      if (!matte) {
        matte = new THREE.MeshStandardMaterial({
          map: source.map ?? null,
          color: source.color?.clone() ?? new THREE.Color(1, 1, 1),
          roughness: 0.8,
          metalness: 0,
        })
        materials.set(source, matte)
      }
      mesh.material = matte
      mesh.castShadow = true
    })

    // The model's toe points along -X; turn it to match the other shoe.
    model.rotation.y = Math.PI
    model.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(model)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    model.position.set(-center.x, -box.min.y, -center.z)

    const template = new THREE.Group()
    template.name = 'aj1-chicago'
    template.add(model)
    const scale = SHOE_LENGTH / size.x
    template.scale.setScalar(scale)
    return { template, height: size.y * scale }
  })()
  pending.catch(() => { pending = null })
  return pending
}
