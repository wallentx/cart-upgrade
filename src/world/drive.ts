import { createDriveAudio } from './driveAudio.ts'
import { elevation } from './terrain.ts'
import { createSkids } from './skids.ts'
import { createSuspension } from './suspension.ts'
import { createPowertrain } from './powertrain.ts'
import { mph, type Pack } from '../upgrade/scenario.ts'
import * as T from 'three/webgpu'
import { createDriver, type Portrait } from '../driver/driver.ts'
import { createRideOnModel } from '../model.ts'
import {
  advance,
  freshRide,
  grace,
  resetRide,
  shift,
  upgrade,
  bikeSpeed,
  bikeMph,
  motors,
  type Motor,
  type Ride,
} from './driving.ts'
import { curbs, home, houses, hits, obstacles, spawn, street, surface } from './plan.ts'
import { neighborhood } from './neighborhood.ts'
import { Kit } from './kit.ts'
import './drive.css'

const el = (id: string) => document.getElementById(id)!
const pi = Math.PI
function patrol() {
  const k = new Kit()
  k.box(0x1b2631, 0, 0.68, 0, 1.84, 0.61, 4.6)
  k.box(0xf4f4ec, 0, 0.812, 0, 1.872, 0.617, 2.41)
  k.box(0x1c3343, 0, 1.272, -0.041, 1.657, 0.52, 2.254)
  k.box(0x1b2631, 0, 1.55, 0, 1.746, 0.123, 2.368)
  k.box(0x222530, 0, 1.694, 0, 1.327, 0.129, 0.367)
  for (const side of [-1, 1]) {
    k.box(0x233043, side * 0.829, 1.313, 0.01, 0.088, 0.507, 0.108)
    k.box(0x222933, side * 0.942, 0.707, 0, 0.038, 0.147, 2.676)
    for (const z of [-1.47, 1.47])
      k.add('pipe', 0x212632, [side * 0.87, 0.35, z], [0.716, 0.258, 0.716], [0, 0, pi / 2])
    k.light(0xfff8d6, side * 0.633, 0.757, 2.312, 0.448, 0.146, 0.041)
  }
  k.shade(0, 0, 3.36, 6)
  const body = k.finish('Patrol')
  const lamps = [0xe52034, 0x1648f7].map((color, i) => {
    const material = new T.MeshBasicMaterial({ color, toneMapped: false })
    const mesh = new T.Mesh(new T.BoxGeometry(0.55, 0.16, 0.313), material)
    mesh.position.set(i ? 0.309 : -0.309, 1.792, 0)
    body.add(mesh)
    return material
  })
  return { body, lamps }
}

