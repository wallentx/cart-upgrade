import * as T from 'three'
import { Kit, randomSequence } from './kit.ts'
import { doors, home, houses, driveClearance, street, obstacles, posts, trees, type House } from './plan.ts'
import { elevation } from './terrain.ts'
import { type V } from '../geometry.ts'

const cream = 0xe3dfcf,
  coal = 0x333638,
  soil = 0x80593d
const green = [0x668234, 0x749342, 0x456831, 0x536f30, 0x85a444]
const pick = (next: () => number) => green[Math.floor(next() * green.length)]
const jitter = (c: number, v: number) => new T.Color(c).multiplyScalar(v).getHex()

function windowBay(k: Kit, x: number, z: number, w: number, h: number) {
  const y = 1.379
  k.box(0x443b34, x, y, z, w + 0.16, h + 0.16, 0.12)
  k.box(cream, x, y, z + 0.045, w + 0.115, h + 0.119, 0.098)
  k.box(0x32474e, x, y, z + 0.101, w, h, 0.04)
  k.box(0x506872, x, y + h * 0.21, z + 0.127, w, 0.396 * h, 0.022)
  for (const e of [-1, 1]) k.box(0xaaa592, x + e * 0.407 * w, y, z + 0.148, 0.163 * w, h, 0.018)
  for (const e of [-1, 0, 1]) k.box(cream, x + e * 0.25 * w, y, z + 0.169, 0.023, h, 0.028)
  for (let j = -2; j <= 2; j++)
    k.box(cream, x, y + j * h * 0.171, z + 0.166, w, j === 0 ? 0.049 : 0.018, 0.032)
  k.box(cream, x, y - h * 0.5 - 0.073, z + 0.103, w + 0.31, 0.104, 0.228)
}

function masonry(k: Kit, c: number, x: number, z: number, w: number, h: number, rand: () => number) {
  k.box(jitter(c, 0.58), x, h / 2, z, w, h, 0.128)
  const columns = Math.max(1, Math.round(w / 0.407))
  const rows = Math.round(h / 0.168)
  const stride = w / columns
  for (let j = 0; j < rows; j++)
    for (let n = 0; n < columns + (j % 2); n++) {
      const left = Math.max(0, (n - (j % 2) * 0.5) * stride)
      const right = Math.min(w, (n + 1 - (j % 2) * 0.5) * stride)
      k.box(
        jitter(c, 0.81 + 0.32 * rand()),
        x - w / 2 + (left + right) / 2,
        ((j + 0.5) * h) / rows,
        z + 0.063,
        right - left - 0.013,
        h / rows - 0.013,
        0.038,
      )
    }
}

function roof(k: Kit, h: House, x: number, front: number, w: number, d: number, eave: number, rise: number) {
  const angle = Math.atan2(rise, w / 2),
    run = Math.hypot(w / 2, rise)
  // Both gable ends and the rake boards use the same roof pitch.
  for (let n = 0; n < 42; n++) {
    const offset = w * ((n + 0.5) / 42 - 0.5),
      height = rise * (1 - (2 * Math.abs(offset)) / w)
    k.box(
      jitter(h.wall, n % 3 === 0 ? 0.85 : 1),
      x + offset,
      eave + height * 0.5,
      front - 0.34,
      w / 42 + 0.002,
      height,
      0.095,
    )
  }
  for (const s of [-1, 1]) {
    const pitch = -s * angle,
      mid = x + s * w * 0.25
    k.box(h.roof, mid, eave + rise / 2 + 0.074, front - d / 2, run + 0.07, 0.149, d, [0, 0, pitch])
    k.box(h.trim, mid, eave + rise / 2, front, run + 0.08, 0.165, 0.125, [0, 0, pitch])
    k.box(h.trim, x + (s * w) / 2, eave - 0.079, front - d / 2, 0.09, 0.153, d)
    k.box(0x6b5943, x + s * w * 0.243, eave - 0.038, front - 0.215, w * 0.504, 0.078, 0.469)
    for (let j = 1; j < 12; j++)
      k.box(
        jitter(h.roof, 0.83),
        x + (s * (j / 12) * w) / 2,
        eave + rise * (1 - j / 12) + 0.149,
        front - d / 2,
        0.039,
        0.026,
        d - 0.125,
        [0, 0, pitch],
      )
  }
}

