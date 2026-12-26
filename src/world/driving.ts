import { boundary, hits, obstacles, spawn, street, type Boundary } from './plan.ts'
import { baseline } from '../upgrade/scenario.ts'
export type Input = { throttle: number; steer: number; brake: boolean }
export const topSpeed = baseline.mph * 0.44704
export const grace = 8
export const wheelbase = 0.706
export function freshRide() {
  return {
    ...spawn,
    speed: 0,
    steer: 0,
    travel: 0,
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
  const resetCount = car.resetCount + 1
  Object.assign(car, freshRide(), { resetCount, notice: 2, reason, stopped: true })
}
function clear(x: number, z: number, yaw: number) {
  if (Math.abs(x) > street.end || z > 29.2 || z < -28) return false
  // Two overlapping discs follow the body as the wheels steer.
  for (const offset of [-0.204, 0.204]) {
    const cx = x + Math.sin(yaw) * offset,
      cz = z + Math.cos(yaw) * offset
    if (obstacles.some((o) => hits(cx, cz, o, 0.366))) return false
  }
  return true
}
function approach(x: number, target: number, delta: number) {
  return x + Math.sign(target - x) * Math.min(Math.abs(x - target), delta)
}
function step(c: Ride, input: Input, dt: number) {
  c.notice = Math.max(0, c.notice - dt)
  if (c.stopped) {
    if (input.throttle || input.steer) return
    c.stopped = false
  }
  c.steer = approach(c.steer, input.steer * 0.53, 2.6 * dt)
  const target = input.brake ? 0 : input.throttle * (input.throttle < 0 ? 0.86 : topSpeed)
  c.speed = approach(
    c.speed,
    target,
    dt * (input.brake ? 5.4 : target === 0 || c.speed * target < 0 ? 2.68 : 1.52),
  )
  const distance = dt * c.speed
  const turn = (distance * Math.tan(c.steer)) / wheelbase
  const x = c.x + Math.sin(c.yaw + turn / 2) * distance,
    z = c.z + Math.cos(c.yaw + turn / 2) * distance
  if (clear(x, z, c.yaw + turn)) {
    c.x = x
    c.z = z
    c.yaw += turn
    c.travel += distance
  } else c.speed = 0
  c.warning = boundary(c.x, c.z)
  c.remaining = c.warning ? c.remaining - dt : grace
  if (c.remaining < 1e-7) resetRide(c, c.warning)
}
export function advance(c: Ride, input: Input, seconds: number) {
  const count = Math.ceil(seconds * 60)
  for (let i = 0; i < count; i++) step(c, input, seconds / count)
}
