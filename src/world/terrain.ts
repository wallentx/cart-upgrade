import { driveClearance, street, surface } from './plan.ts'

const clamp = (t: number) => Math.min(1, Math.max(0, t))
function blend(a: number, b: number, t: number) {
  return a + (b - a) * clamp(t)
}
const middle = (street.near + street.far) / 2

// Approximate relative grades in metres. The road climbs across the block,
// crowns between gutters, and meets the sidewalk through sloped driveway cuts.
export function elevation(x: number, z: number) {
  const edge = Math.max(street.near - z, z - street.far)
  const gutter = 0.042 * x - 0.22
  if (edge <= 0) return gutter + 0.073 * (1 - ((z - middle) / (street.far - middle)) ** 2)
  const clearance = driveClearance(x, z)
  const curb = clamp((clearance + 0.06) / 0.32)
  const cut = 0.015 * clamp(edge / 0.08) + 0.115 * clamp(edge / 2.55)
  const walk = blend(cut, 0.113 * clamp(edge / street.lip) + 0.017 * clamp(edge / 2.55), curb)
  if (edge <= street.walk) return gutter + walk
  // Blend the driveway crossfall into a level garage threshold. The lower
  // side passage drains away from the slab. The far lawn climbs from the walk.
  const away = edge - street.walk
  let y = gutter + walk
  if (z < street.near) {
    const local = clamp((13 - Math.abs(x)) / 8)
    const flat = clamp((6 - Math.abs(x)) / 3)
    y += Math.min(away, 8) * 0.012
    y -= 0.042 * x * flat * clamp(away / 8)
    y -= local * clamp(away / 7) * (0.44 * clamp(-z / 22) + 0.024 * Math.max(0, -x - 2.7))
    y -= 0.135 * clamp(away / 5) * Math.exp(-(((x + 4.5) / 1.15) ** 2))
    y -= 0.18 * clamp(-z / 18) * (1 - local)
    const foundation = clamp((x - 2) / 2) * clamp((14 - x) / 3) * clamp((5 - z) / 5) * clamp((z + 6) / 3)
    y = blend(y, 0.015, foundation)
  } else y += Math.min(away, 8) * 0.06
  const lawn = clamp(away / 0.42) * clamp(clearance / 0.65)
  const roots = 0.085 * Math.exp(-((x - 4.77) ** 2 + (z - 5.42) ** 2) / 1.42)
  const rough = 0.015 * Math.sin(x * 2.3 + z * 0.83) * Math.cos(z * 2.1) + 0.009 * Math.sin(x * 4.5 - z * 3.9)
  return y + lawn * (roots + rough + 0.025 * Math.sin(x * 0.98 + z * 0.54))
}

// In metres, matching the contact patches of the scaled truck in model.ts.
export const wheelbase = 0.706
export const track = 0.58752
export const tireRadius = 0.13786
const halfTread = 0.052
// Points on the lower tire arc, from the contact patch to the sidewall.
// The rising face of a curb can support the tire before its hub crosses it.
const tread = Array.from({ length: 10 }, (_, i) => {
  const angle = (i * Math.PI) / 20
  return { reach: tireRadius * Math.sin(angle), rise: tireRadius * (1 - Math.cos(angle)) }
})

function tireHeight(x: number, z: number, sin: number, cos: number) {
  let support = elevation(x, z)
  const distance = Math.max(street.near - z, z - street.far)
  if (distance < -tireRadius - halfTread || distance > street.curb) return support

  const toward = z < middle ? -1 : 1
  const sign = cos * toward < 0 ? -1 : 1
  // Check both shoulders, including a wheel rolling parallel to the step.
  for (const { reach, rise } of tread) {
    const px = x + sign * reach * sin,
      pz = z + sign * reach * cos
    for (const side of [-halfTread, 0, halfTread]) {
      support = Math.max(support, elevation(px + side * cos, pz - side * sin) - rise)
    }
  }
  return support
}

// Sample the four contact patches in the truck's local frame. Pitch is positive
// nose-down in Three.js. Roll is positive with the left side higher.
export function wheelPlane(x: number, z: number, yaw: number, steer = 0) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw)
  const dx = (track / 2) * c,
    dz = (-track / 2) * s
  const fx = (wheelbase / 2) * s,
    fz = (wheelbase / 2) * c
  const fs = Math.sin(yaw + steer),
    fc = Math.cos(yaw + steer)
  let grass = 0
  function contact(px: number, pz: number, front: boolean) {
    if (surface(px, pz).includes('yard')) grass += 0.25
    return tireHeight(px, pz, front ? fs : s, front ? fc : c)
  }
  const fl = contact(x + fx + dx, z + fz + dz, true),
    fr = contact(x + fx - dx, z + fz - dz, true)
  const rl = contact(x - fx + dx, z - fz + dz, false),
    rr = contact(x - fx - dx, z - fz - dz, false)
  return {
    fl,
    fr,
    rl,
    rr,
    grass,
    y: (fl + fr + rl + rr) / 4,
    pitch: Math.atan((rl + rr - fl - fr) / (2 * wheelbase)),
    roll: Math.atan((fl + rl - fr - rr) / (2 * track)),
    twist: (fl + rr - fr - rl) / 4,
  }
}
export type WheelPlane = ReturnType<typeof wheelPlane>