function plant(k: Kit, x: number, z: number, scale: number, rand: () => number, flower = 0) {
  k.shade(x, z, 1.43 * scale, 1.29 * scale)
  for (let n = 0; n < 9; n++) {
    const a = n * 2.4
    const r = (0.245 + rand() * 0.343) * scale
    const u = x + Math.cos(a) * 0.268 * scale,
      v = z + Math.sin(a) * 0.268 * scale
    const ht = (0.33 + rand() * 0.28) * scale
    k.branch(0x594735, [x, 0.04, z], [u, ht, v], 0.025 * scale)
    k.add('leaf', pick(rand), [u, ht, v], [r, r * 1.43, r], [0.07, a, 0.32])
    for (let i = 0; i < 5; i++) {
      const dx = r * (rand() - 0.5),
        dz = r * (rand() - 0.5)
      k.add(
        'leaf',
        pick(rand),
        [u + dx, ht + rand() * 0.24, v + dz],
        [r * 0.66, r * 0.58, r * 0.53],
        [0.3, rand() * pi, 0.31],
      )
    }
    if (flower)
      for (let i = 0; i < 10; i++) {
        const px = u + (rand() - 0.5) * r * 1.2,
          pz = v + (rand() - 0.5) * r * 1.1
        k.add(
          'leaf',
          jitter(flower, 0.67 + 0.66 * rand()),
          [px, ht + r * 0.36 + rand() * 0.42 * r, pz],
          [0.042 * scale, 0.063 * scale, 0.065 * scale],
        )
      }
  }
}

