import * as T from 'three'
import { Kit, randomSequence } from './kit.ts'
import { doors } from './plan.ts'

const steel = 0x7e8991,
  graphite = 0x283440,
  red = 0x761c25,
  ivory = 0xe6dfce,
  wood = 0xbb8451
const toolColors = [red, 0x2b566a, 0xee9b25, 0x48705b]

function bench(k: Kit) {
  k.shade(0.3, -2.24, 4.56, 2, -0.004)
  k.box(graphite, 0.28, 0.49, -2.31, 3.54, 0.9, 0.59)
  k.box(wood, 0.28, 0.976, -2.3, 3.66, 0.097, 0.73)
  k.box(0x805731, 0.28, 0.929, -1.943, 3.63, 0.023, 0.016)
  for (let i = 0; i < 5; i++) {
    const x = -1.115 + i * 0.698
    for (let j = 0; j < 4; j++) {
      const y = 0.207 + j * 0.204
      k.box(i < 2 ? 0x30414e : 0x415666, x, y, -2.001, 0.676, 0.187, 0.046)
      k.box(graphite, x, y + 0.043, -1.965, 0.569, 0.032, 0.045)
      k.box(steel, x, y + 0.056, -1.943, 0.541, 0.019, 0.023)
    }
  }
  k.box(0x343d41, 0.28, 1.736, -2.617, 3.58, 1.368, 0.065)
  for (let i = 0; i < 47; i++)
    for (let j = 0; j < 16; j++) {
      k.box(0x111b23, -1.385 + i * 0.072, 1.164 + j * 0.075, -2.579, 0.014, 0.014, 0.009)
    }
  for (let n = 0; n < 9; n++) {
    const x = -1.25 + n * 0.119,
      h = 0.38 - 0.021 * n
    k.box(steel, x, 2.16 - h / 2, -2.55, 0.029, h, 0.029)
    k.add('ring', steel, [x, 2.15, -2.552], [0.088, 0.088, 0.11])
    for (const s of [-1, 1])
      k.box(steel, x + s * 0.022, 2.15 - h, -2.544, 0.022, 0.061, 0.029, [0, 0, 0.37 * s])
  }
  for (let j = 0; j < 8; j++) {
    const x = -1.268 + j * 0.105
    k.add('pipe', steel, [x, 1.569, -2.522], [0.015, 0.237, 0.015])
    k.add('pipe', toolColors[j % 4], [x, 1.417, -2.522], [0.049, 0.14, 0.049])
  }
  k.box(0x64717a, -0.9, 1.515, -2.486, 0.928, 0.043, 0.035)
  for (let j = 0; j < 3; j++) {
    const x = 0.06 + j * 0.316
    k.box(wood, x, 1.878, -2.524, 0.042, 0.48, 0.049, [0, 0, -0.13])
    k.box(steel, x + 0.031, 2.118, -2.522, 0.218, 0.082, 0.08)
    k.box(toolColors[j], x - 0.021, 1.702, -2.502, 0.058, 0.193, 0.07, [0, 0, -0.13])
  }
  for (const r of [0.273, 0.239, 0.205, 0.171])
    k.add('ring', 0x172530, [1.432, 1.901, -2.493], [r * 2, r * 2, 0.361])
  k.box(steel, 1.432, 2.144, -2.48, 0.095, 0.072, 0.185)
  k.box(graphite, 1.706, 1.62, -2.467, 0.028, 0.477, 0.038)
  k.box(wood, 0.28, 2.423, -2.527, 3.67, 0.08, 0.379)
  k.light(0xffebba, 0.28, 2.365, -2.401, 3.31, 0.022, 0.054)
  for (let i = 0; i < 6; i++) {
    const x = 0.52 + i * 0.201,
      h = 0.18 + 0.09 * (i % 2)
    k.add('pipe', toolColors[i % 4], [x, 1.026 + h / 2, -2.342], [0.136, h, 0.136])
    k.add('pipe', ivory, [x, 1.07 + h / 2, -2.342], [0.14, 0.06, 0.14])
    k.add('pipe', graphite, [x, 1.034 + h, -2.342], [0.078, 0.037, 0.078])
  }
  // A compact vise and a stack of compartment cases.
  k.box(0x235064, -1.14, 1.109, -2.009, 0.29, 0.144, 0.307)
  k.box(steel, -1.14, 1.2, -1.987, 0.321, 0.054, 0.249)
  k.add('pipe', steel, [-1.14, 1.082, -1.782], [0.026, 0.313, 0.026], [0, 0, 0.593])
  for (let j = 0; j < 2; j++) {
    k.box(j ? 0xc28b29 : graphite, -0.548, 1.09 + j * 0.118, -2.213, 0.515, 0.102, 0.327)
    k.box(0x182128, -0.548, 1.126 + j * 0.118, -2.213, 0.54, 0.024, 0.346)
  }
}

