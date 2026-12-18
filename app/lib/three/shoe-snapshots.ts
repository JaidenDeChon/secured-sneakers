// Renders still product photos of the 3D shoe in any colorway, in the browser,
// one at a time on a single shared canvas. Each picture is cached as an object
// URL, so a product grid costs one WebGL context however many cards it shows.

import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { getColorway, JORDAN_MODEL_ID, type ShoeView } from '../colorways'
import { loadJordanAssets } from './jordan-assets'
import { loadShoeAssets, SHOE_LENGTH } from './shoe-assets'
import { createShoeMaterial, type ShoeMaterial } from './shoe-material'

const SIZE = 720

// Camera direction per view: azimuth around the shoe (0 = looking at its
// side, positive towards the toe) and elevation, in degrees.
const VIEWS: Record<ShoeView, { azimuth: number, elevation: number, distance: number }> = {
  hero: { azimuth: 38, elevation: 18, distance: 1 },
  side: { azimuth: 0, elevation: 4, distance: 0.96 },
  front: { azimuth: 90, elevation: 12, distance: 0.85 },
  back: { azimuth: -140, elevation: 16, distance: 1 },
  top: { azimuth: 0, elevation: 82, distance: 0.96 },
}

interface Studio {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  material: ShoeMaterial
  shoe: THREE.Mesh
  center: THREE.Vector3
}

let studio: Promise<Studio> | null = null
let queue: Promise<unknown> = Promise.resolve()
const cache = new Map<string, Promise<string>>()

function buildStudio(): Promise<Studio> {
  studio ??= loadShoeAssets().then((assets) => {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    renderer.setPixelRatio(1)
    renderer.setSize(SIZE, SIZE, false)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    pmrem.dispose()

    const key = new THREE.DirectionalLight('#ffffff', 2)
    key.position.set(1.5, 6, 2.5)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.radius = 10
    Object.assign(key.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 0.5, far: 15 })
    scene.add(key)

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.22 }))
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    scene.add(floor)

    const material = createShoeMaterial(assets)
    const shoe = new THREE.Mesh(assets.template.geometry, material.material)
    shoe.castShadow = true
    scene.add(shoe)

    const box = new THREE.Box3().setFromObject(shoe)
    const center = box.getCenter(new THREE.Vector3())
    const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100)
    return { renderer, scene, camera, material, shoe, center }
  })
  studio.catch(() => { studio = null })
  return studio
}

// The Air Jordan 1 is its own model, added to the same studio the first time it's asked for.
let jordan: Promise<{ model: THREE.Object3D, center: THREE.Vector3 }> | null = null
function jordanIn(scene: THREE.Scene) {
  jordan ??= loadJordanAssets().then(({ template }) => {
    const model = template.clone()
    model.visible = false
    scene.add(model)
    model.updateMatrixWorld(true)
    const center = new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3())
    return { model, center }
  })
  jordan.catch(() => { jordan = null })
  return jordan
}

async function render(colorwayId: string, view: ShoeView): Promise<string> {
  const { renderer, scene, camera, material, shoe, center: shoeCenter } = await buildStudio()
  let center = shoeCenter
  const isJordan = colorwayId === JORDAN_MODEL_ID
  const aj1 = isJordan ? await jordanIn(scene) : (jordan ? await jordan.catch(() => null) : null)
  if (aj1) aj1.model.visible = isJordan
  shoe.visible = !isJordan
  if (isJordan && aj1) center = aj1.center
  else material.setColorway(getColorway(colorwayId))

  const v = VIEWS[view]
  const az = THREE.MathUtils.degToRad(v.azimuth)
  const el = THREE.MathUtils.degToRad(v.elevation)
  const radius = (SHOE_LENGTH / 2) * 1.08
  const distance = (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * v.distance
  camera.position.set(
    center.x + Math.sin(az) * Math.cos(el) * distance,
    center.y + Math.sin(el) * distance,
    center.z + Math.cos(az) * Math.cos(el) * distance,
  )
  camera.lookAt(center)
  camera.updateProjectionMatrix()
  renderer.render(scene, camera)

  const blob = await new Promise<Blob | null>(resolve => renderer.domElement.toBlob(resolve, 'image/webp', 0.9))
  if (!blob) throw new Error('Could not capture the shoe image')
  return URL.createObjectURL(blob)
}

/** Returns an object URL for a still of the shoe in this colorway and view. */
export function shoeSnapshot(colorwayId: string, view: ShoeView): Promise<string> {
  const key = `${colorwayId}/${view}`
  let result = cache.get(key)
  if (!result) {
    // Render one picture at a time on the shared canvas.
    result = queue.then(() => render(colorwayId, view))
    queue = result.catch(() => undefined)
    result.catch(() => cache.delete(key))
    cache.set(key, result)
  }
  return result
}
