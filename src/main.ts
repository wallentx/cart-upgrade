import { loadDriverTextures } from './driver/textures.ts'
import { createDrive } from './world/drive.ts'
import { fitDistance, inspectionDistance, workshopDolly, workshopFov } from './world/workshopCamera.ts'
import { createWorkshop } from './world/workshop.ts'
import { createGarage } from './upgrade/garage.ts'
import type { Pack } from './upgrade/scenario.ts'
import { createPlayer } from './upgrade/player.ts'
import './viewer.css'
import * as T from 'three/webgpu'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createRideOnModel } from './model.ts'
import { createDiagram } from './diagram.ts'
import { exportTruck } from './export.ts'
import { Part } from './geometry.ts'

type Mode = 'model' | 'components' | 'wire'
const el = (id: string) => document.getElementById(id)!
const buttons = (key: string) => [...document.querySelectorAll<HTMLButtonElement>('button[data-' + key + ']')]
const setPressed = (element: HTMLElement, active: boolean) =>
  element.setAttribute('aria-pressed', String(active))
const slider = el('explode') as HTMLInputElement
const stage = el('stage')
async function init() {
  const renderer = new T.WebGPURenderer({
    antialias: true,
    alpha: true,
    forceWebGL: new URLSearchParams(location.search).get('renderer') === 'webgl',
  })
  const [portrait] = await Promise.all([loadDriverTextures(), renderer.init()])
  const backend = 'isWebGPUBackend' in renderer.backend ? 'WebGPU' : 'WebGL 2'
  document.documentElement.dataset.renderer = backend
  el('backend').textContent = backend
  const canvas = renderer.domElement
  stage.appendChild(canvas)
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 0.88
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap

  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(26, 1, 0.055, 30)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = 0.11
  controls.maxPolarAngle = Math.PI * 0.97
  controls.minDistance = 0.53
  controls.cursor.set(0, 0.32, 0)
  controls.maxTargetRadius = 0.8
  const constrain = workshopDolly(camera, controls.target)
  controls.autoRotateSpeed = 1.36
  const model = createRideOnModel()
  const workshop = createWorkshop()
  scene.add(model.root, workshop.room)
  const environment = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(environment, 0.04).texture
  environment.dispose()
  pmrem.dispose()
  scene.environmentIntensity = 0.65
  const sun = new T.DirectionalLight(0xfff4ed, 2.18)
  sun.position.set(-2.35, 6, 3.1)
  sun.castShadow = true
  sun.shadow.autoUpdate = false
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, { left: -1.15, right: 1.15, top: 1.15, bottom: -1.15, near: 4, far: 10 })
  sun.shadow.normalBias = 0.0025
  sun.shadow.bias = -0.00022
  sun.shadow.radius = 3
  const rim = new T.DirectionalLight(0xe2eeff, 1.4)
  rim.position.set(3, 2, -4)
  scene.add(sun, rim, new T.HemisphereLight(0xffffff, 0xa5a1ac, 0.74))
  // Contact shadows stay anchored to each wheel during assembly inspection.
  const tex = document.createElement('canvas')
  tex.width = tex.height = 128
  const ctx = tex.getContext('2d')!,
    gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, '#191421ee')
  gradient.addColorStop(0.42, '#1914218a')
  gradient.addColorStop(1, '#19142100')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  const shadowMap = new T.CanvasTexture(tex)
  shadowMap.colorSpace = T.SRGBColorSpace
  const contacts = [null, ...model.wheels].map((wheel) => {
    const shadow = new T.Mesh(
      new T.PlaneGeometry(wheel ? 0.25 : 1.18, wheel ? 0.32 : 1.63),
      new T.MeshBasicMaterial({
        map: shadowMap,
        transparent: true,
        depthWrite: false,
        opacity: wheel ? 0.67 : 0.37,
      }),
    )
    shadow.rotation.x = -Math.PI / 2
    shadow.position.y = -0.002
    scene.add(shadow)
    return { shadow, wheel }
  })
  const diagram = createDiagram(renderer)
  const original = new Map<T.Mesh, T.Material>()
  const systems: Record<string, number> = {
    Power: 0xf0422a,
    Drive: 0x1271d5,
    Frame: 0x36526e,
    Interior: 0xe69d24,
  }
  const finish = new Map<string, T.MeshStandardMaterial>()
  const faint = new T.MeshStandardMaterial({
    color: 0x7594af,
    transparent: true,
    opacity: 0.105,
    depthWrite: false,
    roughness: 0.36,
  })
  const ghost = new T.MeshStandardMaterial({
    color: 0x637991,
    transparent: true,
    opacity: 0.033,
    depthWrite: false,
  })
  const highlight = new T.MeshStandardMaterial({ color: 0xffad26, emissive: 0x633106, roughness: 0.44 })
  for (const p of model.parts)
    for (const m of p.children as T.Mesh[]) {
      original.set(m, m.material as T.Material)
      const system = p.userData.system,
        mat = m.material as T.MeshStandardMaterial
      if (systems[system]) {
        const id = system + mat.name
        finish.set(
          id,
          new T.MeshStandardMaterial({
            color: new T.Color(systems[system]).multiplyScalar(
              mat.name === 'Recess' ? 0.3 : mat.name === 'Axle steel' ? 1.35 : mat.name === 'Seat' ? 0.6 : 1,
            ),
            roughness: 0.44,
            metalness: 0.16,
          }),
        )
      }
    }
  let preset = ''
  let mode: Mode = 'model',
    selected: Part | null = null,
    system = '',
    amount = 0
  let dirty = true,
    last = performance.now()
  const invalidate = () => {
    dirty = true
  }
  controls.addEventListener('change', () => {
    if (mode !== 'wire') constrain()
    invalidate()
  })
  const routeList = el('route') as HTMLSelectElement
  const routes = new Map(model.circuits.map((c) => [c.loom, c]))
  const routeColors = new Map<number, T.MeshStandardMaterial>()
  for (const c of model.circuits) {
    routeList.add(new Option(c.name, c.name))
    if (!routeColors.has(c.color))
      routeColors.set(c.color, new T.MeshStandardMaterial({ color: c.color, roughness: 0.46 }))
  }
  const tied = new Set(model.circuits.flatMap((c) => [c.from, c.to]))
  const partList = el('parts') as HTMLSelectElement
  for (const p of [...model.parts].sort((a, b) => a.name.localeCompare(b.name))) {
    partList.add(new Option(p.name, p.name))
  }
  partList.onchange = () => {
    leavePreset()
    system = ''
    selected = model.parts.find((p) => p.name === partList.value) ?? null
    if (selected && routes.has(selected)) {
      system = 'Power'
      routeList.value = selected.name
      selectRoute()
      return
    }
    showParts()
  }
  function trace() {
    return model.circuits.filter((c) =>
      routeList.value === 'manual' ? c.manualStep !== null : !routeList.value || c.name === routeList.value,
    )
  }
  function showParts() {
    const power = mode === 'components' && system === 'Power'
    const mechanical = mode === 'components' && ['Drive', 'Interior', 'Frame'].includes(system)
    el('inspection').hidden = !power && !mechanical
    el('mechanical').hidden = !mechanical
    el('wiring').hidden = !power
    const visible = trace()
    const ends = new Set(visible.flatMap((c) => [c.from, c.to]))
    const c = visible[0]
    if (power)
      el('route-note').textContent =
        visible.length === 1
          ? c.from.name + ' ↔ ' + c.to.name + ' · ' + c.evidence + '. Path estimated.'
          : routeList.value === 'manual'
            ? 'Steps 6 and 8 · Connector locations and paths estimated.'
            : 'Select a lead to trace it. Routes and colors are illustrative.'

    const inspect = mode === 'components'
    for (const [mesh, base] of original) {
      const parent = mesh.parent as Part,
        key = parent.userData.system
      const color = finish.get(key + base.name)
      let material = base
      if (inspect) material = system ? (system === key ? color! : ghost) : (color ?? faint)
      if (inspect && system === 'Interior' && ['Foot pedal', 'Steering column'].includes(parent.name))
        material = base
      if (
        inspect &&
        system === 'Drive' &&
        ['Rear gearbox frame', 'Chassis', 'Steering wheel'].includes(parent.name)
      )
        material = base
      if (inspect && system === 'Drive' && parent.name.endsWith('rear motor')) material = base

      if (inspect && preset === 'footwell' && !selected) {
        material = [
          'Dashboard',
          'Power button',
          'Media player',
          'Direction switch',
          'Light switch',
          'Steering column',
          'Steering wheel',
          'Steering linkage',
          'Foot pedal',
        ].includes(parent.name)
          ? base
          : ghost
      }
      if (inspect && preset === 'rear' && !selected) {
        material =
          parent.name === 'Chassis' && base.name === 'Axle steel'
            ? base
            : parent.name === 'Rear gearbox frame' || parent.name.endsWith('rear motor')
              ? base
              : parent.name.endsWith('gearbox')
                ? color!
                : ghost
      }
      if (selected && mode !== 'wire') material = parent === selected ? highlight : inspect ? ghost : base
      const route = routes.get(parent)
      if (inspect && route && !system && !selected) material = routeColors.get(route.color)!
      if (power) {
        if (route) {
          mesh.visible = visible.includes(route)
          material = routeColors.get(route.color)!
        } else {
          // The wheel, pedal and motor casings stay visible as endpoints.
          material = ends.has(parent) ? base : ghost
        }
      } else mesh.visible = true

      if (inspect && selected && route && (route.from === selected || route.to === selected))
        material = routeColors.get(route.color)!
      mesh.material = material
      mesh.castShadow = mode === 'model'
      mesh.renderOrder = material.transparent ? 1 : 0
    }
    el('legend').hidden = !inspect
    el('cover').hidden = mode !== 'wire'
    partList.value = selected?.name ?? ''
    for (const b of buttons('system')) setPressed(b, system === b.dataset.system)
    el('selection').hidden = !selected
    el('selection').querySelector('span')!.textContent = selected?.name ?? ''
    el('lights').hidden = mode !== 'model'
    document.body.classList.toggle('wire', mode === 'wire')
    document.body.classList.toggle('workshop', mode !== 'wire')
    for (const b of buttons('mode')) setPressed(b, b.dataset.mode === mode)
    renderer.shadowMap.enabled = mode === 'model'
    sun.shadow.needsUpdate = mode === 'model'
    invalidate()
  }
  const fit = () => fitDistance(innerWidth, innerHeight, camera.fov, amount)
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let travel: { from: number; to: number; start: number } | undefined
  function stopTravel() {
    travel = undefined
  }
  controls.addEventListener('start', stopTravel)
  function reposition(distance: number) {
    stopTravel()
    controls.maxDistance = Math.min(22, Math.max(7, fit() * 2))
    setDistance(distance)
  }
  function setDistance(distance: number) {
    const dir = camera.position.clone().sub(controls.target).normalize()
    camera.position.copy(controls.target).addScaledVector(dir, distance)
    controls.update()
    invalidate()
  }
  function resetView() {
    camera.fov = workshopFov(camera.aspect)
    camera.updateProjectionMatrix()
    controls.target.set(0, 0.29 + 0.096 * amount, 0)
    camera.position.set(0.72, 0.24, 1).add(controls.target)
    reposition(fit())
  }
  function changeSpread() {
    const old = fit(),
      y = amount
    amount = slider.valueAsNumber / 100
    model.explode(amount)
    if (preset === 'power' && system === 'Power' && routeList.value) {
      frameRoute()
      return
    }
    controls.target.y += (amount - y) * 0.096
    camera.position.y += (amount - y) * 0.096
    reposition((controls.getDistance() / old) * fit())
    sun.shadow.needsUpdate = true
  }
  function leavePreset() {
    if (preset) resetView()
    preset = ''
  }
  function setMode(value: Mode) {
    stopTravel()
    leavePreset()
    const restoreLens = mode === 'wire' && value !== mode && camera.fov === 8
    mode = value
    controls.maxTargetRadius = mode === 'wire' ? Infinity : 0.8
    if (mode !== 'wire') {
      controls.update()
      constrain()
    }
    if (restoreLens) resetView()
    resize(false)
    system = ''
    routeList.value = ''
    selected = null
    showParts()
  }
  for (const b of buttons('mode')) b.onclick = () => setMode(b.dataset.mode as Mode)
  for (const b of buttons('system')) {
    const key = b.dataset.system!
    b.style.setProperty('--swatch', '#' + systems[key].toString(16).padStart(6, '0'))
    b.onclick = () => {
      selected = null
      routeList.value = ''
      leavePreset()
      system = system === key ? '' : key
      if (system === 'Power') {
        preset = 'power'
        frameRoute()
      }
      showParts()
    }
  }
  function clear() {
    leavePreset()
    selected = null
    system = ''
    showParts()
  }
  el('selection').querySelector('button')!.onclick = clear
  const ray = new T.Raycaster()
  const down = new T.Vector2()
  canvas.addEventListener('pointerdown', (e) => down.set(e.clientX, e.clientY))
  canvas.addEventListener('pointerup', (e) => {
    if (
      !controls.enabled ||
      player.active ||
      mode === 'wire' ||
      e.button !== 0 ||
      down.distanceTo(new T.Vector2(e.clientX, e.clientY)) > 5
    )
      return
    ray.setFromCamera(
      new T.Vector2((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight),
      camera,
    )
    const hit = ray
      .intersectObjects(model.parts, true)
      .find(
        (h) =>
          h.object.visible &&
          (mode === 'model' || !(h.object as T.Mesh<T.BufferGeometry, T.Material>).material.transparent),
      )
    const part = hit?.object.parent as Part | undefined
    if (mode === 'components' && part && routes.has(part)) {
      system = 'Power'
      routeList.value = part.name
      selectRoute()
      return
    } else if (system === 'Power' && part && tied.has(part)) {
      system = ''
      selected = part
    } else selected = part && part !== selected ? part : null
    showParts()
  })
  function lookAt(point: T.Vector3, direction: T.Vector3, distance: number) {
    spin(false)
    controls.target.copy(point)
    camera.position.copy(point).add(direction)
    reposition(inspectionDistance(distance, camera.fov))
  }
  function assembled() {
    slider.value = '0'
    changeSpread()
    selected = null
  }
  el('under').onclick = () => {
    assembled()
    system = 'Drive'
    preset = 'rear'
    showParts()
    lookAt(
      new T.Vector3(0, 0.14, -0.343),
      new T.Vector3(0.01, -1, -0.26),
      Math.max(1.32, 1.62 / camera.aspect),
    )
  }
  el('cockpit').onclick = () => {
    assembled()
    system = 'Interior'
    preset = 'footwell'
    showParts()
    lookAt(
      new T.Vector3(-0.025, 0.397, 0.093),
      new T.Vector3(-0.47, 0.446, -1),
      Math.max(1.39, 1.41 / camera.aspect),
    )
  }
  routeList.onchange = selectRoute
  function selectRoute() {
    selected = null
    preset = 'power'
    showParts()
    frameRoute()
  }
  function frameRoute() {
    if (!routeList.value) {
      lookAt(
        new T.Vector3(0, 0.23, 0),
        new T.Vector3(-0.64, 1.38, -0.33),
        Math.max(2.79, 3.42 / camera.aspect) * (1 + amount * 0.45),
      )
      return
    }
    const bounds = new T.Box3()
    model.root.updateMatrixWorld(true)
    for (const c of trace()) {
      bounds.expandByObject(c.loom, true)
      for (const endpoint of [c.from, c.to]) bounds.expandByObject(endpoint, true)
    }
    const size = bounds.getSize(new T.Vector3())
    const focus = bounds.getCenter(new T.Vector3())
    const length = Math.max(size.x, size.y, size.z)
    const direction = routeList.value.includes('motor leads')
      ? new T.Vector3(-0.42, 0.79, -1)
      : new T.Vector3(0.49, 1, 0.46)
    const distance = Math.max(0.56, 3.64 * length, (3.55 * length) / camera.aspect)
    // Keep the selected run clear of the taller controls in portrait.
    const up = new T.Vector3(0, 1, 0).projectOnPlane(direction).normalize()
    focus.addScaledVector(up, distance * (camera.aspect < 1 ? 0.042 : 0.024))
    lookAt(focus, direction, distance)
  }
  slider.oninput = changeSpread
  function zoom(factor: number) {
    const from = controls.getDistance()
    const continuing = travel && (travel.to - travel.from) * (factor - 1) > 0 ? travel.to : from
    const to = T.MathUtils.clamp(continuing * factor, controls.minDistance, controls.maxDistance)
    if (reduceMotion.matches || mode === 'wire') reposition(to)
    else travel = { from, to, start: performance.now() }
  }
  el('out').onclick = () => zoom(1.2)
  el('in').onclick = () => zoom(1 / 1.2)
  function spin(active: boolean) {
    controls.autoRotate = active
    setPressed(el('spin'), active)
    invalidate()
  }
  el('spin').onclick = () => spin(!controls.autoRotate)
  function light(active: boolean) {
    model.lens.emissive.setHex(active ? 0xfff6dc : 0)
    model.lens.emissiveIntensity = active ? 3 : 0
    setPressed(el('lights'), active)
    invalidate()
  }
  el('lights').onclick = () => light(!model.lens.emissiveIntensity)
  el('cover').onclick = () => {
    spin(false)
    slider.value = '0'
    changeSpread()
    camera.fov = 8
    camera.updateProjectionMatrix()
    controls.target.set(0, 0.33, 0)
    camera.position.set(0.265, 0.002, 1).add(controls.target)
    reposition(fit() * 0.81)
  }
  el('reset').onclick = () => {
    spin(false)
    routeList.value = ''
    light(false)
    slider.value = '0'
    changeSpread()
    clear()
    resetView()
  }
  el('download').onclick = async () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([await exportTruck()], { type: 'model/gltf-binary' }))
    a.download = 'ride-on.glb'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  }

  type View = 'model' | 'garage' | 'film' | 'drive'
  const initialTitle = document.title
  let current: View = 'model'
  let chosen: Pack = new URLSearchParams(location.search).get('pack') === '13882' ? '13882' : '80042'
  const offline = location.protocol === 'file:'
  function address(view: View) {
    const url = new URL(location.href)
    if (offline) {
      url.hash = view
    } else {
      for (const key of ['pack', 'upgrade', 'garage', 'drive']) url.searchParams.delete(key)
      if (view !== 'drive') url.searchParams.delete('motor')
      if (view !== 'model') url.searchParams.set(view === 'film' ? 'upgrade' : view, '1')
      if (view !== 'model' && chosen === '13882') url.searchParams.set('pack', chosen)
    }
    return url
  }
  function viewFromAddress(): View {
    const query = new URLSearchParams(location.search)
    if (offline && ['#model', '#garage', '#film', '#drive'].includes(location.hash))
      return location.hash.slice(1) as View
    if (query.get('drive') === '1') return 'drive'
    return query.get('upgrade') === '1' ? 'film' : query.get('garage') === '1' ? 'garage' : 'model'
  }
  function choosePack(pack: Pack) {
    chosen = pack
    history.replaceState(history.state, '', address(current))
  }
  const garage = createGarage(renderer, scene.environment, shadowMap, choosePack)
  const player = createPlayer(renderer, scene.environment, shadowMap, back, choosePack, portrait)
  const drive = createDrive(renderer, scene.environment, shadowMap, back, portrait)
  function show(view: View) {
    stopTravel()
    const prior = current
    if (current === view) return
    if (player.active) player.close()
    if (garage.active) garage.close()
    if (drive.active) drive.close()
    current = view
    controls.enabled = current === 'model'
    renderer.shadowMap.enabled = current === 'drive' || (controls.enabled && mode === 'model')
    sun.shadow.needsUpdate = true
    document.title =
      view === 'drive'
        ? 'Drive · Cart Upgrade'
        : view === 'garage'
          ? 'Upgrade Garage · Cart Upgrade'
          : view === 'film'
            ? '24V conversion · Cart Upgrade'
            : initialTitle
    resize(false)
    if (view === 'drive') drive.open(chosen)
    else if (view === 'film') player.start(chosen, garage.order)
    else if (view === 'garage') {
      garage.open(chosen)
      el('watch').focus({ preventScroll: true })
    } else {
      last = performance.now()
      invalidate()
      el(prior === 'drive' ? 'drive' : 'upgrade').focus({ preventScroll: true })
    }
  }
  function back() {
    if (history.state?.cartFrom) history.back()
    else {
      history.replaceState(null, '', address('model'))
      show('model')
    }
  }
  function navigate(id: string, view: View) {
    const link = el(id) as HTMLAnchorElement
    link.href = address(view).href
    link.onclick = (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      history.pushState({ cartFrom: current }, '', address(view))
      show(view)
    }
  }
  navigate('drive', 'drive')
  navigate('upgrade', 'garage')
  navigate('watch', 'film')
  el('garage-back').onclick = back
  window.addEventListener('popstate', () => {
    const view = viewFromAddress()
    if (!offline && view === 'film')
      chosen = new URLSearchParams(location.search).get('pack') === '13882' ? '13882' : '80042'
    if (!offline && view === 'garage') history.replaceState(history.state, '', address('garage'))
    show(view)
  })
  window.addEventListener('keydown', (e) => {
    if (garage.active && e.key === 'Escape') back()
    if (current !== 'model') return
    if (e.key === 'Escape') clear()
    if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (['1', '2', '3'].includes(e.key)) buttons('mode')[Number(e.key) - 1].click()
  })
  function resize(fitView = true) {
    camera.aspect = innerWidth / innerHeight
    if (camera.fov !== 8) camera.fov = workshopFov(camera.aspect)
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(
      Math.min(
        Math.max(devicePixelRatio, mode === 'wire' && current === 'model' ? 1.58 : 1),
        current === 'drive' ? 1.5 : 2,
        Math.sqrt(3700000 / (innerWidth * innerHeight)),
      ),
    )
    renderer.setSize(innerWidth, innerHeight, false)
    if (drive.active) drive.resize()
    if (fitView && current === 'model') {
      if (preset === 'power' && system === 'Power') frameRoute()
      else reposition(fit())
    }
    invalidate()
  }
  window.addEventListener('resize', () => resize())
  resetView()
  resize()
  light(false)
  showParts()
  function animate(time: number) {
    requestAnimationFrame(animate)
    if (drive.active) {
      drive.draw(time)
      return
    }
    if (garage.active) {
      garage.draw(time)
      return
    }
    if (player.active) {
      player.draw(time)
      return
    }
    if (travel) {
      const t = T.MathUtils.smoothstep(time - travel.start, 0, 220)
      setDistance(T.MathUtils.lerp(travel.from, travel.to, t))
      if (t === 1) stopTravel()
    } else controls.update(Math.min((time - last) / 1000, 0.064))
    last = time
    if (!dirty) return
    dirty = false
    const floorVisible = mode === 'model' && camera.position.y > 0
    workshop.update(camera, mode === 'wire')
    for (const { shadow, wheel } of contacts) {
      shadow.visible = floorVisible
      if (wheel) {
        shadow.position.x = wheel.position.x * model.root.scale.x
        shadow.position.z = wheel.position.z * model.root.scale.z
      }
    }
    if (mode === 'wire') diagram(scene, camera)
    else renderer.render(scene, camera)
  }
  animate(performance.now())
  el('loading').hidden = true
  show(viewFromAddress())
}
init().catch((error) => {
  el('loading').textContent = 'Unable to start the 3D viewer. Check WebGPU or WebGL 2 support.'
  console.error(error)
})
