// The home page hero: the Air Jordan 1 flies in upside down from under the
// camera, sole first, drifts away like a landscape seen from above, then
// barrel-rolls, flips and spins into a slow turntable. SECURED is painted on
// the floor under it, flares red on landing, then cools to a faint mark.
//
// Ported from the "Sneaker Hero" demo. The timing, lighting and camera numbers
// are the ones tuned there, so change them with care:
// - the light bar is fixed in the room (anchored once per run) and only slides,
//   so its reflection travels across the sole the way it would in real life;
// - the intro spin rides on top of the turntable speed, so the hand-off has no
//   slowdown; the roll starts a moment before the flip and spin;
// - all lights are white, so the shoe's own colors stay true.
//
// Differences from the demo: it fills its container instead of the window,
// it's dark theme only (the storefront is), and the page owns the copy.

import * as THREE from 'three'
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js'
import { loadJordanAssets } from './jordan-assets'
import { SHOE_LENGTH as MODEL_LENGTH } from './shoe-assets'

export interface JordanHeroOptions {
  /** The model is loaded and the first frame is drawn. */
  onReady?: () => void
  onError?: (error: unknown) => void
  /** The shoe is coming in to land: show the copy (false when an intro restarts). */
  onCopy?: (show: boolean) => void
  /** The intro is playing (true) or the turntable has taken over (false). */
  onIntro?: (playing: boolean) => void
}

const SHOE_LENGTH = 2.5
const ENTER_SECONDS = 4.4 // whole fly-in
const SPIN_SPEED = 0.42 // turntable, rad/s
const FOV_REST = 28
const FOV_START = 31
const FLOOR_Y = -1.05
const ACCENT = '#ed2024'

const easeInOutQuad = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const smooth = (a: number, b: number, t: number) => {
  const x = THREE.MathUtils.clamp((t - a) / (b - a), 0, 1)
  return x * x * (3 - 2 * x)
}

// Intro choreography, as fractions of ENTER_SECONDS.
const MOVE_START = 0.37 // flip and spin kick off together
const FLIP_X: [number, number] = [MOVE_START, 0.86]
const ROLL: [number, number] = [MOVE_START - 0.05, 0.86] // the roll gets a short head start
const SPIN_Y: [number, number] = [MOVE_START, 1.0] // runs a bit longer to ease into the turntable
const Y_TURN = Math.PI / 2 + Math.PI * 2 // one full spin plus the quarter turn to side-on
const DRIFT_END = 0.4 // fraction of the intro spent drifting away below you
const DRIFT_SHARE = 0.045 // portion of the path covered while drifting
const LOOK_AHEAD = new THREE.Vector3(0, 0.5, -0.35)
const X_AXIS = new THREE.Vector3(1, 0, 0)
const Y_AXIS = new THREE.Vector3(0, 1, 0)

// Light bar ("glint") that slides over the upturned sole during the drift.
const GLINT: [number, number] = [0.0, 0.48]
const GLINT_PEAK = 7
const GLINT_SWEEP = 0.55
const GLINT_ANCHOR_AT = 0.16
const LOGO_ALONG = -0.14 // logo position along the shoe (−0.5 heel … +0.5 toe)

// Floor word.
const WORD = 'SECURED'
const WORD_W = 8
const WORD_D = 3.0
const WORD_PAD = 150
const WORD_OFFSET = THREE.MathUtils.degToRad(-42) // angle between the word and the shoe's length
const WORD_HOLD = 0.45
const WORD_COOL = 2.0
const RIPPLE_SECONDS = 1.5
const DUST_COUNT = 420
const MOBILE_WIDTH = 760
const MOBILE_ELEVATION = 19 // degrees above the floor, phones only

let rectLightsReady = false

export class JordanHero {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(FOV_REST, 1, 0.05, 100)
  private lookAt = new THREE.Vector3()
  private clock = new THREE.Clock()
  private frame = 0
  private disposed = false
  private visible = true
  private started = false
  private reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  private listeners = new AbortController()
  private resizeObserver: ResizeObserver
  private visibilityObserver: IntersectionObserver
  private pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
  private disposables: { dispose: () => void }[] = []