function facade(k: Kit, h: House, detail: boolean, rnd: () => number) {
  const s = h.side,
    garage = doors.width,
    eave = 2.68
  k.place(h.x, h.z, h.face > 0 ? 0 : Math.PI, elevation(h.x, h.z))
  k.box(0x83776a, 0, -0.55, -5.94, garage, 1.1, 11.88)
  k.box(0x83776a, 6.87 * s, -0.55, -7.09, 7.8, 1.1, 9.58)
  k.box(h.wall, 0, 1.34, -5.94, garage, eave, 11.88)
  k.box(h.wall, 6.87 * s, 1.34, -7.09, 7.8, eave, 9.58)
  k.box(0x9d9585, 3.9 * s, 0.093, -11.93, 13.8, 0.186, 0.24)
  // Low cross gable over the projecting double garage.
  roof(k, h, 0, 0.51, 6.83, 6.74, eave, 1.014)
  for (const r of [-1, 1]) {
    k.box(h.roof, 3.84 * s, 3.338, -7.081 + r * 2.611, 14.55, 0.175, 5.388, [r * 0.228, 0, 0])
    k.box(h.trim, 3.84 * s, 2.697, -7.081 + r * 5.253, 14.58, 0.177, 0.153)
    k.box(0x705a4b, 3.87 * s, 2.558, -7.083 + r * 4.968, 14.45, 0.115, 0.72)
  }
  k.box(h.roof, 3.83 * s, 3.964, -7.08, 14.629, 0.141, 0.265)
  // The far edge of the main roof meets a vertical end wall.
  for (let j = 0; j < 26; j++) {
    const rel = (j - 12.5) / 13,
      ht = 1.217 * (1 - Math.abs(rel))
    k.box(h.wall, 10.7 * s, eave + ht / 2, -7.09 + rel * 4.79, 0.128, ht, 0.372)
  }
  for (let j = 0; j < 27; j++)
    k.box(jitter(h.wall, 0.78), (garage * s) / 2, 1.32, -0.183 - j * 0.42, 0.052, 2.629, 0.043)
  for (let j = 0; j < 40; j++)
    k.box(jitter(h.wall, 0.78), (-garage * s) / 2, 1.285, -0.13 - j * 0.294, 0.046, 2.561, 0.03)
  for (let j = 0; j < 14; j++) {
    const x = -2.83 + j * 0.434
    k.box(jitter(h.wall, 0.74), x, 2.474, 0.043, 0.033, 0.378, 0.026)
  }
  k.box(h.trim, 0, 2.258, 0.071, 5.49, 0.091, 0.142)
  k.box(h.trim, 0, 1.119, 0.086, 0.102, 2.238, 0.145)
  for (const e of [-1, 1]) {
    const x = e * 1.334
    k.box(0x423d33, x, 1.108, 0.046, 2.561, 2.216, 0.092)
    for (let j = 0; j < 5; j++) {
      const face = detail ? 0xcfcab6 : cream
      k.box(jitter(face, 1 - j * 0.035), x, 0.227 + j * 0.433, 0.084, 2.49, 0.425, 0.047)
      k.box(0xa69e8b, x, 0.031 + j * 0.433, 0.111, 2.447, 0.012, 0.017)
    }
    k.box(h.trim, x, 2.207, 0.119, 2.568, 0.046, 0.091)
    k.box(h.trim, x + e * 1.264, 1.112, 0.103, 0.065, 2.191, 0.067)
    masonry(k, h.brick, e * 2.818, 0.014, 0.33, 2.746, rnd)
    k.shade(x, 0.097, 4.14, 1.15, 0.011)
  }
  // Recessed porch, framed entry, brass light and broad divided window.
  k.box(jitter(h.wall, 0.43), 4.44 * s, 1.29, -2.237, 3.043, 2.568, 0.143)
  k.box(0x403832, 3.803 * s, 1.133, -2.141, 1.192, 2.266, 0.129)
  k.box(h.door, 3.803 * s, 1.075, -2.068, 1.028, 2.15, 0.053)
  for (let j = 0; j < 3; j++)
    k.box(jitter(h.door, 0.74), 3.803 * s, 0.39 + 0.633 * j, -2.019, 0.731, 0.432, 0.034)
  k.add('rock', 0xc9a359, [4.195 * s, 1.048, -1.945], [0.087, 0.091, 0.104])
  k.box(0xa09681, 4.48 * s, 0.089, -1.62, 3.12, 0.178, 1.475)
  k.box(coal, 4.679 * s, 1.875, -2.059, 0.165, 0.37, 0.166)
  k.light(0xffdd92, 4.679 * s, 1.877, -1.965, 0.119, 0.254, 0.063)
  k.box(0xb9b3a4, 3.268 * s, 0.005, -0.436, 2.02, 0.045, 1.15)
  k.box(0x867b61, 5.721 * s, 1.3, -1.92, 0.14, 2.6, 0.16)
  k.box(h.trim, 5.721 * s, 2.452, -1.76, 0.119, 0.14, 0.556)
  k.box(0x9a835f, 8.387 * s, 1.317, -2.245, 4.817, 2.634, 0.12)
  if (detail) masonry(k, h.brick, 8.387 * s, -2.185, 4.817, 2.596, rnd)
  else k.box(h.brick, 8.387 * s, 1.29, -2.155, 4.812, 2.58, 0.187)
  windowBay(k, 7.95 * s, -2.048, 1.94, 1.754)
  k.box(soil, 8.367 * s, 0.026, -1.375, 4.81, 0.077, 1.283)
  for (let j = 0; j < 15; j++)
    k.box(jitter(0xc7b99a, 0.72 + rnd() * 0.28), (6.08 + j * 0.324) * s, 0.083, -0.722, 0.32, 0.147, 0.154)
  if (detail)
    for (let j = 0; j < 10; j++) {
      const a = j * 0.64
      k.add(
        'grass',
        pick(rnd),
        [4.979 + Math.cos(a) * 0.419, 0.225, -0.427 + Math.sin(a) * 0.383],
        [0.154, 0.56, 0.154],
        [0.164, a, 0.67],
      )
    }
  for (let j = 0; j < 5; j++)
    plant(
      k,
      (6.31 + j * 0.982) * s,
      -1.301,
      j === 4 ? 2.18 : 0.46 + 0.267 * rnd(),
      rnd,
      j === 4 ? 0xf08a93 : 0,
    )
  function shrub(x: number, z: number, scale: number) {
    const px = h.x + x * h.face,
      pz = h.z + z * h.face
    k.place(0, 0, 0, elevation(px, pz))
    plant(k, px, pz, scale, rnd, 0xf78a38)
  }
  shrub(-3.73 * s, 0.23, 1.24)
  if (detail) shrub(-4.32, 0.655, 1.01)
  k.place(h.x, h.z, h.face > 0 ? 0 : Math.PI, elevation(h.x, h.z))
  k.shade(5.28 * s, -1.08, 7, 3.9)

  if (detail) {
    k.box(cream, 6.32 * s, 1.463, -11.9, 1.969, 1.283, 0.13)
    k.box(0x334853, 6.32 * s, 1.463, -11.981, 1.841, 1.139, 0.047)
    k.box(cream, 6.32 * s, 1.463, -12.016, 0.047, 1.192, 0.031)
  }
}
const woodColor = 0x987554

