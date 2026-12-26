import { bikeSpeed, grace, topSpeed, upgrade, type DriveEvents, type Ride } from './driving.ts'
import { tireRadius } from './terrain.ts'
import { surface } from './plan.ts'

const clamp = (x: number) => Math.min(1, Math.max(0, x))
const maxSpeed = { stock: topSpeed, '24v': upgrade.speed, ebike: bikeSpeed }

// The front tires follow road speed. Keep the driven tire rhythm audible
// during wheelspin, even when the chassis is barely moving.
function treadRate(speed: number) {
  // 26 lugs around a wheel, 40 knocks per second in the recorded loop.
  // Compress the highest rates so the tire stays percussive at arcade speed.
  const rate = (26 * speed) / (2 * Math.PI * tireRadius * 40)
  return rate <= 1 ? Math.max(0.28, rate) : 1 + 0.84 * (1 - Math.exp(-0.83 * (rate - 1)))
}
export function soundLevels(car: Ride, pedal: boolean) {
  const road = Math.hypot(car.speed, car.slip)
  const axle = Math.abs(car.rearSpeed)
  const rpm = clamp(axle / maxSpeed[car.motor])
  const grass = surface(car.x, car.z).includes('yard')
  const bike = car.motor === 'ebike'
  const power = clamp(rpm * 6) * (pedal && !car.stopped ? 1 : 0.22)
  const pace = clamp(road / bikeSpeed)
  const skid = clamp(car.skid * 1.3) * clamp(Math.max(road, axle) * 3)
  const hard = grass ? 0.26 : 1
  return {
    hum: power * (bike ? 0.125 : 0.093),
    tone: power * (bike ? 0.042 : 0.032),
    pitch: bike ? 0.37 + 0.38 * rpm + 0.25 * pace : 0.35 + rpm * (car.motor === '24v' ? 0.41 : 0.27),
    frontTread: clamp(road * 1.8) * hard * 0.16,
    rearTread: clamp(axle * 1.8) * hard * (0.18 + 0.045 * skid),
    frontRate: treadRate(road),
    rearRate: treadRate(axle),
    scrape: skid * (grass ? 0.095 : 0.19),
    rolling: clamp(road * 0.8) * (grass ? 0.135 : 0.035) + pace * 0.016,
    cutoff: grass ? 620 : 980 + road * 42,
    siren: car.warning === 'street' ? 0.022 + 0.056 * clamp(1 - car.remaining / grace) : 0,
  }
}

// The first six seconds of drive.wav are three seamless two-second loops.
// Short hits at the end have their own envelopes and never interrupt a loop.
const shots = { bump: [6, 0.5], impact: [6.5, 0.5], switch: [7, 0.25] } as const
type Shot = keyof typeof shots

