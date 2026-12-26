import { wheelbase, wheelPlane, type WheelPlane } from './terrain.ts'
import { boundary, obstacles, spawn, street, type Boundary } from './plan.ts'
import { baseline, defaults, scenario } from '../upgrade/scenario.ts'

export type Input = { pedal: boolean; steer: number }
export const topSpeed = baseline.mph * 0.44704
// Both 24V packs use the same default motor and gear assumptions.
export const upgrade = scenario(defaults, '80042')
// The e-bike is an arcade-only tune. These numbers never enter the parts
// catalog, garage estimates or conversion timeline.
export const motors = ['stock', '24v', 'ebike'] as const
export type Motor = (typeof motors)[number]
export const bikeSpeed = 22 * 0.44704
const drivetrains = {
  stock: { speed: topSpeed, acceleration: 1.52 },
  '24v': upgrade,
  ebike: { speed: bikeSpeed, acceleration: 7.2 },
}
export const grace = 8
export { wheelbase }
export function freshRide() {
  return {
    ...spawn,
    speed: 0,
    slip: 0,
    steer: 0,
    travel: 0,
    heave: 0,
    heaveRate: 0,
    pitch: 0,
    pitchRate: 0,
    roll: 0,
    rollRate: 0,
    reverse: false,
    low: false,
    motor: 'stock' as Motor,
    warning: null as Boundary,
    remaining: grace,
    resetCount: 0,
    stopped: false,
    reason: null as Boundary,
    notice: 0,
  }
}
export type Ride = ReturnType<typeof freshRide>
export function resetRide(car: Ride, reason: Boundary = null) {
  const { resetCount, motor, low } = car
  Object.assign(car, freshRide(), {
    motor,
    low,
    resetCount: resetCount + 1,
    notice: 2,
    reason,
    stopped: true,
  })
}
export function shift(car: Ride, pedal: boolean) {
  if (pedal || car.speed || car.slip) return false
  car.reverse = !car.reverse
  return true
}
function approach(x: number, target: number, delta: number) {
  return x + Math.sign(target - x) * Math.min(Math.abs(x - target), delta)
}

// Resolve the front and rear of the truck against the same shapes as the scenery.
// Short substeps keep both discs outside even the thinnest fence. Remove only
// inward velocity so a shallow impact carries the truck along the obstacle.
function move(c: Ride, dt: number) {
  const turn = (dt * c.speed * Math.tan(c.steer)) / wheelbase
  const sin = Math.sin(c.yaw + turn / 2),
    cos = Math.cos(c.yaw + turn / 2)
  let vx = sin * c.speed + cos * c.slip,
    vz = cos * c.speed - sin * c.slip
  let x = c.x + vx * dt,
    z = c.z + vz * dt
  const yaw = c.yaw + turn,
    sx = Math.sin(yaw) * 0.204,
    sz = Math.cos(yaw) * 0.204
  const radius = 0.366
  let impact = false
  for (let pass = 0; pass < 4; pass++) {
    let contact = false
    for (const side of [-1, 1]) {
      for (const b of obstacles) {
        const rx = x + side * sx - b.x,
          rz = z + side * sz - b.z
        if (Math.abs(rx) >= b.w / 2 + radius || Math.abs(rz) >= b.d / 2 + radius) continue
        const dx = rx - Math.max(-b.w / 2, Math.min(b.w / 2, rx))
        const dz = rz - Math.max(-b.d / 2, Math.min(b.d / 2, rz))
        const d = Math.hypot(dx, dz)
        if (d >= radius - 1e-9) continue
        if (!d || pass === 3) {
          c.speed = c.slip = 0
          return
        }
        const nx = dx / d,
          nz = dz / d
        x += nx * (radius - d)
        z += nz * (radius - d)
        const normal = Math.min(0, vx * nx + vz * nz)
        vx -= nx * normal
        vz -= nz * normal
        impact = contact = true
      }
    }
    if (!contact) break
  }
  if (Math.abs(x) > street.end || z > 29.2 || z < -28) {
    c.speed = c.slip = 0
    return
  }
  c.travel += (x - c.x) * sin + (z - c.z) * cos
  c.x = x
  c.z = z
  c.yaw = yaw
  c.speed = vx * sin + vz * cos
  c.slip = vx * cos - vz * sin
  if (impact && Math.hypot(vx, vz) < 0.012) c.speed = c.slip = 0
  if (Math.abs(c.speed) < 1e-5) c.speed = 0
  if (Math.abs(c.slip) < 1e-5) c.slip = 0
}