function createCourse(environment: T.Texture | null, contact: T.Texture, portrait: Portrait) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(58, 1, 0.032, 115)
  scene.environment = environment
  scene.environmentIntensity = 0.41
  scene.fog = new T.FogExp2(0xdce3d8, 0.013)
  const { world, dome } = neighborhood()
  const light = new T.DirectionalLight(0xffecd0, 1.97)
  light.castShadow = true
  Object.assign(light.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 2, far: 100 })
  light.shadow.mapSize.set(1536, 1536)
  light.shadow.bias = -0.00037
  light.shadow.normalBias = 0.027
  light.shadow.autoUpdate = false
  const vehicle = createRideOnModel(),
    car = new T.Group()
  const driver = createDriver(vehicle, portrait)
  const body = new T.Group()
  const powertrain = createPowertrain(vehicle)
  body.add(vehicle.root, driver.root, powertrain.root, powertrain.bike)
  // The cached shadow map contains stationary scenery only.
  body.traverse((o) => {
    o.castShadow = false
  })
  car.add(body)
  let seatHeight = 0
  function configure(motor: Motor, pack: Pack) {
    seatHeight = powertrain.select(motor, pack)
    if (motor === 'ebike') departure = 1
  }
  const settle = createSuspension(car, body, vehicle, contact)
  const police = patrol()
  scene.add(car, world, police.body, light, light.target, new T.HemisphereLight(0xfffcf2, 0x95947e, 1.05))
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  const skids = reduceMotion ? null : createSkids(scene, camera)
  let effectsActive = false
  let yaw = 0,
    swing = 0,
    departure = 0
  function render(c: Ride, dt: number, force: boolean, front: boolean) {
    if (force || Math.hypot(light.target.position.x - c.x, light.target.position.z - c.z) > 8) {
      light.target.position.set(c.x, 0, c.z)
      light.position.set(c.x + 19, 32, c.z + 14)
      light.shadow.needsUpdate = true
    }
    const ground = settle(c)
    vehicle.steering.rotation.y = c.steer * 0.63
    driver.pose(c.steer, c.travel, c.speed, seatHeight)
    police.body.visible = c.warning === 'street'
    if (police.body.visible) {
      const s = Math.sign(c.x),
        elapsed = grace - c.remaining
      police.body.position.set(
        s * Math.max(Math.abs(c.x) + 4.23, 45 - elapsed * 2.47),
        0.014,
        14.63 + s * 1.629,
      )
      const pos = police.body.position
      pos.y = elevation(pos.x, pos.z) + 0.012
      police.body.rotation.set(s * 0.042, (-s * pi) / 2, 0, 'YXZ')
      police.lamps.forEach((m, i) => {
        m.color.setHex((Math.floor(elapsed * 2.8) + i) % 2 ? (i ? 0x287dff : 0xff0c23) : 0x182539)
      })
    }
    if (force) {
      yaw = c.yaw
      swing = 0
      departure = c.motor === 'ebike' ? 1 : 0
    }
    if (Math.abs(c.speed) > 0.001 || departure > 0 || swing !== 0)
      departure = reduceMotion ? 1 : Math.min(1, departure + dt * 1.2)
    // Keep the road ahead visible when the rear steps out.
    const motion = Math.hypot(c.speed, c.slip)
    const drift =
      front || reduceMotion ? 0 : Math.atan2(c.slip * (c.reverse ? -1 : 1), Math.max(2, Math.abs(c.speed)))
    yaw += (c.yaw + 0.5 * drift - yaw) * (1 - Math.exp(-dt * 6.2))
    const angle = yaw + swing + (front ? pi + 0.28 : 0)
    const x = Math.sin(angle),
      z = Math.cos(angle)
    const aspect = innerWidth / innerHeight
    camera.aspect = aspect
    const rush = reduceMotion ? 0 : T.MathUtils.smoothstep(motion, upgrade.speed, bikeSpeed)
    camera.fov = (aspect < 0.8 ? 66 : aspect > 1.9 ? 54 : 58) + rush * 9
    camera.updateProjectionMatrix()
    const length = front ? (aspect < 0.8 ? 2.14 : 1.93) : (aspect < 0.8 ? 3.02 : 2.65) + rush * 0.6
    let distance = length
    // Shorten the boom before it would enter a fence, a tree or a house.
    for (let d = 0.45; d < length; d += 0.094) {
      if (
        obstacles.some(
          (b) => ['house', 'fence', 'tree'].includes(b.kind) && hits(c.x - x * d, c.z - z * d, b, 0.135),
        )
      ) {
        distance = Math.max(0.47, d - 0.145)
        break
      }
    }
    const lift = 1 - distance / length
    camera.position.set(c.x - x * distance, (front ? 1.05 : 1.69) + lift * 1.12, c.z - z * distance)
    const focus = front ? 0 : 0.65
    camera.lookAt(c.x + x * focus, front ? 0.64 : 0.52, c.z + z * focus)
    // Start at the curb, with the truck in its driveway. Arc behind it on takeoff.
    if (!front && departure < 1) {
      const blend = departure * departure * (3 - 2 * departure)
      const look = camera.getWorldDirection(new T.Vector3()).multiplyScalar(2.95).add(camera.position)
      const startX = aspect < 1 ? 1.34 : 1.92,
        startZ = aspect < 1 ? 9.6 : 12.94
      const startAngle = Math.atan2(startX, startZ - spawn.z)
      const arc = T.MathUtils.lerp(startAngle, angle - pi, blend)
      const arm = T.MathUtils.lerp(Math.hypot(startX, startZ - spawn.z), distance, blend)
      camera.position.set(
        c.x + Math.sin(arc) * arm,
        T.MathUtils.lerp(1.59, camera.position.y, blend) + 0.75 * Math.sin(pi * blend),
        c.z + Math.cos(arc) * arm,
      )
      camera.lookAt(new T.Vector3(aspect < 1 ? 0.21 : 1.15, 1.26, -0.216).lerp(look, blend))
    }
    camera.position.y += ground.y + c.heave
    dome.position.copy(camera.position)
    effectsActive = skids?.(c, dt, force) ?? false
  }
  return {
    scene,
    camera,
    render,
    configure,
    transitioning: (targetYaw: number) =>
      effectsActive || (departure > 0 && departure < 1) || Math.abs(targetYaw - yaw) > 0.0001,
    orbit: (delta: number) => {
      swing += delta
    },
    center: () => {
      swing = 0
      departure = 1
    },
    follow: (dt: number) => {
      swing *= Math.exp(-dt * 3.7)
    },
  }
}

