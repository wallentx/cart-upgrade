import { driveClearance, street } from './plan.ts'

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
  const walk = blend(cut, 0.113 * clamp(edge / 0.072) + 0.017 * clamp(edge / 2.55), curb)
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

// Sample the four contact patches in the truck's local frame. Pitch is positive
// nose-down in Three.js. Roll is positive with the left side higher.
export function wheelPlane(x: number, z: number, yaw: number) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw)
  const dx = 0.294 * c,
    dz = -0.294 * s,
    fx = 0.353 * s,
    fz = 0.353 * c
  const fl = elevation(x + fx + dx, z + fz + dz),
    fr = elevation(x + fx - dx, z + fz - dz)
  const rl = elevation(x - fx + dx, z - fz + dz),
    rr = elevation(x - fx - dx, z - fz - dz)
  return {
    y: (fl + fr + rl + rr) / 4,
    pitch: Math.atan((rl + rr - fl - fr) / 1.412),
    roll: Math.atan((fl + rl - fr - rr) / 1.176),
    twist: (fl + rr - fr - rl) / 4,
  }
}