function laundry(k: Kit) {
  for (const x of [-1.94, -1.19]) {
    k.box(0xe2e2dc, x, 0.499, -2.395, 0.727, 0.975, 0.75)
    k.box(0xc8d1d0, x, 0.846, -2.002, 0.673, 0.148, 0.044)
    k.add('pipe', steel, [x + 0.181, 0.861, -1.964], [0.084, 0.052, 0.084], [Math.PI / 2, 0, 0])
    k.add('pipe', graphite, [x, 0.47, -1.992], [0.515, 0.078, 0.515], [Math.PI / 2, 0, 0])
    k.add('ring', steel, [x, 0.47, -1.954], [0.551, 0.551, 0.437])
    k.add('pipe', 0x354959, [x, 0.47, -1.947], [0.377, 0.018, 0.377], [Math.PI / 2, 0, 0])
    k.shade(x, -2.35, 1.57, 1.59, -0.004)
  }
  k.box(wood, -1.565, 1.05, -2.365, 1.589, 0.089, 0.898)
  for (let i = 0; i < 4; i++) {
    const x = -2.09 + 0.263 * i
    k.box([0xf18024, 0xdfdccc, 0x367299, 0x849c67][i], x, 1.235, -2.425, 0.199, 0.28, 0.158)
    k.add('pipe', ivory, [x, 1.391, -2.425], [0.104, 0.062, 0.104])
  }
  k.box(0x6a7875, -1.52, 1.918, -2.747, 1.711, 0.899, 0.397)
  for (const x of [-1.921, -1.112]) {
    k.box(0x90a39f, x, 1.918, -2.541, 0.793, 0.865, 0.039)
    k.box(steel, x, 1.625, -2.482, 0.238, 0.025, 0.049)
  }
  // Clerestory panes.
  k.box(graphite, 0.81, 1.782, -2.92, 2.227, 1.225, 0.065)
  k.light(0xfbf3cc, 0.81, 1.79, -2.873, 2.09, 1.083, 0.038)
  for (let i = 0; i < 4; i++) k.box(ivory, -0.235 + i * 0.695, 1.782, -2.834, 0.048, 1.14, 0.08)
  k.box(ivory, 0.81, 1.79, -2.831, 2.154, 0.058, 0.08)
  k.box(wood, 0.81, 1.203, -2.807, 2.294, 0.088, 0.305)
}

function rack(k: Kit) {
  for (const x of [-1.99, -0.34, 1.36]) {
    for (let i = 0; i < 4; i++) {
      const y = 0.204 + i * 0.633
      k.box(steel, x, y, -2.539, 1.61, 0.063, 0.65)
      for (const s of [-1, 1]) {
        const shade = i % 2 ? 0xb88551 : s > 0 ? 0x39586a : 0x355047
        k.box(shade, x + 0.364 * s, y + 0.235, -2.546, 0.665, 0.399, 0.516)
        k.box(i % 2 ? 0xd6ac7e : 0x202832, x + 0.364 * s, y + 0.441, -2.546, 0.681, 0.044, 0.535)
        k.box(ivory, x + 0.364 * s, y + 0.231, -2.28, 0.174, 0.098, 0.013)
      }
    }
    for (const s of [-1, 1]) k.box(graphite, x + 0.786 * s, 1.148, -2.197, 0.053, 2.296, 0.068)
  }
}