export function mapDraw(ctx: CanvasRenderingContext2D, c: Ride) {
  ctx.setTransform(2, 0, 0, 2, 0, 0)
  ctx.clearRect(0, 0, 160, 112)
  ctx.fillStyle = '#769b69'
  ctx.fillRect(0, 0, 160, 112)
  const px = (x: number) => 80 + (c.x - x) * 2.88,
    py = (z: number) => 61 + (c.z - z) * 2.88
  const rect = (x1: number, z1: number, x2: number, z2: number, color: string) => {
    ctx.fillStyle = color
    ctx.fillRect(px(x2), py(z2), (x2 - x1) * 2.88, (z2 - z1) * 2.88)
  }
  rect(-82, -31, 82, street.near - street.walk, '#ad8062')
  rect(-82, street.far + street.walk, 82, 40, '#ad8062')
  rect(home.left, home.back, home.right, street.near, '#79aa6d')
  for (const h of houses) rect(h.x - 2.66, Math.min(h.z, 14), h.x + 2.66, Math.max(h.z, 14), '#e0daca')
  rect(-82, street.near - street.walk, 82, street.far + street.walk, '#d0cfc5')
  rect(-82, street.near, 82, street.far, '#535b66')
  for (const b of curbs) rect(b.x - b.w / 2, b.z - 0.25, b.x + b.w / 2, b.z + 0.25, '#efe8d5')
  for (const b of obstacles) {
    if (b.kind === 'tree') {
      ctx.beginPath()
      ctx.arc(px(b.x), py(b.z), 3.8, 0, 2 * pi)
      ctx.fillStyle = '#355c43'
      ctx.fill()
    } else if (b.kind === 'deck') {
      rect(b.x - b.w / 2, b.z - b.d / 2, b.x + b.w / 2, b.z + b.d / 2, '#886145')
    } else if (b.kind === 'house' || b.kind === 'fence') {
      rect(b.x - b.w / 2, b.z - b.d / 2, b.x + b.w / 2, b.z + b.d / 2, '#494444')
    }
  }
  for (const s of [-1, 1])
    rect(
      s * street.limit - 0.365,
      street.near - street.walk,
      s * street.limit + 0.365,
      street.far + street.walk,
      '#ff725c',
    )
  ctx.lineWidth = 1.8
  ctx.strokeStyle = '#fff'
  ctx.strokeRect(px(spawn.x) - 4, py(spawn.z) - 4, 8, 8)
  ctx.save()
  ctx.translate(80, 61)
  ctx.rotate(-c.yaw)
  ctx.beginPath()
  ctx.moveTo(0, -8)
  ctx.lineTo(6, 6)
  ctx.lineTo(0, 4)
  ctx.lineTo(-6, 6)
  ctx.closePath()
  ctx.fillStyle = '#e51332'
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

export function createDrive(
  renderer: T.WebGPURenderer,
  environment: T.Texture | null,
  shadow: T.Texture,
  exit: () => void,
  portrait: Portrait,
) {
  const page = el('drive-view'),
    status = el('warning'),
    count = el('remaining'),
    location = el('zone')
  const ctx = (el('drive-map') as HTMLCanvasElement).getContext('2d')!
  const state = freshRide()
  const audio = createDriveAudio(page.dataset.audio!)
  const sound = el('drive-sound') as HTMLButtonElement
  const horn = el('drive-horn') as HTMLButtonElement
  function audioControls() {
    sound.disabled = !audio.supported
    sound.title = !audio.supported
      ? 'Sound unavailable'
      : audio.enabled
        ? 'Mute Drive (M)'
        : 'Enable Drive sound (M)'
    sound.setAttribute('aria-pressed', String(audio.enabled))
    horn.disabled = !audio.enabled || paused
  }
  sound.onclick = () => {
    audio.toggle()
    if (!paused && audio.enabled) audio.activate()?.change()
    audioControls()
    redraw = true
  }
  horn.onclick = () => audio.activate()?.horn()

  // On slower devices reduce only the driving buffer, leaving the DOM HUD crisp.
  let slowSeconds = 0
  function quality(dt: number) {
    if (dt <= 0 || paused || document.hidden) return
    slowSeconds = dt > 1 / 24 ? slowSeconds + dt : Math.max(0, slowSeconds - 2 * dt)
    const ratio = renderer.getPixelRatio()
    if (slowSeconds > 1.5 && ratio > 0.76) {
      renderer.setPixelRatio(Math.max(0.75, ratio * 0.75))
      slowSeconds = 0
    }
  }
  const held = new Set<string>()
  const bindings: Record<string, string> = {
    KeyW: 'pedal',
    ArrowUp: 'pedal',
    KeyA: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
    Space: 'pedal',
  }
  const buttons = [...page.querySelectorAll<HTMLButtonElement>('[data-command]')]
  const fingers = new Map<number, string>()
  const down = (key: string) =>
    [...held].some((code) => bindings[code] === key) || [...fingers.values()].includes(key)
  let course: ReturnType<typeof createCourse> | undefined
  let active = false,
    paused = false,
    last = 0,
    redraw = true,
    force = true,
    drag: number | undefined,
    mouseX = 0
  function clear() {
    held.clear()
    fingers.clear()
    drag = undefined
    redraw = true
  }
  function pause(value: boolean) {
    clear()
    paused = value
    if (paused) audio.stop()
    audioControls()
    last = performance.now()
    el('drive-pause').textContent = paused ? 'Resume' : 'Pause'
    page.classList.toggle('paused', paused)
  }
  function reset() {
    audio.stop()
    resetRide(state)
    updateSwitches()
    force = true
    pause(false)
  }
  for (const button of buttons) {
    button.onpointerdown = (e) => {
      if (paused) return
      e.preventDefault()
      audio.activate()
      button.setPointerCapture(e.pointerId)
      fingers.set(e.pointerId, button.dataset.command!)
    }
    button.onpointerup =
      button.onlostpointercapture =
      button.onpointercancel =
        (e) => {
          if (fingers.delete(e.pointerId)) redraw = true
        }
    // Touch browsers can require a release before granting playback.
    button.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'touch' && !paused && active) audio.activate()
    })
    button.oncontextmenu = (e) => e.preventDefault()
  }
  let selected: Pack = '80042'
  const range = el('drive-range'),
    direction = el('drive-direction'),
    hint = el('pedal-hint')
  const motorButtons = motors.map(
    (motor) => page.querySelector<HTMLButtonElement>(`[data-motor="${motor}"]`)!,
  )
  // Update the switches in their input handlers. Replacing their contents
  // every frame can interrupt pointer activation on slow renderers.
  function updateSwitches() {
    el('gear').textContent = state.reverse ? 'R' : 'F'
    direction.setAttribute('aria-pressed', String(state.reverse))
    range.setAttribute('aria-pressed', String(state.low))
    range.textContent = state.low ? 'Low' : 'High'
    redraw = true
  }
  function selectMotor(motor: Motor) {
    state.motor = motor
    course?.configure(motor, selected)
    page.dataset.motor = motor
    for (const button of motorButtons)
      button.setAttribute('aria-pressed', String(button.dataset.motor === motor))
    el('bike-spec').textContent = '72V · ' + bikeMph + ' MPH · Arcade'
    el('bike-spec').hidden = motor !== 'ebike'
    redraw = true
  }
  function changeMotor(motor: Motor) {
    selectMotor(motor)
    if (!paused) audio.activate()?.change()
  }
  motorButtons.forEach((button, i) => (button.onclick = () => changeMotor(motors[i])))
  range.onclick = () => {
    if (!paused) audio.activate()?.change()
    state.low = !state.low
    updateSwitches()
  }
  direction.onclick = () => {
    if (shift(state, down('pedal'))) {
      if (!paused) audio.activate()?.change()
      updateSwitches()
    }
  }
  let front = false
  function setCamera(value: boolean) {
    front = value
    el('drive-camera').setAttribute('aria-pressed', String(front))
    el('camera-label').textContent = front ? 'Chase' : 'Driver'
    el('drive-camera').title = front ? 'Switch to chase camera (C)' : 'See the driver (C)'
    course?.center()
    redraw = true
  }
  el('drive-camera').onclick = () => setCamera(!front)
  el('drive-reset').onclick = reset
  el('drive-pause').onclick = () => {
    if (paused) audio.activate()
    pause(!paused)
  }
  el('drive-exit').onclick = exit
  window.addEventListener('keydown', (e) => {
    if (!active || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key === 'Escape') {
      exit()
      return
    }
    if (!e.repeat && e.code === 'KeyU') {
      changeMotor(motors[(motors.indexOf(state.motor) + 1) % motors.length])
      return
    }
    if (!e.repeat && e.code === 'KeyM') {
      sound.click()
      return
    }
    if (!e.repeat && e.code === 'KeyB') {
      horn.click()
      return
    }
    if (!e.repeat && e.code === 'KeyH') {
      range.click()
      return
    }
    if (['KeyS', 'ArrowDown'].includes(e.code)) {
      e.preventDefault()
      if (!e.repeat) direction.click()
      return
    }
    if (!e.repeat && e.code === 'KeyC') {
      setCamera(!front)
      return
    }
    if (!e.repeat && e.code === 'KeyR') {
      reset()
      return
    }
    if (!e.repeat && e.code === 'KeyP') {
      el('drive-pause').click()
      return
    }
    if (bindings[e.code]) {
      e.preventDefault()
      if (!paused) {
        if (!e.repeat) audio.activate()
        held.add(e.code)
      }
    }
  })
  window.addEventListener('keyup', (e) => {
    if (held.delete(e.code)) redraw = true
  })
  window.addEventListener('blur', () => {
    if (active) pause(true)
  })
  document.addEventListener('visibilitychange', () => {
    if (active && document.hidden) pause(true)
  })
  const canvas = renderer.domElement
  canvas.addEventListener('pointerdown', (e) => {
    if (!active || paused) return
    canvas.setPointerCapture(e.pointerId)
    drag = e.pointerId
    mouseX = e.clientX
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!active || drag !== e.pointerId) return
    course?.orbit((e.clientX - mouseX) * 0.009)
    mouseX = e.clientX
    redraw = true
  })
  canvas.addEventListener('lostpointercapture', (e) => {
    if (e.pointerId === drag) drag = undefined
  })
  function draw(time: number) {
    if (!course) return
    const dt = paused || force ? 0 : Math.max(0, Math.min((time - last) / 1000, 2))
    last = time
    if (
      !redraw &&
      (paused ||
        (!force &&
          !state.warning &&
          !state.notice &&
          !state.speed &&
          !state.slip &&
          !state.steer &&
          !state.stopped &&
          !held.size &&
          !fingers.size &&
          Math.abs(state.heave) +
            Math.abs(state.heaveRate) +
            Math.abs(state.pitch) +
            Math.abs(state.roll) +
            Math.abs(state.rollRate) +
            Math.abs(state.pitchRate) <
            0.0001 &&
          !course.transitioning(state.yaw)))
    )
      return
    quality(dt)
    const old = state.resetCount
    const pedal = down('pedal')
    const steer = Number(down('left')) - Number(down('right'))
    if (!paused) {
      const events = advance(state, { pedal, steer }, dt)
      if (old === state.resetCount) audio.update(state, pedal, events)
      else audio.stop()
      if (!state.stopped && drag === undefined && Math.abs(state.speed) > 0.035) course.follow(dt)
    }
    if (old !== state.resetCount) {
      force = true
      updateSwitches()
    }
    for (const button of buttons) button.classList.toggle('pressed', down(button.dataset.command!))
    course.render(state, dt, force, front)
    force = redraw = false
    renderer.render(course.scene, course.camera)
    mapDraw(ctx, state)
    location.textContent = surface(state.x, state.z)
    el('mph').textContent = mph(Math.hypot(state.speed, state.slip)).toFixed(1)
    const pedalText = pedal ? 'Lift to stop' : 'Hold to go'
    if (hint.textContent !== pedalText) hint.textContent = pedalText
    direction.setAttribute('aria-disabled', String(!!(pedal || state.speed || state.slip)))
    const cause = state.warning
    const warning = paused
      ? 'Drive paused'
      : cause === 'yard'
        ? 'Neighbors are getting mad!'
        : cause === 'street'
          ? 'Police are coming!'
          : state.notice > 0
            ? 'Back on the driveway'
            : ''
    status.hidden = !warning
    status.classList.toggle('danger', !!cause && !paused)
    status.classList.toggle('police', cause === 'street' && !paused)
    el('alert-title').textContent = warning
    el('advice').textContent = paused
      ? 'Press Resume to continue'
      : cause === 'yard'
        ? 'Leave the neighbor’s yard'
        : cause === 'street'
          ? 'Turn back toward home'
          : state.stopped
            ? 'Release the controls to drive again'
            : 'Ready to drive'
    count.hidden = paused || !cause
    count.textContent = String(Math.max(1, Math.ceil(state.remaining - 1e-7)))
  }
  return {
    get active() {
      return active
    },
    open(pack: Pack) {
      audio.preload()
      course ??= createCourse(environment, shadow, portrait)
      const params = new URLSearchParams(window.location.search)
      setCamera(params.get('camera') === 'front')
      active = true
      location.textContent = ''
      page.hidden = false
      document.body.classList.add('driving')
      Object.assign(state, freshRide())
      selected = pack
      updateSwitches()
      el('drive-power').title = '24V · ' + selected + ' · estimated ' + mph(upgrade.speed).toFixed(1) + ' mph'
      selectMotor(motors.find((m) => m === params.get('motor')) ?? 'stock')
      force = true
      slowSeconds = 0
      pause(false)
      el('drive-exit').focus({ preventScroll: true })
    },
    close() {
      active = false
      audio.stop()
      clear()
      page.hidden = true
      document.body.classList.remove('driving')
    },
    resize() {
      redraw = true
    },
    draw,
  }
}