  // Scene parts
  private envRT: THREE.WebGLRenderTarget | null = null
  private key!: THREE.DirectionalLight
  private glint!: THREE.RectAreaLight
  private shadowFloor!: THREE.Mesh<THREE.PlaneGeometry, THREE.ShadowMaterial>
  private pool!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  private wordMesh!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  private wordGlow!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  private wordCanvas = document.createElement('canvas')
  private glowCanvas = document.createElement('canvas')
  private wordTex!: THREE.CanvasTexture
  private glowTex!: THREE.CanvasTexture
  private dustMat!: THREE.ShaderMaterial
  private ripple!: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>
  private shoeMats: THREE.MeshStandardMaterial[] = []
  private rig = new THREE.Group() // animated: position + orientation
  private pose = new THREE.Group() // resting hero pose

  // Tunables that depend on the (dark) theme
  private baseRoughness = 0.8
  private baseEnvIntensity = 1.5
  private baseKeyIntensity = 1.6
  private poolBaseOpacity = 0.3
  private shadowBaseOpacity = 0.6
  private wordBaseOpacity = 0.11
  private dustBaseOpacity = 0.75
  private wordBase = new THREE.Color('#f5f2ed')
  private wordRed = new THREE.Color(ACCENT)

  // Animation state
  private phase: 'waiting' | 'entering' | 'idle' = 'waiting'
  private enterT = 0
  private elapsed = 0
  private spin = 0
  private spinRamp = 0
  private copyShown = false
  private stamped = false
  private wordT = -1
  private rippleT = -1
  private wordFit = 1
  private wordAngle = 0
  private camDist = 8.2
  private path: THREE.CatmullRomCurve3 | null = null
  private qStart = new THREE.Quaternion()
  private restPos = new THREE.Vector3()
  private logoLocal = new THREE.Vector3()
  private glintAnchor = new THREE.Vector3()
  private glintAimBase = new THREE.Vector3()
  private glintAim = new THREE.Vector3()
  private lookIntro = new THREE.Vector3()
  private lookNow = new THREE.Vector3()
  private qX = new THREE.Quaternion()
  private qY = new THREE.Quaternion()
  private qRoll = new THREE.Quaternion()
  private idleEuler = new THREE.Euler()

  // Drag to spin
  private dragging = false
  private lastX = 0
  private spinVel = 0
  private userSpin = 0

  // Adaptive resolution
  private perfFrames = 0
  private perfTime = 0
  private perfSkip = 30

  constructor(private container: HTMLElement, private options: JordanHeroOptions = {}) {
    if (!rectLightsReady) {
      RectAreaLightUniformsLib.init()
      rectLightsReady = true
    }
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(this.pixelRatio)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    const canvas = this.renderer.domElement
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab'
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', '3D Air Jordan 1 flying in and turning')
    container.appendChild(canvas)

    this.buildScene()
    this.bindPointer(canvas)

    this.resizeObserver = new ResizeObserver(() => {
      this.resize()
      if (this.phase === 'entering') this.buildFlight()
    })
    this.resizeObserver.observe(container)
    this.visibilityObserver = new IntersectionObserver(([entry]) => {
      this.visible = !!entry?.isIntersecting
    })
    this.visibilityObserver.observe(container)
    this.resize()
    void this.boot()
  }

