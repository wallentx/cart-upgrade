// Local game metres. The garage threshold is the origin, with +Z toward the street.
export const street = { near: 10.6, far: 18.8, walk: 1.9, limit: 22, end: 36 }
export const spawn = { x: 0, z: 4.86, yaw: 0 }
export const home = { left: -5.1, right: 13.14, back: -27.8, driveWidth: 5.32 }
export const doors = { width: 5.97, height: 2.58, depth: 6.1 }
export type House = {
  x: number
  z: number
  face: number
  side: number
  wall: number
  trim: number
  roof: number
  brick: number
  door: number
}
const palette = [
  [0x897768, 0x7e9c8d, 0x555557, 0xd8c49f, 0x276369],
  [0xaaa99e, 0xf4ede1, 0x4f514e, 0xbda998, 0x436359],
  [0xb6a894, 0x543f33, 0x665c54, 0xd4af88, 0x854b34],
  [0x738285, 0xebe1c5, 0x504d4c, 0xb4977b, 0x885239],
  [0xd7c5ad, 0x685443, 0x65584f, 0xb87a53, 0x48595b],
]
function lot(x: number, z: number, face: number, side: number, index: number): House {
  const [wall, trim, roof, brick, door] = palette[index]
  return { x, z, face, side, wall, trim, roof, brick, door }
}
export const houses = [
  lot(0, 0, 1, 1, 0),
  lot(-10.45, 0.18, 1, -1, 1),
  lot(18.72, -1, 1, 1, 2),
  lot(-32, -0.48, 1, -1, 4),
  lot(36.8, 0.63, 1, 1, 3),
  lot(8.65, 28.45, -1, -1, 3),
  lot(-2.1, 29.2, -1, 1, 2),
  lot(-28, 28.5, -1, -1, 1),
  lot(29, 28.4, -1, -1, 4),
  lot(46, 29, -1, -1, 1),
]
export const trees = [
  [10.36, 5.85, 1.15],
  [3.85, 9.71, 0.79],
  [0.61, -21.4, 1.04],
  [9.4, -24.5, 0.84],
  [-15.6, 6.7, 0.99],
  [-22, 3.4, 0.82],
  [26.3, 5.54, 1.1],
  [33, 8.6, 0.8],
  [-18.1, 22, 1.16],
  [2.82, 21.9, 1],
  [14.2, 23.6, 0.84],
  [21, 21.68, 1.01],
  [37.49, 22, 0.87],
  [-36, 4.1, 1],
  [-35, 20.9, 0.86],
  [-8.5, -11, 0.94],
  [17.26, -15.8, 1.03],
]
export interface Block {
  x: number
  z: number
  w: number
  d: number
  kind: 'house' | 'fence' | 'tree' | 'post' | 'bed'
}
export const obstacles: Block[] = []
function block(kind: Block['kind'], x: number, z: number, w: number, d: number) {
  obstacles.push({ kind, x, z, w, d })
}
for (const h of houses) {
  block('house', h.x, h.z - h.face * 5.94, doors.width, 11.88)
  block('house', h.x + h.side * 6.87, h.z - h.face * 7.09, 7.8, 9.58)
  block('bed', h.x + h.side * 8.4, h.z - h.face * 1.57, 4.83, 1.39)
}
for (const [x, z, size] of trees) block('tree', x, z, 0.54 * size, 0.54 * size)
export const posts = [
  [-3.5, 10],
  [14.2, 10],
  [-13.55, 10],
  [5.31, 19.4],
  [17.8, 19.4],
  [-22, 19.4],
  [32.5, 10],
]
for (const [x, z] of posts) block('post', x, z, 0.21, 0.23)
block('fence', (home.left + home.right) / 2, home.back, home.right - home.left, 0.12)
for (const x of [home.left, home.right, -25.2, 32.1]) block('fence', x, -16.55, 0.12, 22.5)
block('fence', home.right - 1.18, -5.27, 2.36, 0.12)
block('fence', -3.258, -5.27, 0.57, 0.12)
block('fence', 0, 31.8, 90, 0.13)
block('fence', 0, -28.4, 90, 0.13)

export type Boundary = 'yard' | 'street' | null
export function boundary(x: number, z: number): Boundary {
  if (Math.abs(x) > street.limit) return 'street'
  if (z >= street.near - street.walk && z <= street.far + street.walk) return null
  return x < home.left || x > home.right || z > street.far || z < home.back ? 'yard' : null
}
export function surface(x: number, z: number) {
  if (z >= street.near && z <= street.far) return 'Street'
  if (z >= street.near - street.walk && z <= street.far + street.walk) return 'Sidewalk'
  if (
    houses.some(
      (h) => Math.abs(x - h.x) < home.driveWidth / 2 && (z - h.z) * h.face >= 0 && (14 - z) * h.face > 0,
    )
  )
    return 'Driveway'
  if (boundary(x, z) === 'yard') return 'Neighbor’s yard'
  return z < -11.88 ? 'Backyard' : 'Front yard'
}
export function hits(x: number, z: number, b: Block, radius: number) {
  const dx = Math.max(Math.abs(x - b.x) - b.w / 2, 0),
    dz = Math.max(Math.abs(z - b.z) - b.d / 2, 0)
  return dx * dx + dz * dz < radius * radius
}