export function createDriveMixer(ctx: BaseAudioContext) {
  const master = ctx.createGain()
  master.gain.value = 0.74
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -13
  limiter.ratio.value = 5
  limiter.attack.value = 0.003
  limiter.release.value = 0.18
  master.connect(limiter).connect(ctx.destination)
  function channel() {
    const gain = ctx.createGain()
    gain.gain.value = 0
    gain.connect(master)
    return gain
  }
  function smooth(param: AudioParam, value: number, time = 0.04) {
    param.setTargetAtTime(value, ctx.currentTime, time)
  }
  // Generate a short, continuously filtered layer of road and tire hiss.
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const road = channel()
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.Q.value = 0.35
  const hiss = ctx.createBufferSource()
  hiss.buffer = noise
  hiss.loop = true
  hiss.connect(filter).connect(road)
  hiss.start()
  const tone = channel()
  const rotor = ctx.createOscillator()
  rotor.type = 'sine'
  rotor.frequency.value = 70
  rotor.connect(tone)
  rotor.start()
  const siren = channel()
  const wail = ctx.createOscillator()
  wail.connect(siren)
  wail.start()

  let audio: AudioBuffer | undefined
  function loop(buffer: AudioBuffer, start: number, offset = 0) {
    const source = ctx.createBufferSource()
    const gain = channel()
    source.buffer = buffer
    source.loop = true
    source.loopStart = start
    source.loopEnd = start + 2
    source.connect(gain)
    source.start(ctx.currentTime, start + offset)
    return (level: number, rate: number) => {
      smooth(gain.gain, level)
      smooth(source.playbackRate, rate, 0.065)
    }
  }
  let motor: ReturnType<typeof loop> | undefined
  let front: typeof motor, rear: typeof motor, scrape: typeof motor
  function load(buffer: AudioBuffer) {
    audio = buffer
    motor = loop(buffer, 0)
    front = loop(buffer, 2)
    rear = loop(buffer, 2, 0.659)
    scrape = loop(buffer, 4)
  }
  function shot(which: Shot, level: number, rate: number) {
    if (!audio) return
    const [start, length] = shots[which]
    const hit = ctx.createBufferSource()
    const gain = ctx.createGain()
    hit.buffer = audio
    hit.playbackRate.value = rate
    gain.gain.value = level
    hit.connect(gain).connect(master)
    hit.start(ctx.currentTime, start, length)
  }
  function pulse(hz: number, endHz: number, seconds: number, volume: number, type: OscillatorType = 'sine') {
    const now = ctx.currentTime
    const osc = ctx.createOscillator(),
      gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(hz, now)
    osc.frequency.exponentialRampToValueAtTime(endHz, now + seconds)
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(volume, now + 0.007)
    gain.gain.setValueAtTime(volume * 0.85, now + seconds * 0.48)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds)
    osc.connect(gain).connect(master)
    osc.start(now)
    osc.stop(now + seconds)
  }
  let nextHit = 0,
    nextBump = 0,
    nextHorn = 0,
    lastTick = 0
  function horn() {
    if (ctx.currentTime < nextHorn) return
    nextHorn = ctx.currentTime + 0.2
    pulse(438, 409, 0.36, 0.22, 'triangle')
    pulse(546, 527, 0.33, 0.14, 'triangle')
  }
  function change() {
    if (audio) shot('switch', 0.36, 1.14)
    else pulse(520, 145, 0.036, 0.1, 'triangle')
  }
  function update(car: Ride, pedal: boolean, events: DriveEvents) {
    const t = ctx.currentTime
    const levels = soundLevels(car, pedal)
    smooth(rotor.frequency, 42 + levels.pitch * 115, 0.09)
    smooth(tone.gain, levels.tone)
    motor?.(levels.hum, levels.pitch)
    front?.(levels.frontTread, levels.frontRate)
    rear?.(levels.rearTread, levels.rearRate)
    scrape?.(levels.scrape, 1.09 + car.skid * 0.46)
    smooth(road.gain, levels.rolling + levels.scrape * 0.22)
    smooth(filter.frequency, levels.cutoff + car.skid * 680)
    smooth(siren.gain, levels.siren, 0.11)
    if (levels.siren) smooth(wail.frequency, 780 + 298 * Math.sin((grace - car.remaining) * 6.4))
    const tick = car.warning === 'yard' ? Math.ceil(car.remaining) : 0
    if (tick && tick !== lastTick) pulse(620, 550, 0.09, tick <= 3 ? 0.105 : 0.066)
    lastTick = tick
    if (events.impact && t >= nextHit) {
      nextHit = t + 0.19
      nextBump = t + 0.1
      const strength = Math.sqrt(events.impact)
      shot('impact', 0.38 + strength * 0.54, 1.13 - 0.39 * strength)
      pulse(126, 48, 0.13, 0.26 * strength)
    } else if (events.bump && t >= nextBump) {
      nextBump = t + 0.12
      const strength = Math.sqrt(events.bump)
      shot('bump', 0.09 + 0.29 * strength, 1.25 + strength * 0.12)
      pulse(164, 72, 0.095, 0.22 * strength)
    }
  }
  function fade() {
    smooth(master.gain, 0, 0.006)
  }
  return { load, update, horn, change, fade }
}

// Loading the clip is independent of audio permission. Only an input event
// creates/resumes the device. Reuse decoded samples across visits to Drive.
export function createDriveAudio(url: string) {
  const storageKey = 'cart-drive-sound'
  let enabled = true
  try {
    enabled = localStorage.getItem(storageKey) !== 'off'
  } catch {
    /* Private browsing. */
  }
  const supported = typeof AudioContext !== 'undefined'
  let samples: Promise<ArrayBuffer | undefined> | undefined
  let buffer: AudioBuffer | undefined
  let ctx: AudioContext | undefined
  let mixer: ReturnType<typeof createDriveMixer> | undefined
  let timer: number | undefined
  function preload() {
    if (!supported || !enabled || buffer) return
    return (samples ??= fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : undefined))
      .catch(() => undefined))
  }
  function stop() {
    window.clearTimeout(timer)
    timer = undefined
    const old = ctx
    if (!old) return
    mixer?.fade()
    ctx = undefined
    mixer = undefined
    window.setTimeout(() => void old.close().catch(() => {}), 45)
  }
  function idle() {
    timer ??= window.setTimeout(stop, 1100)
  }
  function activate() {
    if (!supported || !enabled || document.hidden) return
    if (!ctx) {
      try {
        const device = (ctx = new AudioContext({ latencyHint: 'interactive' }))
        const live = (mixer = createDriveMixer(device))
        if (buffer) live.load(buffer)
        else
          void preload()
            ?.then(async (data) => {
              if (!data) {
                samples = undefined
                return
              }
              if (ctx !== device) return
              const decoded = await device.decodeAudioData(data.slice(0))
              buffer = decoded
              samples = undefined
              if (ctx === device) live.load(decoded)
            })
            .catch(() => {
              samples = undefined
            })
      } catch {
        stop()
        return
      }
    }
    if (ctx.state !== 'running') void ctx.resume().catch(() => {})
    window.clearTimeout(timer)
    timer = undefined
    idle()
    return mixer
  }
  function update(car: Ride, pedal: boolean, events: DriveEvents) {
    if (!mixer) return
    mixer.update(car, pedal, events)
    if (car.speed || car.slip || car.rearSpeed || car.warning) {
      window.clearTimeout(timer)
      timer = undefined
    } else idle()
  }
  return {
    get enabled() {
      return supported && enabled
    },
    supported,
    preload,
    activate,
    update,
    stop,
    toggle() {
      enabled = !enabled
      try {
        localStorage.setItem(storageKey, enabled ? 'on' : 'off')
      } catch {
        /* Keep the session setting. */
      }
      if (!enabled) stop()
    },
  }
}
