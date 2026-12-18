// An interactive, slowly turning shoe on a transparent canvas. Used for the
// home page hero and the product page viewer. Drag sideways to spin it;
// vertical swipes still scroll the page on phones.

import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { getColorway, JORDAN_MODEL_ID } from '../colorways'
import { loadJordanAssets } from './jordan-assets'
import { loadShoeAssets, SHOE_LENGTH } from './shoe-assets'
import { createShoeMaterial, type ShoeMaterial } from './shoe-material'

export interface ShoeStageOptions {
  /** 'hero' floats and has a red rim light; 'viewer' sits still on a soft shadow. */
  mode: 'hero' | 'viewer'
  colorway: string
  /** Turns per second while idle. */
  spinSpeed?: number
  /** Called once the model has loaded and the first frame is drawn. */
  onReady?: () => void
  onError?: (error: unknown) => void
}

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

export class ShoeStage {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100)
  private pivot = new THREE.Group()
  private shoe: THREE.Mesh | null = null
  /** The Air Jordan 1 model, when this stage shows it. Shares geometry with its template. */
  private jordan: THREE.Object3D | null = null
  private material: ShoeMaterial | null = null
  private envTarget: THREE.WebGLRenderTarget | null = null
  private resizeObserver: ResizeObserver
  private visibilityObserver: IntersectionObserver
  private clock = new THREE.Clock()
  private frame = 0
  private visible = true
  private disposed = false
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  private yaw = -0.6
  private yawVelocity = 0
  private dragging = false
  private lastPointerX = 0
  private flourish: { start: number, to: string, swapped: boolean } | null = null
  private colorwayId: string
  private listeners = new AbortController()

  constructor(private container: HTMLElement, private options: ShoeStageOptions) {
    this.colorwayId = options.colorway
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    const canvas = this.renderer.domElement
    canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab'
    canvas.setAttribute('aria-hidden', 'true')
    container.appendChild(canvas)

    this.buildScene()
    this.bindPointer(canvas)

    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(container)
    this.visibilityObserver = new IntersectionObserver(([entry]) => {
      this.visible = !!entry?.isIntersecting
    })
    this.visibilityObserver.observe(container)
    this.resize()

    if (options.colorway === JORDAN_MODEL_ID) {
      loadJordanAssets()
        .then(({ template, height }) => {
          if (this.disposed) return
          this.jordan = template.clone()
          this.jordan.position.y = -height / 2
          this.pivot.add(this.jordan)
          this.clock.start()
          this.loop()
          this.options.onReady?.()
        })
        .catch(error => this.options.onError?.(error))
      return
    }

    loadShoeAssets()
      .then((assets) => {
        if (this.disposed) return
        this.material = createShoeMaterial(assets)
        this.material.setColorway(getColorway(this.colorwayId))
        this.shoe = new THREE.Mesh(assets.template.geometry, this.material.material)
        this.shoe.castShadow = true
        // Rotate around the middle of the shoe, not its heel.
        this.shoe.position.y = -0.55
        this.pivot.add(this.shoe)
        this.clock.start()
        this.loop()
        this.options.onReady?.()
      })
      .catch(error => this.options.onError?.(error))
  }

  /** Switch colorway, with a quick spin in the hero. */
  setColorway(id: string) {
    if (id === this.colorwayId || this.jordan) return
    this.colorwayId = id
    if (this.reducedMotion || !this.material) {
      this.material?.setColorway(getColorway(id))
      return
    }
    this.flourish = { start: this.clock.getElapsedTime(), to: id, swapped: false }
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.frame)
    this.listeners.abort()
    this.resizeObserver.disconnect()
    this.visibilityObserver.disconnect()
    this.material?.dispose()
    this.envTarget?.dispose()
    // The shoe's geometry and the Jordan's meshes are shared with cached templates.
    if (this.jordan) this.pivot.remove(this.jordan)
    this.scene.traverse((child) => {
      const mesh = child as THREE.Mesh
      if (mesh.isMesh && mesh !== this.shoe) {
        mesh.geometry.dispose()
        ;(mesh.material as THREE.Material).dispose()
      }
    })
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }

  private buildScene() {
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04)
    this.scene.environment = this.envTarget.texture
    this.scene.environmentIntensity = this.options.mode === 'hero' ? 0.85 : 1
    pmrem.dispose()

    const key = new THREE.DirectionalLight('#ffffff', 2.2)
    key.position.set(2.5, 6, 3.5)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.radius = 8
    key.shadow.bias = -0.0004
    Object.assign(key.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 0.5, far: 15 })
    this.scene.add(key)

    if (this.options.mode === 'hero') {
      // Brand-red rim light from behind.
      const rim = new THREE.DirectionalLight('#ed2024', 3.2)
      rim.position.set(-3, 2.5, -4)
      this.scene.add(rim)
      const rim2 = new THREE.DirectionalLight('#ff5a4f', 1.4)
      rim2.position.set(4, 1, -3)
      this.scene.add(rim2)
    }

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 12),
      new THREE.ShadowMaterial({ opacity: this.options.mode === 'hero' ? 0.45 : 0.28 }),
    )
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.62
    floor.receiveShadow = true
    this.scene.add(floor)

    this.scene.add(this.pivot)
  }

  private bindPointer(canvas: HTMLCanvasElement) {
    const { signal } = this.listeners
    canvas.addEventListener('pointerdown', (event) => {
      this.dragging = true
      this.lastPointerX = event.clientX
      canvas.style.cursor = 'grabbing'
    }, { signal })
    const end = () => {
      this.dragging = false
      canvas.style.cursor = 'grab'
    }
    window.addEventListener('pointerup', end, { signal })
    window.addEventListener('pointercancel', end, { signal })
    window.addEventListener('pointermove', (event) => {
      if (!this.dragging) return
      const dx = event.clientX - this.lastPointerX
      this.lastPointerX = event.clientX
      const delta = (dx / Math.max(this.container.clientWidth, 1)) * Math.PI * 2
      this.yaw += delta
      this.yawVelocity = delta
    }, { signal })
  }

  private resize() {
    const width = this.container.clientWidth || 1
    const height = this.container.clientHeight || 1
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height

    // Fit the turning shoe: its longest extent is about SHOE_LENGTH in any direction.
    const margin = this.options.mode === 'hero' ? 1.22 : 1.12
    const halfExtent = (SHOE_LENGTH / 2) * margin
    const vFov = THREE.MathUtils.degToRad(this.camera.fov)
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * this.camera.aspect)
    const distance = Math.max(halfExtent / Math.tan(hFov / 2), (halfExtent * 0.75) / Math.tan(vFov / 2)) + 1
    this.camera.position.set(0, distance * 0.24, distance)
    this.camera.lookAt(0, 0.02, 0)
    this.camera.updateProjectionMatrix()
  }

  private loop = () => {
    if (this.disposed) return
    this.frame = requestAnimationFrame(this.loop)
    const dt = Math.min(this.clock.getDelta(), 0.05)
    if (!this.visible || document.hidden) return
    const t = this.clock.getElapsedTime()

    // Idle spin plus drag momentum.
    if (!this.dragging) {
      const idle = this.reducedMotion ? 0 : (this.options.spinSpeed ?? 0.06) * Math.PI * 2 * dt
      this.yaw += idle + this.yawVelocity
      this.yawVelocity *= 0.92
    }

    let extraYaw = 0
    if (this.flourish && this.material) {
      const p = Math.min((t - this.flourish.start) / 0.95, 1)
      extraYaw = easeInOutCubic(p) * Math.PI * 2
      if (p >= 0.45 && !this.flourish.swapped) {
        this.material.setColorway(getColorway(this.flourish.to))
        this.flourish.swapped = true
      }
      if (p >= 1) {
        this.flourish = null
        extraYaw = 0
      }
    }
    this.pivot.rotation.y = this.yaw + extraYaw

    if (this.options.mode === 'hero' && !this.reducedMotion) {
      this.pivot.position.y = Math.sin(t * 1.1) * 0.07 + 0.08
      this.pivot.rotation.z = Math.sin(t * 0.9) * 0.05
      this.pivot.rotation.x = Math.sin(t * 0.7) * 0.03
    }

    this.renderer.render(this.scene, this.camera)
  }
}
