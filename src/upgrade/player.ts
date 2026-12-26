import type { Portrait } from '../driver/driver.ts'
import { buildCard } from './overview.ts'
import type { BuildOrder } from './catalog.ts'
import { createCompositor } from './compositor.ts'
import { filmDuration as duration, filmChapters as chapters, frame, filmDrive } from './timeline.ts'
import * as T from 'three/webgpu'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createShow } from './show.ts'
import { shortage, baseline, defaults, fields, scenario, mph, type Pack } from './scenario.ts'
import './player.css'

const byId = (id: string) => document.getElementById(id)!
const button = (id: string) => byId(id) as HTMLButtonElement
const select = (id: string) => byId(id) as HTMLSelectElement
const clock = (t: number) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
const refs = [
  [
    'Red SKY5510 · Model reference',
    'https://www.bestbuy.com/product/best-choice-products-12v-kids-ride-on-truck-car-w-parent-remote-control-spring-suspension-led-lights-red/J36CWZ3HXS',
  ],
  [
    'BCP · Stock truck',
    'https://bestchoiceproducts.com/products/12v-kids-ride-on-truck-car-w-parent-remote-control-spring-suspension',
  ],
  [
    '80088 · RS775 / FY750',
    'https://www.magiccars.com/products/24v-rs775-fy750-280w-motor-gearbox-upgrade-kit-for-power-wheels-ride-on-car-80088',
  ],
  [
    '96033 · 24V receiver',
    'https://www.magiccars.com/products/24v-40a-mainboard-receiver-for-kids-powered-ride-on-car-controller-control-box-96033',
  ],
  [
    '80042 · Lithium listing',
    'https://www.magiccars.com/products/24-volt-12ah-kids-ride-on-cars-toys-replacement-battery-for-24volt-utvs-80042',
  ],
  [
    '13882 · Twin battery kit',
    'https://www.magiccars.com/products/transform-your-ride-on-car-24v-battery-and-charger-upgrade-kit-for-power-wheels',
  ],
  [
    'Receiver & remote alternative · 25-192793 · current limits unverified',
    'https://www.magiccars.com/products/complete-24v-ride-on-car-modification-kit-diy-wires-switch-remote-control-15834',
  ],
  [
    'FY750 · Dimension drawing',
    'https://www.magiccars.com/cdn/shop/files/24v-rs775-fy750-280w-motor-gearbox-upgrade-kit-for-power-wheels-ride-on-car-80088-magiccars-3.jpg',
  ],
  [
    'HY2005RX · Version warning',
    'https://www.magiccars.com/cdn/shop/files/24v-40a-mainboard-receiver-for-kids-powered-ride-on-car-controller-control-box-96033-magiccars-2.jpg',
  ],
  [
    'Lithium pack · BMS and charger',
    'https://www.magiccars.com/cdn/shop/files/24-volt-12ah-kids-ride-on-cars-toys-replacement-battery-for-24volt-utvs-80042-magiccars-1.jpg',
  ],
  [
    'DC protection reference · Blue Sea Systems',
    'https://www.bluesea.com/support/articles/Circuit_Protection/98/DC_Circuit_Protection',
  ],
]
export function createPlayer(
  renderer: T.WebGPURenderer,
  environment: T.Texture | null,
  shadow: T.CanvasTexture,
  exit: () => void,
  choosePack: (pack: Pack) => void,
  portrait: Portrait,
) {
  const film = byId('film'),
    dialog = byId('assumptions') as HTMLDialogElement
  const seek = byId('seek') as HTMLInputElement
  const pack = select('pack'),
    jump = select('chapters')

  const voice = new Audio()
  voice.preload = 'auto'
  let useAudio = false,
    voiceEnabled = true,
    attempt = 0
  const track = () => pack.selectedOptions[0].dataset.audio!
  const transcript = byId('transcript') as HTMLAnchorElement
  function voiceUI() {
    const enabled = voiceEnabled && useAudio
    const b = button('voice')
    b.setAttribute('aria-pressed', String(enabled))
    b.title = enabled ? 'Mute narration' : 'Play narration'
    b.ariaLabel = b.title
    b.querySelector('span')!.textContent = enabled ? 'Voice on' : 'Voice off'
  }
  function fallback() {
    ++attempt
    voice.pause()
    useAudio = false
    previous = performance.now()
    voiceUI()
  }
  voice.onerror = fallback
  function startAudio() {
    const request = ++attempt
    if (!voiceEnabled || !playing || !active) {
      fallback()
      return
    }
    if (voice.getAttribute('src') !== track()) voice.src = track()
    voice.currentTime = t
    useAudio = true
    voiceUI()
    void voice.play().catch(() => {
      if (attempt === request) fallback()
    })
  }
  button('voice').onclick = () => {
    voiceEnabled = !voiceEnabled || !useAudio
    if (voiceEnabled && !playing) toggle()
    else startAudio()
  }
  voice.onended = () => {
    if (active && playing && useAudio) {
      t = duration
      pause(true)
    }
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const displayCard = buildCard(byId('comparison'))
  let order: BuildOrder = { kits: 1, quote: null }
  let compositor: ReturnType<typeof createCompositor> | undefined
  let previousCue = -1
  function clearFade() {
    compositor?.reset()
    byId('shot').style.opacity = ''
    byId('comparison').style.opacity = ''
  }
  const inputs = { ...defaults }
  let active = false,
    playing = false,
    dirty = true,
    t = 0,
    previous = 0,
    selected: Pack = '80042'
  let show: ReturnType<typeof createShow> | undefined
  if (new URLSearchParams(location.search).get('pack') === '13882') pack.value = '13882'
  let calc = scenario(inputs, selected)
  const orbitCamera = new T.PerspectiveCamera()
  const orbit = new OrbitControls(orbitCamera, renderer.domElement)
  orbit.enabled = false
  orbit.minDistance = 0.082
  orbit.maxDistance = 9
  orbit.addEventListener('change', () => {
    dirty = true
  })
  const update = (id: string, text: string) => {
    const e = byId(id)
    if (e.textContent !== text) e.textContent = text
  }
  function stats() {
    const upgraded = frame(t, selected).animation >= 66
    const labels = upgraded
      ? [
          ['Scenario top', mph(calc.speed).toFixed(1) + ' mph'],
          ['Wheel torque', calc.wheelTorque.toFixed(1) + ' Nm'],
          ['Initial accel.', calc.acceleration.toFixed(2) + ' m/s²'],
          ['Charge (est.)', calc.charge],
          ['Runtime', calc.runtime === null ? 'Unknown' : calc.runtime.toFixed(2) + ' h'],
        ]
      : [
          ['Stock top', '2.8 mph'],
          ['Pack', '12V · 4.5 Ah'],
          ['Energy', '54 Wh'],
          ['Charge', baseline.charge],
          ['Runtime', baseline.runtime],
        ]
    byId('readouts').innerHTML = labels
      .map(([label, value]) => '<div><small>' + label + '</small><b>' + value + '</b></div>')
      .join('')
  }
  function recalculate() {
    selected = pack.value as Pack
    calc = scenario(inputs, selected)
    transcript.href = pack.selectedOptions[0].dataset.transcript!
    transcript.download = 'upgrade-' + selected + '.txt'
    const li = selected === '80042'
    update(
      'pack-check',
      'Modeled seat gap ≈ 91 mm. The selected pack exceeds this by about ' +
        shortage(selected) +
        ' mm before the handle, mounts or cables. Check the real tray. ' +
        (li
          ? '80042 · Photo shows lithium, a 30 A BMS, Anderson-style connector and DC 2.5 jack. Match the exact pack and charger. Verify continuous and peak current before purchase.'
          : '13882 · Chemistry, capacity and discharge ratings are unknown. Enter the series pack Ah only if confirmed. The seller lists five hours for its bundled charger.'),
    )
    update(
      'results',
      mph(calc.speed).toFixed(1) +
        ' mph  ·  ' +
        calc.wheelTorque.toFixed(1) +
        ' Nm  ·  ' +
        calc.acceleration.toFixed(2) +
        ' m/s²  ·  ' +
        (calc.wh !== null
          ? calc.wh.toFixed(0) + ' Wh  ·  ' + calc.runtime!.toFixed(2) + ' h'
          : 'Runtime unknown'),
    )
    stats()
    dirty = true
    sync = true
  }
  const edits = fields.map(([key, name, min, max, step]) => {
    const label = document.createElement('label'),
      input = document.createElement('input')
    input.type = 'number'
    input.min = String(min)
    input.max = String(max)
    input.step = String(step)
    input.value = String(inputs[key])
    label.textContent = name
    label.append(input)
    byId('parameters').append(label)
    input.onchange = () => {
      if (Number.isFinite(input.valueAsNumber))
        inputs[key] = Math.max(min, Math.min(max, input.valueAsNumber))
      input.value = String(inputs[key])
      recalculate()
    }
    return input
  })
  for (const [name, url] of refs) {
    const a = document.createElement('a')
    a.textContent = name
    a.href = url
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    byId('references').append(a)
  }
  let sync = true
  function pause(value: boolean) {
    playing = !value
    if (value) {
      ++attempt
      voice.pause()
      clearFade()
    } else startAudio()
    orbit.enabled = value && active
    previous = performance.now()
    const label = playing ? 'Pause' : t >= duration ? 'Replay' : 'Play'
    update('play', playing ? 'Ⅱ' : t >= duration ? '↻' : '▶')
    button('play').title = label
    button('play').ariaLabel = label
    update('hint', playing ? 'Pause to orbit' : 'Drag to orbit')
    sync = true
    dirty = true
  }
  function go(value: number, stop = true) {
    t = Math.min(duration, Math.max(0, value))
    clearFade()
    previousCue = -1
    if (stop) pause(true)
    else if (playing) startAudio()
    sync = true
    dirty = true
    stats()
  }
  const toggle = () => {
    if (t >= duration) go(0, false)
    pause(playing)
  }
  for (const [i, [at, label]] of chapters.entries()) {
    jump.add(new Option(i + 1 + ' · ' + label, String(at)))
    if (i) {
      const marker = document.createElement('i')
      marker.style.left = (100 * at) / duration + '%'
      byId('marks').append(marker)
    }
  }
  seek.max = String(duration)
  seek.oninput = () => go(seek.valueAsNumber)
  jump.onchange = () => go(Number(jump.value), !playing)
  pack.onchange = () => {
    recalculate()
    choosePack(selected)
    if (playing) startAudio()
  }
  button('prev').onclick = () => go(chapters[Math.max(0, frame(t, selected).chapter - 1)][0], !playing)
  button('next').onclick = () => go(chapters[frame(t, selected).chapter + 1]?.[0] ?? duration, !playing)
  button('play').onclick = toggle
  button('defaults').onclick = () => {
    Object.assign(inputs, defaults)
    edits.forEach((e, i) => (e.value = String(defaults[fields[i][0]])))
    recalculate()
  }
  button('tune').onclick = () => {
    pause(true)
    dialog.showModal()
  }
  button('dismiss').onclick = () => dialog.close()
  button('close-film').onclick = exit
  function close() {
    if (dialog.open) dialog.close()
    active = false
    pause(true)
    film.hidden = true
    document.body.classList.remove('presenting')
    fallback()
  }
  window.addEventListener('keydown', (e) => {
    if (!active || dialog.open) return
    if (e.key === 'Escape') button('close-film').click()
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
    if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement && e.target.id !== 'play')) {
      e.preventDefault()
      toggle()
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      go(t + (e.key === 'ArrowLeft' ? -2 : 2))
    }
  })
  window.addEventListener('resize', () => {
    dirty = true
    sync = true
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && active) pause(true)
  })
  let lastChapter = -1
  function draw(now: number) {
    if (!active || !show) return
    if (playing) {
      t = useAudio
        ? Math.min(duration, voice.currentTime)
        : Math.min(duration, t + Math.max(0, (now - previous) / 1000))
      if (t >= duration) pause(true)
      dirty = true
      sync = true
    }
    previous = now
    if (!dirty) return
    const shot = frame(t, selected)
    const index = shot.chapter
    const transition = playing && previousCue >= 0 && previousCue + 1 === shot.index && !reduced.matches
    previousCue = shot.index
    const amount = playing && !reduced.matches ? Math.min(1, shot.elapsed / 0.74) : 1
    const blend = amount * amount * (3 - 2 * amount)
    displayCard(shot.overview, selected, order)
    if (index !== lastChapter) {
      lastChapter = index
      stats()
    }
    const moving = shot.animation < 6 || shot.animation >= 66
    film.classList.toggle('road', moving)
    byId('velocity').hidden = byId('readouts').hidden = !moving
    const { kicker, title, text: note } = shot.copy
    update('scene-no', kicker)
    update('scene-title', title)
    update('scene-note', note)
    update('speed', mph(filmDrive(t, calc).speed).toFixed(1))
    update('speed-label', shot.animation < 6 ? 'Published max' : 'Simulated')
    jump.selectedIndex = index
    seek.value = String(t)
    seek.style.setProperty('--elapsed', (100 * t) / duration + '%')
    update('clock', clock(t) + ' / ' + clock(duration))
    if (sync) {
      show.renderAt(
        shot.animation,
        selected,
        calc,
        innerWidth,
        innerHeight,
        filmDrive(t, calc),
        shot.overview,
      )
      orbitCamera.copy(show.camera)
      orbit.target.copy(show.target)
      orbit.update()
      sync = false
    }
    const opacity = compositor!.draw(
      playing ? show.camera : orbitCamera,
      shot.overview,
      selected,
      transition,
      blend,
    )
    byId('shot').style.opacity = String(opacity)
    byId('comparison').style.opacity = String(opacity)
    dirty = false
  }
  return {
    get active() {
      return active
    },
    close,
    start(option: Pack, build: BuildOrder) {
      order = build
      pack.value = option
      show ??= createShow(environment, shadow, portrait)
      compositor ??= createCompositor(renderer, show)
      active = true
      film.hidden = false
      document.body.classList.add('presenting')
      go(0, false)
      recalculate()
      pause(false)
      button('play').focus({ preventScroll: true })
      draw(performance.now())
    },
    draw,
  }
}