function tree(k: Kit, x: number, z: number, size: number, rand: () => number) {
  k.place(0, 0, 0, elevation(x, z))
  const bark = 0x584133
  k.shade(x, z, 4.7 * size, 3.84 * size)
  k.shade(x, z, 1.71 * size, 1.6 * size)
  const root: V = [x + 0.16, 1.62 * size, z]
  k.branch(bark, [x, -0.16, z], root, 0.473 * size)
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      dx = Math.cos(a) * size,
      dz = Math.sin(a) * size
    const mid: V = [x + 1.07 * dx, (2.17 + rand()) * size, z + 1.06 * dz]
    const tip: V = [x + 2.66 * dx, (3.53 + rand() * 1.69) * size, z + 2.66 * dz]
    k.branch(bark, root, mid, 0.24 * size)
    k.branch(bark, mid, tip, 0.13 * size)
    for (let j = 0; j < 5; j++) {
      const radius = (1.25 + rand() * 1.452) * size
      const px = tip[0] + (rand() - 0.5) * 2.775 * size,
        pz = tip[2] + (rand() - 0.5) * 2.775 * size
      const y = tip[1] + (j === 0 ? 1 : 0.2) * size
      k.add(
        'leaf',
        jitter(pick(rand), 0.57 + rand() * 0.381),
        [px, y, pz],
        [radius * 1.27, radius * 0.78, radius],
        [0.12, a, 0.16],
      )
      k.add(
        'leaf',
        pick(rand),
        [px + 0.29, y + 0.71 * size, pz],
        [radius * 0.91, radius * 0.51, radius * 0.82],
        [0.31, a, 0.14],
      )
      if (j === 0) k.shade(px - 0.65, pz - 0.46, radius * 1.52, radius * 1.39, 0.013)
    }
  }
  k.add('rock', 0x5a762d, [x, 5.26 * size, z], [6.8 * size, 3.17 * size, 6.6 * size])
}

