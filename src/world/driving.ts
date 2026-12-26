import { wheelbase, wheelPlane, type WheelPlane } from './terrain.ts'
import { boundary, obstacles, spawn, street, type Boundary } from './plan.ts'
import { baseline, defaults, scenario } from '../upgrade/scenario.ts'

export type Input = { pedal: boolean; steer: number }
export type DriveEvents = { impact: number; bump: number }
export const topSpeed = baseline.mph * 0.44704
// Both 24V packs use the same default motor and gear assumptions.
export const upgrade = scenario(defaults, '80042')
// The e-bike is an arcade-only tune. These numbers never enter the parts
// catalog, garage estimates or conversion timeline.
export const motors = ['stock', '24v', 'ebike'] as const
export type Motor = (typeof motors)[number]
export const bikeMph = 36
export const bikeSpeed = bikeMph * 0.44704
const drivetrains = {
  stock: { speed: topSpeed, acceleration: 1.52 },
  '24v': upgrade,
  ebike: { speed: bikeSpeed, acceleration: 42 },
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
    rearTravel: 0,
    rearSpeed: 0,
    skid: 0,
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
function move(c: Ride, turn: number, dt: number) {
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
  let impact = 0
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
          impact = Math.max(impact, Math.min(1, Math.hypot(vx, vz) / 4))
          c.speed = c.slip = 0
          return impact
        }
        const nx = dx / d,
          nz = dz / d
        x += nx * (radius - d)
        z += nz * (radius - d)
        const normal = Math.min(0, vx * nx + vz * nz)
        // Only an inward velocity is a hit. Resting against a fence while
        // holding the pedal must not make a continuous impact sound.
        impact = Math.max(impact, Math.min(1, -normal / 4))
        vx -= nx * normal
        vz -= nz * normal
        contact = true
      }
    }
    if (!contact) break
  }
  if (Math.abs(x) > street.end || z > 29.2 || z < -28) {
    impact = Math.max(impact, Math.min(1, Math.hypot(vx, vz) / 4))
    c.speed = c.slip = 0
    return impact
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
  return impact
}

// The steering changes the heading faster than smooth plastic tires can
// redirect momentum. Rotate the excess into sideways travel in the new
// chassis frame. This preserves speed until surface drag scrubs it away.
function corner(c: Ride, powered: boolean, turf: number, wheelspin: number, dt: number) {
  const turn = (dt * c.speed * Math.tan(c.steer)) / wheelbase
  const speed = Math.hypot(c.speed, c.slip)
  const grip = (powered ? 2.15 : 3.1) * (1 - 0.32 * turf) * (1 - 0.45 * wheelspin)
  const available = grip * dt - speed * Math.abs(turn)
  const drift = (Math.sign(turn) * Math.max(0, -available)) / speed
  if (drift) {
    const sin = Math.sin(drift),
      cos = Math.cos(drift)
    const forward = c.speed * cos + c.slip * sin
    c.slip = c.slip * cos - c.speed * sin
    c.speed = forward
  }
  // An unloaded or countersteered rear axle recovers grip progressively.
  const sliding = powered && turn * c.slip * c.speed < 0
  c.slip = approach(c.slip * Math.exp(-dt * (sliding ? 1.45 : 3.1)), 0, Math.max(0, available))
  return turn
}

// A driven wheel can spin up before the truck moves, then drag behind
// road speed on lift-off. The speedometer measures the chassis, not the axle.
function spinRear(c: Ride, pedal: boolean, limit: number, dt: number) {
  const bike = c.motor === 'ebike'
  const drive = pedal ? (c.reverse ? -limit : limit) : 0
  const spin = bike ? 1 : c.motor === '24v' ? 0.38 : 0.12
  const target = c.speed + (drive - c.speed) * spin
  c.rearSpeed = approach(c.rearSpeed, target, (bike ? 190 : 20) * dt)
  if (!pedal && !c.speed) c.rearSpeed = 0
  c.rearTravel += c.rearSpeed * dt
  const scrub = Math.hypot(c.slip, (c.rearSpeed - c.speed) * 0.65)
  c.skid = Math.min(1, scrub / 3)
}

