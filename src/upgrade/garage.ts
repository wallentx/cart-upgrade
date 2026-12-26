import * as T from 'three/webgpu'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createHardware } from './hardware.ts'
import { products, buildPrice, dollars } from './catalog.ts'
import type { Pack } from './scenario.ts'
import './garage.css'

const el = (id: string) => document.getElementById(id)!
const icons = [
  'M4 7h11v10H4zM15 10h4v4h-4M4 9H2v6h2M8 10v4m3-4v4m8-2h3',
  'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
  'M3 7h18v12H3zM6 4h3m6 0h3M6 13h4m4 0h4m-2-2v4',
  'M4 6h16v14H4zM12 6v14M6 3h2m8 0h2M6.5 12h3m5 0h3m-1.5-1.5v3',
]
function showcase(environment: T.Texture | null, shadow: T.CanvasTexture) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(27, 1, 0.01, 25)
  scene.environment = environment
  scene.environmentIntensity = 1.6
  const key = new T.DirectionalLight(0xe3efff, 3.65),
    rim = new T.DirectionalLight(0xff3754, 5.7)
  key.position.set(2, 5, 3)
  rim.position.set(-3, 1, -3)
  scene.add(key, rim, new T.HemisphereLight(0xeff5ff, 0x8d94bd, 1.5))
  const base = new T.Group()
  const deck = new T.Mesh(
    new T.CylinderGeometry(0.64, 0.687, 0.074, 96),
    new T.MeshStandardMaterial({ color: 0x1a1f2a, roughness: 0.52, metalness: 0.37 }),
  )
  deck.position.y = -0.045
  base.add(deck)
  for (const [radius, color, span, angle] of [
    [0.65, 0xff334b, Math.PI * 2, 0],
    [0.575, 0x5a6275, Math.PI * 2, 0],
    [0.55, 0xff3548, 1.27, 0.47],
    [0.55, 0xff3548, 1.27, 3.61],
  ]) {
    const ring = new T.Mesh(
      new T.TorusGeometry(radius, radius > 0.6 ? 0.006 : 0.0026, 8, 144, span),
      new T.MeshBasicMaterial({ color, toneMapped: false }),
    )
    ring.rotation.set(-Math.PI / 2, 0, angle)
    ring.position.y = radius > 0.6 ? -0.032 : -0.005
    base.add(ring)
  }
  const contact = new T.Mesh(
    new T.PlaneGeometry(1.2, 0.83),
    new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }),
  )
  contact.rotation.x = -Math.PI / 2
  base.add(contact)
  const hardware = createHardware()
  const choices = [
    hardware.gears,
    [hardware.board, hardware.remote],
    [hardware.packs['80042'], hardware.chargers['80042']],
    [hardware.packs['13882'], hardware.chargers['13882']],
  ]
  const group = new T.Group()
  scene.add(group, base)
  function choose(index: number) {
    group.clear()
    group.position.set(0, 0, 0)
    group.scale.setScalar(1)
    group.updateMatrixWorld(true)
    const pair = choices[index]
    const offset = [0.142, 0.08, 0.114, 0.105][index]
    pair.forEach((item, i) => {
      item.position.set((i ? 1 : -1) * offset, 0, 0)
      item.rotation.set(0, index === 0 ? -1.4 : i ? -0.22 : 0.13, 0)
      const bounds = new T.Box3().setFromObject(item, true)
      item.position.y -= bounds.min.y
      group.add(item)
    })
    const box = new T.Box3().setFromObject(group, true)
    const scale = 1.12 / box.getSize(new T.Vector3()).x
    const center = box.getCenter(new T.Vector3())
    group.scale.setScalar(scale)
    group.position.set(-center.x * scale, 0.019, -center.z * scale)
    return center.y * scale
  }
  return { scene, camera, choose }
}