  /** Play the fly-in again. */
  replay() {
    if (this.phase === 'waiting') return
    this.startEntry()
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.frame)
    this.listeners.abort()
    this.resizeObserver.disconnect()
    this.visibilityObserver.disconnect()
    for (const d of this.disposables) d.dispose()
    for (const m of this.shoeMats) m.dispose()
    this.envRT?.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }

  // ---------- Setup ----------

  private track<T extends { dispose: () => void }>(thing: T): T {
    this.disposables.push(thing)
    return thing
  }

  private buildScene() {
    const { scene } = this

    // A dark "studio" of white emissive panels, reflected in the shoe.
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    const envScene = new THREE.Scene()
    const panels: THREE.Mesh[] = []
    const panel = (w: number, h: number, x: number, y: number, z: number, strength: number) => {
      const geometry = new THREE.PlaneGeometry(w, h)
      const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false })
      material.color.set('#ffffff').multiplyScalar(strength)
      const m = new THREE.Mesh(geometry, material)
      m.position.set(x, y, z)
      m.lookAt(0, 0, 0)
      envScene.add(m)
      panels.push(m)
    }
    panel(6, 3, 0, 6, 1, 2.4) // key
    panel(4, 6, 0, 1, 7, 0.5) // fill
    panel(1.6, 9, -6, 0.5, -1, 3) // left accent
    panel(1.2, 9, 6, 0.5, -2.5, 2.5) // right accent
    panel(10, 10, 0, -4, 0, 0.2) // floor
    envScene.background = new THREE.Color('#030303')
    this.envRT = pmrem.fromScene(envScene, 0.035)
    scene.environment = this.envRT.texture
    for (const m of panels) {
      m.geometry.dispose()
      ;(m.material as THREE.Material).dispose()
    }
    pmrem.dispose()

    // White key light for the shadow.
    const key = new THREE.DirectionalLight('#ffffff', this.baseKeyIntensity)
    key.position.set(2.5, 6, 3)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 15 })
    key.shadow.radius = 6
    key.shadow.bias = -0.0005
    scene.add(key)
    this.key = key

    // Soft white strip light that slides over the sole during the drift.
    this.glint = new THREE.RectAreaLight('#ffffff', 0, 0.28, 3.2)
    scene.add(this.glint)

    // Floor: transparent shadow catcher plus a soft pool of light.
    this.shadowFloor = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(20, 20)),
      this.track(new THREE.ShadowMaterial({ opacity: 0.5 })),
    )
    this.shadowFloor.material.depthWrite = false
    this.shadowFloor.renderOrder = 1
    this.shadowFloor.rotation.x = -Math.PI / 2
    this.shadowFloor.position.y = FLOOR_Y
    this.shadowFloor.receiveShadow = true
    scene.add(this.shadowFloor)

    const poolCanvas = document.createElement('canvas')
    poolCanvas.width = poolCanvas.height = 256
    const g = poolCanvas.getContext('2d')!
    const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    grd.addColorStop(0, 'rgba(255,255,255,1)')
    grd.addColorStop(0.45, 'rgba(255,255,255,0.35)')
    grd.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, 256, 256)
    this.pool = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(6, 3.2)),
      this.track(new THREE.MeshBasicMaterial({
        map: this.track(new THREE.CanvasTexture(poolCanvas)),
        color: '#ffffff',
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.5,
      })),
    )
    this.pool.rotation.x = -Math.PI / 2
    this.pool.position.y = FLOOR_Y + 0.002
    scene.add(this.pool)

    // The brand name, painted on the floor and turning with the shoe.
    this.wordCanvas.width = this.glowCanvas.width = 2048
    this.wordCanvas.height = this.glowCanvas.height = 512
    this.wordTex = this.track(new THREE.CanvasTexture(this.wordCanvas))
    this.glowTex = this.track(new THREE.CanvasTexture(this.glowCanvas))
    this.wordTex.anisotropy = this.glowTex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy())
    this.drawWord()
    document.fonts?.load('900 300px Montserrat').then(() => this.drawWord()).catch(() => {})
    const floorText = (tex: THREE.Texture, y: number, order: number) => {
      const m = new THREE.Mesh(
        this.track(new THREE.PlaneGeometry(WORD_W, WORD_D)),
        this.track(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, toneMapped: false })),
      )
      m.rotation.x = -Math.PI / 2
      m.position.set(0, y, 0)
      m.renderOrder = order
      scene.add(m)
      return m
    }
    this.wordMesh = floorText(this.wordTex, FLOOR_Y + 0.001, -2)
    this.wordGlow = floorText(this.glowTex, FLOOR_Y + 0.0015, -1)
    this.wordGlow.material.blending = THREE.AdditiveBlending

    // Dust: slow motes drifting in the light behind the shoe, animated in the shader.
    const dustGeo = this.track(new THREE.BufferGeometry())
    const pos = new Float32Array(DUST_COUNT * 3)
    const seed = new Float32Array(DUST_COUNT)
    for (let i = 0; i < DUST_COUNT; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 15
      pos[i * 3 + 1] = Math.random()
      pos[i * 3 + 2] = -0.8 - Math.random() * 7.5
      seed[i] = Math.random()
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    dustGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    this.dustMat = this.track(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uScale: { value: 1000 },
        uColor: { value: new THREE.Color('#f5f2ed') },
        uLitColor: { value: new THREE.Color('#ff9a8a') },
        uGlow: { value: new THREE.Vector2(0.12, 0.16) },
      },
      vertexShader: /* glsl */ `
        attribute float aSeed; uniform float uTime, uScale; uniform vec2 uGlow; varying float vA; varying float vLit;
        void main() {
          vec3 p = position;
          p.y = mod(p.y + uTime * (0.006 + 0.012 * aSeed), 1.0) * 5.2 - 1.0;
          p.x += sin(uTime * 0.13 + aSeed * 41.0) * 0.35;
          p.z += cos(uTime * 0.09 + aSeed * 17.0) * 0.25;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = max((0.009 + 0.022 * fract(aSeed * 7.3)) * uScale / -mv.z, 1.2);
          float tw = 0.45 + 0.55 * sin(uTime * (0.3 + aSeed) + aSeed * 90.0);
          float edge = smoothstep(0.0, 0.12, fract(p.y / 5.2 + 1.0 / 5.2));
          vec2 ndc = gl_Position.xy / gl_Position.w;
          vLit = smoothstep(0.8, 0.0, length((ndc - uGlow) / vec2(1.04, 0.92)));
          vA = tw * (0.35 + 0.65 * fract(aSeed * 3.7)) * edge * (1.0 + 2.2 * vLit);
          gl_PointSize *= 1.0 + 0.35 * vLit;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor, uLitColor; uniform float uOpacity; varying float vA; varying float vLit;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = smoothstep(1.0, 0.0, d); a *= a;
          gl_FragColor = vec4(mix(uColor, uLitColor, 0.6 * vLit), min(a * vA * uOpacity, 1.0));
        }`,
    }))
    const dust = new THREE.Points(dustGeo, this.dustMat)
    dust.frustumCulled = false
    dust.renderOrder = -3
    scene.add(dust)

    // Landing ripple: one red ring that rolls outward across the floor.
    this.ripple = new THREE.Mesh(
      this.track(new THREE.RingGeometry(0.985, 1, 128)),
      this.track(new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, depthWrite: false, opacity: 0, side: THREE.DoubleSide })),
    )
    this.ripple.rotation.x = -Math.PI / 2
    this.ripple.position.y = FLOOR_Y + 0.006
    this.ripple.visible = false
    scene.add(this.ripple)

    this.pose.rotation.set(0.08, 0, 0.12)
    this.rig.add(this.pose)
    this.rig.visible = false
    scene.add(this.rig)
  }

  private drawWord() {
    for (const [c, blur] of [[this.wordCanvas, 0], [this.glowCanvas, 46]] as const) {
      const g = c.getContext('2d')
      if (!g) continue
      g.clearRect(0, 0, c.width, c.height)
      g.font = '900 300px Montserrat, "Arial Black", sans-serif'
      g.textAlign = 'center'
      g.textBaseline = 'alphabetic'
      // Both layers share placement and size, so the glow sits exactly on the letters.
      const m = g.measureText(WORD)
      const scale = Math.min((c.width - WORD_PAD * 2) / m.width, 1.6)
      g.save()
      g.translate(c.width / 2, c.height / 2 + 108 * scale)
      g.scale(scale, scale)
      g.fillStyle = '#fff'
      if (blur) {
        g.shadowColor = '#fff'
        g.shadowBlur = blur
        g.fillText(WORD, 0, 0)
      }
      g.fillText(WORD, 0, 0)
      g.restore()
    }
    this.wordTex.needsUpdate = this.glowTex.needsUpdate = true
  }

  private async boot() {
    try {
      const { template, height } = await loadJordanAssets()
      if (this.disposed) return
      const shoe = template.clone()
      // Own materials, so the glint can make the sole glossier without touching other views.
      const cache = new Map<THREE.Material, THREE.MeshStandardMaterial>()
      shoe.traverse((child) => {
        const mesh = child as THREE.Mesh
        if (!mesh.isMesh) return
        const src = mesh.material as THREE.MeshStandardMaterial
        let m = cache.get(src)
        if (!m) {
          m = src.clone()
          m.roughness = this.baseRoughness
          m.envMapIntensity = this.baseEnvIntensity
          cache.set(src, m)
          this.shoeMats.push(m)
        }
        mesh.material = m
      })
      // The template sits on y = 0; the demo's rig turns around the shoe's middle.
      const k = SHOE_LENGTH / MODEL_LENGTH
      shoe.scale.multiplyScalar(k)
      shoe.position.y = -(height * k) / 2
      this.pose.add(shoe)
      // The logo sits mid-outsole: a little behind center, on the bottom face.
      this.logoLocal.set(LOGO_ALONG * SHOE_LENGTH, -0.5 * height * k, 0)

      this.rig.visible = true
      this.startEntry()
      this.update(0)
      // Warm up behind the loader: compile every shader variant now so nothing
      // compiles mid-animation (that's what causes a visible hitch).
      this.ripple.visible = true
      this.glint.visible = false
      this.renderer.compile(this.scene, this.camera)
      this.glint.visible = true
      this.renderer.compile(this.scene, this.camera)
      this.renderer.render(this.scene, this.camera)
      this.ripple.visible = false
      await new Promise(resolve => requestAnimationFrame(resolve))
      if (this.disposed) return
      this.options.onReady?.()
      this.clock.start()
      this.started = true
      this.tick()
    }
    catch (error) {
      if (!this.disposed) this.options.onError?.(error)
    }
  }

  private bindPointer(canvas: HTMLCanvasElement) {
    const { signal } = this.listeners
    canvas.addEventListener('pointerdown', (e) => {
      if (this.phase !== 'idle') return
      this.dragging = true
      this.lastX = e.clientX
      canvas.style.cursor = 'grabbing'
      canvas.setPointerCapture(e.pointerId)
    }, { signal })
    canvas.addEventListener('pointermove', (e) => {
      if (!this.dragging) return
      const dx = e.clientX - this.lastX
      this.lastX = e.clientX
      this.spinVel = dx * 0.012
      this.userSpin += this.spinVel
    }, { signal })
    const end = () => {
      this.dragging = false
      canvas.style.cursor = 'grab'
    }
    canvas.addEventListener('pointerup', end, { signal })
    canvas.addEventListener('pointercancel', end, { signal })
  }

  // ---------- Layout ----------

  private resize() {
    const w = this.container.clientWidth || 1
    const h = this.container.clientHeight || 1
    const mobile = w < MOBILE_WIDTH
    const { camera } = this
    this.renderer.setSize(w, h, false)
    camera.aspect = w / h
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV_REST / 2))
    const fitDist = (SHOE_LENGTH * 0.72) / (tanHalf * camera.aspect)
    this.camDist = Math.max(8.2, fitDist)
    if (mobile) {
      // Phones sit far back to fit the shoe; look down a bit more so the floor word reads.
      const elev = THREE.MathUtils.degToRad(MOBILE_ELEVATION)
      camera.position.set(0, FLOOR_Y + this.camDist * Math.sin(elev), this.camDist * Math.cos(elev))
    }
    else {
      camera.position.set(0, 0.9, this.camDist)
    }
    // Aim a little below and left of the shoe, so it sits clear of the copy.
    this.lookAt.set(mobile ? 0 : -0.55, mobile ? -0.55 : -0.5, 0)
    if (this.phase !== 'entering') camera.lookAt(this.lookAt)
    camera.updateProjectionMatrix()
    // Size the floor word to fit across the view, up to WORD_W.
    const half = this.camDist * tanHalf * camera.aspect
    this.wordFit = Math.min(WORD_W, (half - Math.abs(this.lookAt.x)) * 2 * 0.94) / WORD_W * (2048 - 80) / (2048 - WORD_PAD * 2)
    this.dustMat.uniforms.uScale!.value = (h * this.pixelRatio) / (2 * tanHalf)
  }

  // ---------- Fly-in ----------

  private buildFlight() {
    const cam = this.camera.position
    // Flat and upside down below the camera, sole up, heel under your feet,
    // its length running away toward the horizon.
    const under = new THREE.Vector3(0, cam.y - 1.4, cam.z - 0.85)
    const away = new THREE.Vector3(0, cam.y - 1.36, cam.z - 1.15)
    const lift = new THREE.Vector3(0, 0.25, (cam.z - 3.3) * 0.5)
    this.path = new THREE.CatmullRomCurve3([under, away, lift, this.restPos.clone()], false, 'centripetal')
    // Defined as the inverse of the moves to come, so it lands exactly in the resting pose.
    this.qStart.copy(new THREE.Quaternion().setFromAxisAngle(X_AXIS, -Math.PI))
      .multiply(new THREE.Quaternion().setFromAxisAngle(Y_AXIS, -Math.PI / 2))
    this.anchorGlint()
  }

  /** Hang the light bar where the logo will reflect it partway through the drift. */
  private anchorGlint() {
    const { rig, pose } = this
    const savedPos = rig.position.clone()
    const savedQ = rig.quaternion.clone()
    rig.position.copy(this.path!.getPointAt(this.pathProgress(GLINT_ANCHOR_AT)))
    rig.quaternion.copy(this.qStart)
    rig.updateMatrixWorld(true)
    const logoWorld = this.logoLocal.clone()
    pose.localToWorld(logoWorld)
    const mirrorDir = logoWorld.clone().sub(this.camera.position).normalize()
    mirrorDir.y = Math.abs(mirrorDir.y) // reflect off the upward-facing sole
    this.glintAnchor.copy(logoWorld).addScaledVector(mirrorDir, 1.4)
    this.glintAimBase.copy(logoWorld)
    rig.position.copy(savedPos)
    rig.quaternion.copy(savedQ)
    rig.updateMatrixWorld(true)
  }

  /** Intro yaw: the turntable's steady spin underneath, plus a flourish that eases in and out. */
  private yawAt(p: number) {
    const [a, b] = SPIN_Y
    if (p <= a) return 0
    const q = Math.min((p - a) / (b - a), 1)
    const steady = SPIN_SPEED * (b - a) * ENTER_SECONDS
    const extra = Y_TURN - steady
    const s = q * q * q * (q * (q * 6 - 15) + 10) // smootherstep
    const h = q * q * (3 - 3 * q + q * q) // starts from rest, ends at turntable speed
    return steady * h + extra * s
  }

  /** Slow, steady drift first, then a smooth acceleration that eases into the resting spot. */
  private pathProgress(p: number) {
    if (p < DRIFT_END) return DRIFT_SHARE * (p / DRIFT_END)
    const q = (p - DRIFT_END) / (1 - DRIFT_END)
    const v0 = (DRIFT_SHARE / DRIFT_END) * (1 - DRIFT_END) / (1 - DRIFT_SHARE)
    const g = v0 * (q * q * q - 2 * q * q + q) + (-2 * q * q * q + 3 * q * q)
    return DRIFT_SHARE + (1 - DRIFT_SHARE) * g
  }

  private startEntry() {
    this.buildFlight()
    this.phase = 'entering'
    this.enterT = this.reduceMotion ? ENTER_SECONDS : 0
    this.spin = 0
    this.spinRamp = 0
    this.userSpin = 0
    this.spinVel = 0
    this.copyShown = false
    this.stamped = false
    this.wordT = -1
    this.rippleT = -1
    this.ripple.visible = false
    this.options.onCopy?.(false)
    this.options.onIntro?.(true)
  }

  private showCopy() {
    this.copyShown = true
    this.options.onCopy?.(true)
  }

  private stampWord() {
    this.stamped = true
    this.wordT = this.reduceMotion ? WORD_HOLD + WORD_COOL : 0
    if (!this.reduceMotion) {
      this.rippleT = 0
      this.ripple.visible = true
    }
  }

  // ---------- Loop ----------

  private update(dt: number) {
    this.elapsed += dt
    const T = this.elapsed
    const { rig, camera, glint } = this

    if (!this.dragging) {
      this.spinVel *= 0.04 ** dt
      this.userSpin += this.spinVel
    }
    const bob = Math.sin(T * 1.6) * 0.06
    let roughness = this.baseRoughness

    if (this.phase === 'entering' && this.path) {
      this.enterT += dt
      const p = Math.min(this.enterT / ENTER_SECONDS, 1)
      rig.position.copy(this.path.getPointAt(this.pathProgress(p)))
      rig.position.y += bob * smooth(0.75, 1, p)
      // Flat and sole-up while drifting; then it rolls, flips and spins all at once.
      const fx = easeInOutCubic(smooth(FLIP_X[0], FLIP_X[1], p))
      this.qX.setFromAxisAngle(X_AXIS, Math.PI * fx)
      this.qY.setFromAxisAngle(Y_AXIS, this.yawAt(p))
      const fr = easeInOutQuad(THREE.MathUtils.clamp((p - ROLL[0]) / (ROLL[1] - ROLL[0]), 0, 1))
      this.qRoll.setFromAxisAngle(X_AXIS, Math.PI * 2 * fr)
      rig.quaternion.copy(this.qY).multiply(this.qX).multiply(this.qStart).multiply(this.qRoll)
      // Camera: start looking down over the "landscape", tilt up to the hero framing.
      const c = easeInOutCubic(smooth(0.36, 0.88, p))
      this.lookIntro.copy(rig.position).add(LOOK_AHEAD)
      this.lookNow.lerpVectors(this.lookIntro, this.lookAt, c)
      camera.lookAt(this.lookNow)
      camera.fov = THREE.MathUtils.lerp(FOV_START, FOV_REST, c)
      camera.updateProjectionMatrix()
      // Light bar: fixed in the room, sliding slowly sideways over the logo.
      const g = THREE.MathUtils.clamp((p - GLINT[0]) / (GLINT[1] - GLINT[0]), 0, 1)
      const env = smooth(0, 0.3, g) * (1 - smooth(0.77, 1, g))
      glint.intensity = GLINT_PEAK * env
      glint.visible = glint.intensity > 0.001
      // The sole picks up a satin sheen while the bar passes, so the stripe reads on the matte finish.
      roughness = THREE.MathUtils.lerp(this.baseRoughness, 0.42, Math.min(1, env * 1.6))
      const sweep = GLINT_SWEEP * (1 - 2 * g)
      glint.position.copy(this.glintAnchor).x += sweep
      this.glintAim.copy(this.glintAimBase)
      this.glintAim.x += sweep
      glint.lookAt(this.glintAim)

      this.wordAngle = this.yawAt(p) - Y_TURN
      if (!this.copyShown && p > 0.7) this.showCopy()
      if (!this.stamped && p > 0.9) this.stampWord()
      if (p >= 1) {
        this.phase = 'idle'
        glint.intensity = 0
        glint.visible = false
        roughness = this.baseRoughness
        this.spin = 0
        this.spinRamp = 1
        camera.fov = FOV_REST
        camera.lookAt(this.lookAt)
        camera.updateProjectionMatrix()
        this.options.onIntro?.(false)
      }
    }
    else if (this.phase === 'idle') {
      this.spinRamp = Math.min(1, this.spinRamp + dt / 1.2)
      this.spin += dt * SPIN_SPEED * this.spinRamp * this.spinRamp
      rig.position.set(0, bob, 0)
      this.idleEuler.set(0, this.spin + this.userSpin, 0)
      this.wordAngle = this.spin + this.userSpin
      rig.quaternion.setFromEuler(this.idleEuler)
    }

    for (const m of this.shoeMats) m.roughness = roughness

    // Shadow, pool and dust fade in as the shoe nears its spot.
    const near = 1 - THREE.MathUtils.clamp(rig.position.distanceTo(this.restPos) / 3, 0, 1)
    this.pool.material.opacity = this.poolBaseOpacity * near
    this.shadowFloor.material.opacity = this.shadowBaseOpacity * near * near
    this.pool.position.x = rig.position.x
    this.pool.scale.setScalar(THREE.MathUtils.lerp(0.4, 1.3, near))
    this.dustMat.uniforms.uTime!.value = T
    this.dustMat.uniforms.uOpacity!.value = this.dustBaseOpacity * near * near

    if (this.wordT >= 0) {
      this.wordT += dt
      const k = smooth(WORD_HOLD, WORD_HOLD + WORD_COOL, this.wordT) // 0 = red hot, 1 = cooled
      const hit = Math.min(this.wordT / 0.22, 1)
      const punch = 1 + 0.1 * (1 - hit) ** 3
      this.wordMesh.material.color.lerpColors(this.wordRed, this.wordBase, k)
      this.wordMesh.material.opacity = hit * THREE.MathUtils.lerp(1, this.wordBaseOpacity, k)
      this.wordGlow.material.color.copy(this.wordRed)
      this.wordGlow.material.opacity = hit * 0.7 * (1 - k)
      this.wordMesh.scale.setScalar(this.wordFit * punch)
      this.wordGlow.scale.setScalar(this.wordFit * punch)
      this.wordMesh.rotation.z = this.wordGlow.rotation.z = this.wordAngle + WORD_OFFSET
    }
    else {
      this.wordMesh.material.opacity = 0
      this.wordGlow.material.opacity = 0
    }

    if (this.rippleT >= 0) {
      this.rippleT += dt
      const r = Math.min(this.rippleT / RIPPLE_SECONDS, 1)
      const e = 1 - (1 - r) ** 3
      this.ripple.scale.setScalar(THREE.MathUtils.lerp(1.3, 4.4, e))
      this.ripple.material.opacity = 0.9 * (1 - r) * (1 - r)
      if (r >= 1) {
        this.rippleT = -1
        this.ripple.visible = false
      }
    }
  }

  /** Lower the resolution (never raise it) if frames average slower than ~48 fps. */
  private monitor(raw: number) {
    if (document.hidden || raw > 0.25) {
      this.perfFrames = this.perfTime = 0
      return
    }
    if (this.perfSkip > 0) {
      this.perfSkip--
      return
    }
    this.perfFrames++
    this.perfTime += raw
    if (this.perfFrames < 40) return
    const avg = this.perfTime / this.perfFrames
    this.perfFrames = this.perfTime = 0
    if (avg > 1 / 48 && this.pixelRatio > 1) {
      this.pixelRatio = Math.max(1, this.pixelRatio * 0.8)
      this.renderer.setPixelRatio(this.pixelRatio)
      this.resize()
      this.perfSkip = 20
    }
  }

  private tick = () => {
    if (this.disposed) return
    this.frame = requestAnimationFrame(this.tick)
    const raw = this.clock.getDelta()
    // Hold the animation while the hero is scrolled away or the tab is hidden.
    if (!this.started || !this.visible || document.hidden) return
    this.monitor(raw)
    this.update(Math.min(raw, 1 / 30))
    this.renderer.render(this.scene, this.camera)
  }
}