function step(c: Ride, input: Input, dt: number, ground: WheelPlane) {
  c.notice = Math.max(0, c.notice - dt)
  if (c.stopped) {
    if (input.pedal || input.steer) return ground
    c.stopped = false
  }
  // Limit lateral acceleration at speed. Ease off the motor while turning
  // so a full-speed e-bike can still turn back down the street.
  const bike = c.motor === 'ebike'
  const lock = Math.min(0.53, Math.atan2(10 * wheelbase, c.speed * c.speed))
  c.steer = approach(c.steer, input.steer * lock, 2.6 * dt)
  const before = c.speed
  const turf = ground.grass
  const motor = drivetrains[c.motor]
  const speed = bike ? (c.reverse ? 3 : motor.speed * (1 - 0.46 * Math.abs(input.steer))) : motor.speed
  const limit = speed * (c.low ? 0.56 : 1) * (1 - 0.26 * turf)
  const accel = motor.acceleration * (1 - 0.36 * turf)
  const gravity = 9.81 * Math.sin(ground.pitch)
  const pull = Math.max(0.32, accel + (c.reverse ? -gravity : gravity))
  const retardation = bike || Math.abs(c.speed) > upgrade.speed ? 8.5 : 2.68
  const coast = Math.max(0.6, retardation + 0.52 * turf - Math.sign(c.speed) * gravity)
  const target = input.pedal ? (c.reverse ? -limit : limit) : 0
  c.speed = approach(c.speed, target, dt * (Math.abs(target) > Math.abs(c.speed) ? pull : coast))
  c.slip = approach(c.slip, 0, dt * (4 - 1.8 * turf))
  const travel = c.travel
  if (c.speed || c.slip) move(c, dt)
  const next = wheelPlane(c.x, c.z, c.yaw, c.steer)
  const rise = next.y - ground.y
  // Ordinary grades are already included in gravity. On a sharp step the
  // climbing wheels consume momentum, in either gear, without killing drive.
  const stepUp = Math.max(0, rise - 0.1 * Math.abs(c.travel - travel))
  if (c.travel !== travel && stepUp > 0) c.speed *= Math.exp(-6 * stepUp)

  // The chassis follows most of a bump immediately. Short-travel springs
  // take up the remainder while each wheel stays at its own contact height.
  c.heave -= 0.3 * rise
  c.heaveRate -= (390 * c.heave + 25 * c.heaveRate) * dt
  c.heave += c.heaveRate * dt
  c.pitch += 0.3 * (ground.pitch - next.pitch)
  c.roll += 0.3 * (ground.roll - next.roll)

  // Longitudinal load transfer (including impact), with damped body roll.
  const lateral = (c.speed * c.speed * Math.tan(c.steer)) / wheelbase
  const impulse = Math.max(-2.25, Math.min(2.25, c.speed - before))
  c.pitchRate += -1.55 * impulse - (340 * c.pitch + 27 * c.pitchRate) * dt
  c.pitch += c.pitchRate * dt
  c.rollRate += (3.2 * lateral - 260 * c.roll - 22 * c.rollRate) * dt
  c.roll += c.rollRate * dt
  c.warning = boundary(c.x, c.z)
  c.remaining = c.warning ? c.remaining - dt : grace
  if (c.remaining < 1e-7) {
    resetRide(c, c.warning)
    return wheelPlane(c.x, c.z, c.yaw)
  }
  return next
}
export function advance(c: Ride, input: Input, seconds: number) {
  const count = Math.ceil(seconds * (c.motor === 'ebike' || Math.abs(c.speed) > upgrade.speed ? 240 : 120))
  let ground = wheelPlane(c.x, c.z, c.yaw, c.steer)
  for (let i = 0; i < count; i++) ground = step(c, input, seconds / count, ground)
}