export function createGarage(
  renderer: T.WebGPURenderer,
  environment: T.Texture | null,
  shadow: T.CanvasTexture,
  updatePack: (pack: Pack) => void,
) {
  const page = el('garage'),
    stage = el('garage-stage'),
    list = el('parts-list')
  const quote = el('motor-price') as HTMLInputElement
  const quantity = el('quantity') as HTMLSelectElement
  quote.placeholder = (products[0].price / 100).toFixed(2)
  let order = { kits: 1, quote: null as number | null }
  let view: ReturnType<typeof showcase> | undefined, controls: OrbitControls | undefined
  let active = false,
    selected = 0,
    pack: Pack = '80042',
    last = 0,
    dirty = true
  let spin = !matchMedia('(prefers-reduced-motion: reduce)').matches
  const rows = products.map((p, i) => {
    const row = document.createElement('div')
    row.className = 'part-row'
    const action = document.createElement('button')
    action.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
      icons[i] +
      '"/></svg><span><strong>' +
      p.short +
      '</strong><small>' +
      p.id +
      '</small></span><b></b>'
    action.onclick = () => {
      if (p.id === '80042' || p.id === '13882') {
        pack = p.id
        updatePack(pack)
      }
      focus(i)
    }
    const link = document.createElement('a')
    link.href = p.url
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    link.title = 'Open ' + p.title + ' at Magic Cars'
    link.ariaLabel = link.title
    link.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M10 14 20 4M10 5H4v15h15v-6"/></svg>'
    row.append(action, link)
    list.append(row)
    return action
  })
  function total() {
    const entered = quote.valueAsNumber
    const unit =
      Number.isFinite(entered) && entered > 0 && entered <= 99999 ? Math.round(entered * 100) : null
    // The catalog quote already covers two motors. Only a custom quote can be per motor.
    if (unit === null) quantity.value = '1'
    quantity.disabled = unit === null
    const kits = Number(quantity.value)
    order = { kits, quote: unit }
    const price = buildPrice(pack, kits, unit)
    el('subtotal').textContent = dollars(price)
    el('price-note').textContent =
      (unit ? 'Custom motor quote. ' : 'Quoted motor price. ') +
      'Magic Cars · Dec 25, 2026. Excludes tax, shipping and extra hardware.'
    ;(el('watch') as HTMLAnchorElement).href =
      location.protocol === 'file:' ? '#film' : '?upgrade=1&pack=' + pack
    rows.forEach((row, i) => {
      const p = products[i]
      row.parentElement!.classList.toggle('looking', selected === i)
      row.setAttribute('aria-pressed', String(selected === i))
      const installed = i < 2 || p.id === pack
      row.querySelector('small')!.textContent =
        '#' +
        p.id +
        '  ·  ' +
        (i === 0 ? (kits === 1 ? '1 pair' : '2 singles') : installed ? 'In build' : 'Alternative')
      const cost = i === 0 ? (unit ?? p.price) : p.price
      row.querySelector('b')!.textContent =
        dollars(cost) + (i === 0 ? (kits === 1 ? ' / pair' : ' each') : '')
    })
  }
  function focus(i: number) {
    selected = i
    const p = products[i]
    el('part-title').textContent = p.title
    el('part-type').textContent = p.category
    el('part-purpose').textContent = p.purpose
    el('part-note').textContent = p.note
    el('kit-count').hidden = i !== 0
    el('part-stats').replaceChildren(
      ...p.specs.map((text) => {
        const span = document.createElement('span')
        span.textContent = text
        return span
      }),
    )
    total()
    const y = view!.choose(i)
    const c = controls!
    c.target.set(0, y - 0.012, 0)
    c.object.position.set(0.52, y + 1.02, 2.16)
    c.update()
    dirty = true
  }
  function setSpin(value: boolean) {
    spin = value
    el('turn').setAttribute('aria-pressed', String(value))
    if (controls) controls.autoRotate = value
    dirty = true
  }
  el('turn').onclick = () => setSpin(!spin)
  quantity.onchange = total
  quote.oninput = total
  const resize = new ResizeObserver(() => {
    dirty = true
  })
  resize.observe(stage)
  function draw(now: number) {
    if (!active || !view || !controls) return
    controls.update(Math.min((now - last) / 1000, 0.08))
    last = now
    if (!dirty) return
    dirty = false
    const { camera, scene } = view
    const r = stage.getBoundingClientRect()
    const w = innerWidth,
      h = innerHeight
    const area = Math.min(r.width * 0.715, Math.max(140, r.height - 135) * 1.64)
    const framing = area / 1.43
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(h / (2 * 2.45 * framing)))
    camera.setViewOffset(w, h, w / 2 - r.left - r.width / 2, h / 2 - r.top - r.height / 2 - 30, w, h)
    renderer.render(scene, camera)
  }
  return {
    get active() {
      return active
    },
    get order() {
      return order
    },
    get pack() {
      return pack
    },
    open(option: Pack) {
      active = true
      pack = option
      document.body.classList.add('in-garage')
      page.hidden = false
      if (!view) {
        view = showcase(environment, shadow)
        controls = new OrbitControls(view.camera, stage)
        controls.minDistance = 1.4
        controls.maxDistance = 4
        controls.maxPolarAngle = 1.52
        controls.enablePan = false
        controls.autoRotateSpeed = 1.21
        controls.addEventListener('change', () => (dirty = true))
        controls.addEventListener('start', () => setSpin(false))
      }
      controls!.enabled = true
      focus(selected > 1 ? (pack === '13882' ? 3 : 2) : selected)
      setSpin(spin)
      last = performance.now()
      draw(last)
    },
    close() {
      active = false
      page.hidden = true
      if (controls) controls.enabled = false
      document.body.classList.remove('in-garage')
    },
    draw,
  }
}