function step(c: Ride, input: Input, dt: number, ground: WheelPlane) {
  c.notice = Math.max(0, c.notice - dt)
  if (c.stopped) {
    if (input.pedal || input.steer) return { ground, impact: 0, bump: 0 }
    c.stopped = false
  }
  const bike = c.motor === 'ebike'
  const before = c.speed
  const speed = Math.hypot(c.speed, c.slip)
  // Keep steering responsive at speed without an instantaneous U-turn.
  const lock = Math.min(0.53, Math.atan2(2.9 * wheelbase, speed))
  c.steer = approach(c.steer, input.steer * lock, (bike ? 4 : 2.6) * dt)
  const turf = ground.grass
  const motor = drivetrains[c.motor]
  const high = bike && c.reverse ? 3 : motor.speed
  const range = c.low ? (bike && !c.reverse ? 0.34 : 0.56) : 1
  const limit = high * range * (1 - 0.26 * turf)
  const gravity = 9.81 * Math.sin(ground.pitch)
  // Full torque immediately, then taper near the top end. Low and reverse
  // stay usable in the driveway.
  const torque = bike ? (c.reverse ? 0.2 : c.low ? 0.4 : 1 - 0.65 * (speed / bikeSpeed) ** 2) : 1
  // In high range the unloaded rear tires outrun the truck. They can
  // transmit more torque and cornering force as road speed catches up.
  const wheelspin =
    bike && input.pedal && !c.low && !c.reverse
      ? Math.min(1, Math.max(0, c.rearSpeed - c.speed) / (limit * 0.68))
      : 0
  const accel = motor.acceleration * torque * (1 - 0.36 * turf) * (1 - 0.7 * wheelspin)
  const pull = Math.max(0.32, accel + (c.reverse ? -gravity : gravity))
  const drag = bike || speed > upgrade.speed ? 4.4 + 0.48 * speed : 2.68
  const coast = Math.max(0.6, drag + 0.52 * turf - Math.sign(c.speed) * gravity)
  const turnLimit = bike ? limit * (1 - 0.38 * Math.min(1, Math.abs(c.steer) / lock)) : limit
  const forwardLimit = Math.sqrt(Math.max(0, turnLimit * turnLimit - c.slip * c.slip))
  const target = input.pedal ? (c.reverse ? -forwardLimit : forwardLimit) : 0
  c.speed = approach(c.speed, target, dt * (Math.abs(target) > Math.abs(c.speed) ? pull : coast))
  const travel = c.travel
  let impact = 0
  if (c.speed || c.slip) {
    const turn = corner(c, input.pedal, turf, wheelspin, dt)
    impact = move(c, turn, dt)
  }
  // Small corrective contacts occur while the bumper is already resting on
  // an obstacle. They are below the threshold of an audible thud.
  if (impact < 0.035) impact = 0
  const next = wheelPlane(c.x, c.z, c.yaw, c.steer)
  const supportRate =
    Math.max(
      Math.abs(next.fl - ground.fl),
      Math.abs(next.fr - ground.fr),
      Math.abs(next.rl - ground.rl),
      Math.abs(next.rr - ground.rr),
    ) / dt
  // A curb moves one or two tire contacts much faster than the broad road
  // grade. Emit a single strength for this physics substep, for audio only.
  const bump = Math.min(1, Math.max(0, (supportRate - 0.8) / 3.2))
  const rise = next.y - ground.y
  // Ordinary grades are already included in gravity. On a sharp step the
  // climbing wheels consume momentum, in either gear, without killing drive.
  const stepUp = Math.max(0, rise - 0.1 * Math.abs(c.travel - travel))
  if (c.travel !== travel && stepUp > 0) c.speed *= Math.exp(-6 * stepUp)

  spinRear(c, input.pedal, limit, dt)

  // The chassis follows most of a bump immediately. Short-travel springs
  // take up the remainder while each wheel stays at its own contact height.
  c.heave -= 0.3 * rise
  c.heaveRate -= (390 * c.heave + 25 * c.heaveRate) * dt
  c.heave += c.heaveRate * dt
  c.pitch += 0.3 * (ground.pitch - next.pitch)
  c.roll += 0.3 * (ground.roll - next.roll)

  // Longitudinal load transfer (including impact), with damped body roll.
  const lateral = Math.max(-8, Math.min(8, (c.speed * c.speed * Math.tan(c.steer)) / wheelbase))
  const impulse = Math.max(-2.25, Math.min(2.25, c.speed - before))
  c.pitchRate += -(bike ? 0.94 : 1.55) * impulse - (340 * c.pitch + 27 * c.pitchRate) * dt
  c.pitch += c.pitchRate * dt
  c.rollRate += (3.2 * lateral - 260 * c.roll - 22 * c.rollRate) * dt
  c.roll += c.rollRate * dt
  c.warning = boundary(c.x, c.z)
  c.remaining = c.warning ? c.remaining - dt : grace
  if (c.remaining < 1e-7) {
    resetRide(c, c.warning)
    return { ground: wheelPlane(c.x, c.z, c.yaw), impact, bump }
  }
  return { ground: next, impact, bump }
}
export function advance(c: Ride, input: Input, seconds: number): DriveEvents {
  const count = Math.ceil(
    seconds * (c.motor === 'ebike' || Math.hypot(c.speed, c.slip) > upgrade.speed ? 360 : 120),
  )
  let ground = wheelPlane(c.x, c.z, c.yaw, c.steer)
  const events: DriveEvents = { impact: 0, bump: 0 }
  for (let i = 0; i < count; i++) {
    const result = step(c, input, seconds / count, ground)
    ground = result.ground
    events.impact = Math.max(events.impact, result.impact)
    events.bump = Math.max(events.bump, result.bump)
  }
  return events
}