function surface(color: number, rough: number, seed: number, tile: number) {
  const n = 256,
    r = randomSequence(seed),
    data = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    const x = i % n,
      y = Math.trunc(i / n)
    const v = 210 + rough * (r() - 0.5 + 0.22 * Math.sin((x * pi) / 16) * Math.cos((y * pi) / 32))
    data.set([v, v, v, 255], i * 4)
  }
  const texture = new T.DataTexture(data, n, n)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.repeat.set(116 / tile, 88 / tile)
  texture.generateMipmaps = true
  texture.minFilter = T.LinearMipMapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  return new T.MeshStandardMaterial({ color, map: texture, roughness: 1 })
}
const pi = Math.PI
// Share vertices at road, curb, sidewalk and lawn boundaries. Extra rows
// at the lip and slab joints preserve narrow details without a dense full grid.
function apronX(x: number, z: number) {
  const edge = Math.max(street.near - z, z - street.far)
  if (edge < -0.28 || edge > 2) return x
  for (const h of houses) {
    if (z < street.near + 1 !== (h.face === 1)) continue
    const delta = x - h.x,
      dist = Math.abs(Math.abs(delta) - home.driveWidth / 2)
    if (dist < 1.2) return x + Math.sign(delta) * home.flare * (1 - dist / 1.2) * (1 - Math.max(edge, 0) / 2)
  }
  return x
}
function landscape() {
  const xs = new Set<number>(),
    zs = new Set<number>()
  // Use the tight grid only on the home lawn. Keep exact curb and apron
  // edges across the block, with longer triangles on the planar road.
  for (let x = -58; x <= 58; x += 2) xs.add(x)
  for (let z = -44; z <= 44; z += 2) zs.add(z)
  for (let x = -5; x <= 14; x += 0.5) xs.add(x)
  for (let z = -6; z <= 9; z += 0.5) zs.add(z)
  for (let z = -28; z < -6; z++) zs.add(z)
  zs.add((street.near + street.far) / 2)
  for (const h of houses) {
    for (const side of [-1, 1])
      for (const dx of [0.009, home.driveWidth / 2, home.driveWidth / 2 + 0.24]) xs.add(h.x + side * dx)
    zs.add(h.z)
  }
  for (const edge of [street.near, street.far]) {
    const side = edge === street.near ? -1 : 1
    for (const offset of [-0.28, 0, street.lip, 0.18, street.curb, street.walk - 1.23, street.walk])
      zs.add(edge + side * offset)
  }
  for (const joint of [1.99, 3.98, 5.97, 7.96, 10.26, 19.13, 21.45, 23.6, 25.75, 27.9]) {
    zs.add(joint - 0.009)
    zs.add(joint + 0.009)
  }
  const xGrid = [...xs].sort((a, b) => a - b),
    zGrid = [...zs].sort((a, b) => a - b)
  const positions: number[] = [],
    uv: number[] = []
  const materials = [
    surface(0x9f9e5b, 92, 27, 3.65),
    surface(0x676665, 87, 18, 6),
    surface(0xd8ccba, 40, 25, 4),
    surface(0xaaa595, 52, 81, 4),
    surface(0x776e61, 32, 92, 4),
  ]
  const cells = materials.map(() => [] as number[])
  const cols = xGrid.length
  for (let j = 0; j < zGrid.length; j++)
    for (let i = 0; i < cols; i++) {
      const z = zGrid[j],
        x = apronX(xGrid[i], z)
      positions.push(x, elevation(x, z), z)
      uv.push(x / 116, z / 88)
      if (!i || !j) continue
      const cz = (z + zGrid[j - 1]) / 2,
        cx = apronX((xGrid[i] + xGrid[i - 1]) / 2, cz)
      const edge = Math.max(street.near - cz, cz - street.far)
      let material = 0
      if (edge < -0.28) material = 1
      else if (edge < street.curb) material = edge > 0 && edge < street.lip ? 4 : 3
      else if (driveClearance(cx, cz) <= 0) {
        const joint = houses.some((h) => Math.abs(h.x - cx) < 0.0091 && (cz - h.z) * h.face > 0)
        material = joint || z - zGrid[j - 1] < 0.019 ? 4 : 2
      } else if (edge >= street.walk - 1.23 && edge < street.walk) material = 2
      const n = j * cols + i
      cells[material].push(n - cols - 1, n - 1, n, n, n - cols, n - cols - 1)
    }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(cells.flat())
  let start = 0
  cells.forEach((cell, i) => {
    geometry.addGroup(start, cell.length, i)
    start += cell.length
  })
  geometry.computeVertexNormals()
  const ground = new T.Mesh(geometry, materials)
  ground.name = 'Neighborhood terrain'
  ground.receiveShadow = true
  return ground
}
export function neighborhood() {
  const world = new T.Group(),
    k = new Kit(),
    rnd = randomSequence(438)
  world.add(landscape())
  for (const h of houses) facade(k, h, h === houses[0], rnd)
  k.place()
  for (const b of obstacles) {
    if (b.kind === 'rock') k.add('rock', 0xb3a484, [b.x, elevation(b.x, b.z) + 0.063, b.z], [b.w, 0.168, b.d])
    if (b.kind === 'deck') {
      // Keep the boards level with the house and close the gap to the sloping yard.
      const base = elevation(houses[0].x, houses[0].z)
      let bottom = base
      for (const dx of [-b.w / 2, b.w / 2])
        for (const dz of [-b.d / 2, b.d / 2]) bottom = Math.min(bottom, elevation(b.x + dx, b.z + dz) - 0.05)
      k.box(0x735238, b.x, (base + bottom) / 2, b.z, b.w, base - bottom, b.d)
      k.box(woodColor, b.x, base + 0.09, b.z, b.w, 0.18, b.d)
      for (let i = 1; i < 22; i++)
        k.box(0x6c4d34, b.x + (i / 22 - 0.5) * b.w, base + 0.184, b.z, 0.014, 0.014, b.d)
    }
  }
  for (const b of obstacles.filter((o) => o.kind === 'fence')) {
    const alongX = b.w > b.d,
      count = Math.ceil(Math.max(b.w, b.d) / 0.193)
    for (let j = 0; j < count; j++) {
      const f = (j + 0.5) / count - 0.5
      const px = b.x + (alongX ? f * b.w : 0),
        pz = b.z + (alongX ? 0 : f * b.d)
      k.place(0, 0, 0, elevation(px, pz))
      k.box(
        jitter(woodColor, 0.83 + rnd() * 0.3),
        b.x + (alongX ? f * b.w : 0),
        0.851,
        b.z + (alongX ? 0 : f * b.d),
        alongX ? 0.188 : 0.059,
        1.7 + rnd() * 0.043,
        alongX ? 0.059 : 0.188,
      )
    }
  }
  for (const post of posts) {
    const [x, z] = post
    const white = post === posts[0]
    k.place(0, 0, 0, elevation(x, z))
    k.box(white ? cream : 0x9c7853, x, 0.504, z, 0.103, 1.015, 0.105)
    k.box(white ? cream : coal, x, 1.125, z, 0.249, 0.24, 0.414)
    k.add('pipe', white ? cream : 0x333f44, [x, 1.241, z], [0.25, 0.411, 0.25], [pi / 2, 0, 0])
    k.box(0xd33a28, x + 0.137, 1.266, z, 0.025, 0.237, 0.039)
    k.box(0xcd2928, x + 0.14, 1.36, z + 0.056, 0.028, 0.07, 0.128)
    k.shade(x, z, 0.917, 0.829)
  }
  for (const [x, z, size] of trees) tree(k, x, z, size, rnd)
  k.place()
  for (let i = 0; i < 150; i++) {
    const x = (rnd() - 0.5) * 108,
      z = i % 2 === 0 ? 34 + 7 * rnd() : -31 - 6 * rnd()
    k.add('leaf', pick(rnd), [x, 3, z], [6 + rnd() * 5, 3 + rnd() * 10, 7])
  }
  // Small, irregular grass patches between the walk and foundation.
  for (let n = 0; n < 850; n++) {
    const x = 3.13 + rnd() * 9.62,
      z = -0.49 + rnd() * 8.85
    if ((z < 0.47 && x < 5.33) || z > street.near - street.walk) continue
    k.add(
      'grass',
      jitter(0x889a46, 0.79 + 0.47 * rnd()),
      [x, elevation(x, z) + 0.023, z],
      [0.033, 0.036 + 0.056 * rnd(), 0.029],
      [0.2, rnd() * pi, 0.31],
    )
  }
  for (let n = 0; n < 3400; n++) {
    const x = rnd() * 74 - 37,
      z = rnd() * 50 - 25
    if (
      (z > street.near - street.walk && z < street.far + street.walk) ||
      houses.some((h) => Math.abs(x - h.x) < 2.72)
    )
      continue
    k.add(
      'grass',
      jitter(pick(rnd), 1.07),
      [x, elevation(x, z) + 0.034, z],
      [0.035, 0.052 + rnd() * 0.085, 0.029],
      [0.12, rnd() * 6, 0.31],
    )
  }
  world.add(k.finish('Residential block'))
  const sky = new T.SphereGeometry(85, 32, 28)
  const colors = []
  for (let i = 0; i < sky.attributes.position.count; i++) {
    const h = sky.attributes.position.getY(i) / 85
    colors.push(
      ...new T.Color(0xfff5df).lerp(new T.Color(0x6fb4e3), Math.max(0, Math.min(1, h * 2.39))).toArray(),
    )
  }
  sky.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const cloud = new T.Group()
  const puff = new T.DodecahedronGeometry(1)
  const skyMat = new T.MeshBasicMaterial({ color: 0xf2f4ef, fog: false, toneMapped: false })
  const puffs = new T.InstancedMesh(puff, skyMat, 80)
  for (let i = 0; i < 80; i++) {
    const a = (Math.floor(i / 8) + rnd() * 0.287) * pi * 0.2
    const y = 11 + Math.cos(Math.floor(i / 8) * 5) * 4 + rnd() * 2.5
    const v = new T.Vector3(6.2 + rnd() * 3.9, 1.38 + rnd() * 3.15, 4 + rnd() * 5)
    puffs.setMatrixAt(
      i,
      new T.Matrix4().makeScale(v.x, v.y, v.z).setPosition(Math.cos(a) * 59, y, Math.sin(a) * 59),
    )
  }
  cloud.add(puffs)
  const dome = new T.Mesh(
    sky,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, toneMapped: false }),
  )
  world.add(dome)
  dome.add(cloud)
  return { world, dome }
}