function door(k: Kit) {
  for (const x of [-1.35, 1.35]) {
    k.box(graphite, x, 1.178, -2.985, 2.632, 2.356, 0.108)
    for (let i = 0; i < 5; i++) {
      const y = 0.242 + i * 0.455
      k.box(0xabb6b6, x, y, -2.918, 2.54, 0.44, 0.079)
      k.box(0xc3c7c4, x, y - 0.179, -2.862, 2.434, 0.047, 0.049)
      for (const s of [-1, 1]) {
        k.box(steel, x + s * 0.92, y, -2.874, 0.073, 0.45, 0.057)
        k.box(graphite, x + s * 0.92, y + 0.188, -2.829, 0.094, 0.099, 0.068)
      }
    }
  }
  for (const x of [-2.63, -0.13, 0.13, 2.63]) k.box(steel, x, 2.534, -0.7, 0.05, 0.069, 4.5)
}

function concrete() {
  const n = 512,
    data = new Uint8Array(n * n * 4),
    rnd = randomSequence(712)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const stone = rnd()
      const v =
        140 +
        17 * (rnd() - 0.5) +
        4 * Math.sin(x * 0.063 + y * 0.049) +
        4 * Math.cos(y * 0.11 - x * 0.062) +
        (stone < 0.04 ? -29 : stone > 0.959 ? 19 : 0)
      data.set([v + 2, v, v - 5, 255], 4 * (y * n + x))
    }
  const map = new T.DataTexture(data, n, n)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(3, 3)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipMapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export function createWorkshop() {
  const room = new T.Group()
  room.name = 'Workshop'
  const width = doors.width,
    depth = doors.depth
  const floor = new T.Mesh(
    new T.PlaneGeometry(width, depth),
    new T.MeshStandardMaterial({ map: concrete(), roughness: 0.89 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -0.008
  floor.receiveShadow = true
  room.add(floor)
  const paint = new Kit()
  // The top floor is one-sided. Four slab edges frame the opening from
  // below so orbiting underneath keeps the same room in view.
  const underside = new T.Group()
  underside.name = 'Inspection opening'
  const sides = [] as { wall: T.Group; normal: T.Vector3; depth: number }[]
  for (let i = 0; i < 4; i++) {
    const pit = new Kit()
    const angle = (i * Math.PI) / 2
    pit.place(0, 0, angle)
    const w = i % 2 ? width : depth
    const r = i % 2 ? 1.36 : 1.56
    const slab = w / 2 - r
    pit.box(0x646e76, 0, -0.099, -r - slab / 2, w, 0.18, slab)
    pit.box(0x33404c, 0, -1.83, -w / 2, w, 3.66, 0.13)
    pit.box(0x354550, 0, -0.13, -r, w * 0.59, 0.18, 0.057)
    pit.box(0xc68a2d, 0, -0.032, -r + 0.031, w * 0.49, 0.038, 0.029)
    for (const x of [-0.76, 0.76]) pit.light(0xfff0ce, x, -0.152, -r + 0.032, 0.887, 0.042, 0.018)
    for (const x of [-1.92, -0.64, 0.64, 1.92])
      pit.box(0x212936, x, -1.79, -w / 2 + 0.085, 0.088, 3.24, 0.063)
    const wall = pit.finish('Inspection wall')
    underside.add(wall)
    sides.push({ wall, normal: new T.Vector3(-Math.sin(angle), 0, -Math.cos(angle)), depth: r })
  }
  underside.traverse((o) => {
    o.castShadow = false
    o.receiveShadow = false
  })
  room.add(underside)
  const k = new Kit()
  for (let i = 0; i < 4; i++) {
    k.place(0, 0, (i * Math.PI) / 2)
    const w = i % 2 ? width : depth
    k.box(0xbbc1be, 0, 1.55, -w / 2 - 0.045, w + 0.2, 3.12, 0.094)
    k.box(0x485760, 0, 0.429, -w / 2 + 0.021, w, 0.866, 0.05)
    k.box(0x9c382e, 0, 0.922, -w / 2 + 0.028, w, 0.068, 0.05)
    k.box(0x26333b, 0, 0.075, -w / 2 + 0.051, w, 0.15, 0.078)
    k.box(graphite, 0, 2.844, -w / 2 + 0.122, w, 0.15, 0.268)
    for (const x of [-2.32, -1.08, 0.16, 1.4, 2.64]) {
      k.box(0x989f9b, x, 1.834, -w / 2 + 0.004, 0.008, 1.666, 0.011)
    }
    if (i === 0) bench(k)
    if (i === 1) laundry(k)
    if (i === 2) door(k)
    if (i === 3) rack(k)
  }
  k.place()
  k.box(0xc7cbc7, 0, 3.071, 0, width, 0.12, depth)
  for (const s of [-1, 1]) {
    k.box(graphite, 1.32 * s, 2.938, 0, 0.29, 0.128, 2.29)
    k.light(0xfff6e1, 1.32 * s, 2.868, 0, 0.255, 0.043, 2.216)
    paint.box(0x585c5f, s * 1.17, -0.007, 0, 0.008, 0.004, depth)
    paint.box(0x585c5f, 0, -0.006, s * 1.17, width, 0.004, 0.008)
  }
  // Low caster chest tucked between the bench and the wall.
  for (const s of [-1, 1]) {
    k.add('pipe', graphite, [-2.076 + s * 0.305, 0.078, -1.741], [0.144, 0.074, 0.144], [Math.PI / 2, 0, 0])
  }
  k.box(red, -2.076, 0.587, -1.928, 0.862, 0.916, 0.575)
  k.box(graphite, -2.076, 1.057, -1.928, 0.886, 0.084, 0.603)
  for (let j = 0; j < 6; j++) {
    k.box(0x711c21, -2.076, 0.25 + j * 0.14, -1.635, 0.8, 0.127, 0.026)
    k.box(0x8a2835, -2.076, 0.25 + j * 0.14, -1.607, 0.784, 0.11, 0.038)
    k.box(steel, -2.076, 0.288 + j * 0.14, -1.575, 0.722, 0.021, 0.037)
  }
  k.shade(-2.076, -1.829, 1.84, 1.36, -0.004)
  for (let i = 0; i < 3; i++) {
    k.add('ring', 0x1c2228, [2.425, 0.124 + i * 0.25, -2.164], [0.77, 0.77, 1.32], [Math.PI / 2, 0, 0])
    k.add('pipe', 0x30353b, [2.425, 0.124 + i * 0.25, -2.164], [0.696, 0.213, 0.696])
  }
  k.shade(2.425, -2.164, 1.64, 1.55, -0.004)
  // Painted corner marks keep the inspection area visible in orbit.
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      paint.box(0xe9af43, x * 0.476, -0.004, z * 0.71, 0.205, 0.003, 0.029)
      paint.box(0xe9af43, x * 0.564, -0.004, z * 0.604, 0.029, 0.003, 0.183)
    }
  // A coiled lead hangs on the return wall by the bench.
  k.place(0, 0, Math.PI / 2)
  k.box(steel, 1.622, 0.816, -2.834, 0.079, 0.117, 0.207)
  for (const r of [0.328, 0.28, 0.232, 0.184])
    k.add('ring', 0x1c272e, [1.622, 0.543, -2.777], [r * 2, r * 2, 0.382])
  k.box(0x1c272e, 1.325, 0.414, -2.754, 0.029, 0.228, 0.035)
  k.box(0xe9a447, 1.325, 0.284, -2.754, 0.06, 0.16, 0.061)
  k.place()
  const props = k.finish('Workshop fittings')
  const markings = paint.finish('Floor markings')
  props.add(markings)
  props.traverse((o) => {
    o.castShadow = false
    o.receiveShadow = false
    if (o instanceof T.Mesh && o.material.isMeshStandardMaterial) {
      o.material = o.material.clone()
      o.material.color.setScalar(0.63)
    }
  })
  room.add(props)
  // Keep the floor and furniture fixed as the eye travels. Below the slab,
  // open just the pit edges that would obstruct the line of sight.
  function update(camera: T.Camera, wire: boolean) {
    const p = camera.position
    room.visible = !wire
    underside.visible = p.y <= 0
    floor.visible = markings.visible = p.y > 0
    if (underside.visible) {
      for (const { wall, normal, depth } of sides) wall.visible = p.dot(normal) < depth - 0.09
    }
  }
  return { room, update }
}
