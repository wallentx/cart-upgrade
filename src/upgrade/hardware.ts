import * as T from 'three'
import { Part, finish, pi, sides, type V } from '../geometry.ts'
import type { Pack } from './scenario.ts'

// Model each item in its own datum, in decimetres. The battery datum is the
// centre of the base. Gearboxes pivot on the centre of the output bore.
export function createHardware() {
  const ink = finish('Black polypropylene', 0x14171d, 0.36),
    edge = finish('Molded edges', 0x31353b, 0.4),
    black = finish('Cable sheath', 0x0a0c11, 0.65),
    silver = finish('Motor steel', 0xbac1ca, 0.32, 0.77),
    brass = finish('Brass contacts', 0xcc9f5d, 0.32, 0.63),
    white = finish('Nylon', 0xeee9d8, 0.47),
    blue = finish('Blue connector', 0x057cd3, 0.34),
    green = finish('Circuit board', 0x007863, 0.46),
    red = finish('Positive', 0xe0252f, 0.38),
    orange = finish('Safety orange', 0xfa7924, 0.45)
  const items: Part[] = []
  function create(name: string, ref: string, scope: string) {
    const p = new Part(name, [0, 0, 0], [0, 0, 0], '24V concept')
    p.userData = { ref, scope }
    items.push(p)
    return p
  }
  const lithium = create(
    '24V 12Ah lithium pack',
    '80042',
    'Photo dimensions, folding handle and leads approximate',
  )
  // Listing image shows 8.5 in wide, 4.2 deep, 4.5 high. Handle is additional.
  const [w, d, h] = [8.5, 4.2, 4.5].map((n) => n * 0.254)
  lithium.box(ink, [w - 0.155, h - 0.24, d - 0.105], [0, (h - 0.24) / 2, 0], 0.05)
  lithium.box(ink, [w, 0.259, d], [0, h - 0.1295, 0], 0.039)
  lithium.box(edge, [w - 0.019, 0.032, d - 0.022], [0, h - 0.245, 0], 0.01)
  for (const s of sides) {
    for (const z of [-0.397, -0.224, 0.224, 0.397])
      lithium.box(edge, [0.149, 0.034, 0.061], [s * (w / 2 - 0.077), h + 0.006, z], 0.01)
    lithium.box(edge, [0.219, 0.08, 0.212], [s * 0.482, h + 0.012, 0], 0.03)
    lithium.cyl(black, 0.064, 0.196, [s * 0.482, h + 0.041, 0])
    lithium.span(ink, [s * 0.481, h + 0.031, 0], [s * 0.481, h + 0.185, 0], 0.099, 0.139, 0.025)
    lithium.span(ink, [s * 0.481, h + 0.179, 0], [s * 0.353, h + 0.297, 0], 0.103, 0.139, 0.026)
  }
  lithium.box(ink, [0.751, 0.099, 0.139], [0, h + 0.297, 0], 0.026)
  lithium.box(black, [1.24, 0.491, 0.017], [0, 0.481, 0.488], 0.006)
  for (const y of [0.273, 0.692]) lithium.box(white, [1.163, 0.065, 0.017], [0, y, 0.501])
  // Raised segmented 24 V marking on the battery face.
  for (const [x, n] of [
    [-0.379, 'abged'],
    [-0.157, 'fgbc'],
  ] as const) {
    for (const seg of n) {
      const idx = 'abcdefg'.indexOf(seg),
        horizontal = [0, 3, 6].includes(idx)
      lithium.box(
        green,
        [horizontal ? 0.143 : 0.032, horizontal ? 0.032 : 0.096, 0.018],
        [
          x + [0, 0.071, 0.071, 0, -0.071, -0.071, 0][idx],
          0.481 + [0.112, 0.057, -0.057, -0.112, -0.057, 0.057, 0][idx],
          0.504,
        ],
      )
    }
  }
  for (const s of sides)
    lithium.span(green, [0.069, 0.372, 0.504], [0.069 + s * 0.074, 0.594, 0.504], 0.033, 0.02)
  for (let i = 0; i < 4; i++) lithium.box(green, [0.046, 0.16, 0.02], [0.238 + i * 0.073, 0.476, 0.504])
  lithium.cyl(black, 0.08, 0.127, [0.491, 0.998, 0.541])
  lithium.tube(
    black,
    [
      [0.491, 0.998, 0.591],
      [0.581, 0.916, 0.736],
      [0.745, 0.694, 0.781],
      [0.963, 0.573, 0.776],
      [1.161, 0.566, 0.723],
    ],
    0.039,
  )
  for (let i = 0; i < 2; i++) {
    lithium.box(blue, [0.293, 0.089, 0.119], [1.281, 0.527 + i * 0.083, 0.723], 0.013)
    lithium.box(black, [0.013, 0.054, 0.071], [1.427, 0.527 + i * 0.083, 0.723])
  }
  lithium.tube(
    black,
    [
      [0.491, 0.998, 0.59],
      [0.725, 0.95, 0.64],
      [1.132, 0.826, 0.561],
    ],
    0.027,
  )
  lithium.cyl(black, 0.055, 0.187, [1.207, 0.826, 0.561], 'x')
  lithium.ring(silver, 0.032, 0.008, [1.301, 0.826, 0.561], 'x')
  const bundle = create(
    'Two 12V blocks · 24V bundle',
    '13882',
    'Combined pack envelope 6 × 6 × 3¾ in, internals unknown',
  )
  for (const s of sides) {
    bundle.box(ink, [0.754, 0.891, 1.524], [s * 0.384, 0.4455, 0], 0.024)
    bundle.box(edge, [0.754, 0.063, 1.524], [s * 0.384, 0.921, 0], 0.016)
    for (const k of sides) {
      bundle.box(k === 1 ? red : black, [0.16, 0.048, 0.159], [s * 0.384 + k * 0.237, 0.967, -0.572], 0.01)
      bundle.box(brass, [0.087, 0.038, 0.075], [s * 0.384 + k * 0.237, 1, -0.572], 0.009)
    }
  }
  bundle.tube(
    red,
    [
      [-0.147, 1, -0.572],
      [-0.092, 1.061, -0.48],
      [0.119, 1.062, -0.445],
      [0.147, 1, -0.572],
    ],
    0.023,
  )
  for (const s of sides)
    bundle.tube(
      s > 0 ? white : black,
      [
        [s * 0.621, 1, -0.572],
        [s * 0.574, 1.05, 0.053],
        [s * 0.257, 1.039, 0.639],
        [s * 0.074, 0.916, 0.958],
      ],
      0.019,
    )
  bundle.box(black, [0.327, 0.184, 0.293], [0, 0.905, 1.063], 0.027)
  for (const s of sides) bundle.box(edge, [0.089, 0.103, 0.055], [s * 0.078, 0.905, 1.212], 0.011)
  function adapter(li: boolean) {
    const p = create(
      li ? '29.4V 2A charger' : 'Kit charger',
      li ? '80042' : '13882',
      'Illustrative external accessory',
    )
    p.box(ink, [0.596, 0.348, 1.139], [0, 0.174, 0], 0.043)
    p.box(edge, [0.6, 0.026, 1.144], [0, 0.154, 0], 0.01)
    for (let i = 0; i < 6; i++) p.box(black, [0.38, 0.016, 0.026], [0, 0.348, i * 0.06 - 0.35])
    p.box(green, [0.047, 0.016, 0.067], [0.131, 0.348, 0.376], 0.009)
    p.tube(
      black,
      [
        [0, 0.15, 0.55],
        [0, 0.15, 0.86],
        [-0.339, 0.088, 0.882],
        [-0.607, 0.075, 0.65],
        [-0.62, 0.101, 0.224],
      ],
      0.025,
    )
    if (li) {
      p.cyl(black, 0.06, 0.24, [-0.62, 0.101, 0.154])
      p.cyl(silver, 0.028, 0.118, [-0.62, 0.101, -0.021])
    } else p.box(black, [0.298, 0.18, 0.23], [-0.62, 0.101, 0.133], 0.026)
    p.tube(
      black,
      [
        [0, 0.15, -0.55],
        [0, 0.14, -0.741],
        [0.41, 0.091, -0.81],
        [0.616, 0.089, -0.451],
      ],
      0.024,
    )
    p.box(ink, [0.18, 0.154, 0.244], [0.616, 0.091, -0.357], 0.024)
    for (const s of sides) p.box(silver, [0.019, 0.067, 0.133], [0.616 + s * 0.05, 0.091, -0.188])
    return p
  }
  const chargers = { '80042': adapter(true), '13882': adapter(false) }
  const packs: Record<Pack, Part> = { '80042': lithium, '13882': bundle }
  const shell = finish('FY composite', 0x475360, 0.43)
  const yellow = finish('Yellow lead', 0xf2ca21, 0.43)
  const gears = sides.map((s) => {
    const p = create(
      (s > 0 ? 'Left' : 'Right') + ' FY750 · RS775',
      '80088',
      '197 × 118.5 mm reference envelope. Coupler and fasteners estimated.',
    )
    // The plate is drawn on the Z/Y plane and mirrored about the vehicle centre.
    const plate = new T.Shape()
    plate.moveTo(-0.59, 0)
    plate.bezierCurveTo(-0.37, 0.41, -0.3, 0.503, -0.08, 0.524)
    plate.lineTo(0.343, 0.5925)
    plate.bezierCurveTo(1.16, 0.59, 1.38, 0.473, 1.38, -0.042)
    plate.bezierCurveTo(1.38, -0.48, 1.077, -0.577, 0.39, -0.5925)
    plate.lineTo(-0.127, -0.505)
    plate.bezierCurveTo(-0.372, -0.489, -0.49, -0.19, -0.59, 0)
    const hole = new T.Path()
    hole.absarc(0, 0, 0.09, 0, 2 * pi, true)
    plate.holes.push(hole)
    const extrude = (shape: T.Shape, width: number) =>
      new T.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false, curveSegments: 28 }).translate(
        0,
        0,
        -width / 2,
      )
    const disc = (r: number, inside: number, depth: number, x: number, m: T.Material) => {
      const path = new T.Shape()
      path.absarc(0, 0, r, 0, 2 * pi, false)
      const inner = new T.Path()
      inner.absarc(0, 0, inside, 0, 2 * pi, true)
      path.holes.push(inner)
      p.put(m, extrude(path, depth), [s * x, 0, 0], [0, -pi / 2, 0])
    }
    p.put(shell, extrude(plate, 0.282), [0, 0, 0], [0, -pi / 2, 0])
    p.put(edge, extrude(plate, 0.016), [s * 0.064, 0, 0], [0, -pi / 2, 0])
    disc(0.387, 0.09, 0.166, 0.175, shell)
    disc(0.315, 0.09, 0.041, 0.265, white)
    disc(0.133, 0.09, 0.054, 0.308, silver)
    disc(0.261, 0.171, 0.135, 0.337, white)
    for (let j = 0; j < 10; j++) {
      const a = (j * 2 * pi) / 10
      p.box(white, [0.147, 0.079, 0.084], [s * 0.343, 0.249 * Math.cos(a), 0.249 * Math.sin(a)], 0.014, [
        a,
        0,
        0,
      ])
    }
    for (const [y, z] of [
      [0.203, 0.429],
      [-0.209, 0.481],
    ]) {
      p.cyl(shell, 0.186, 0.078, [s * 0.158, y, z], 'x')
      p.cyl(edge, 0.08, 0.143, [s * 0.223, y, z], 'x')
      p.cyl(black, 0.027, 0.035, [s * 0.29, y, z], 'x')
    }
    for (const [y, z] of [
      [0, -0.493],
      [0.48, 0.24],
      [-0.471, 0.22],
      [0.43, 0.847],
      [-0.367, 0.966],
      [-0.035, 1.243],
    ]) {
      p.cyl(silver, 0.036, 0.022, [s * 0.149, y, z], 'x', 12)
      p.cyl(ink, 0.016, 0.026, [s * 0.15, y, z], 'x', 6)
    }
    // Inboard molded reinforcement web around the spindle and motor pad.
    const ribs: V[] = [
      [-s * 0.156, 0.195, 0.0],
      [-s * 0.156, 0.195, 0.372],
      [-s * 0.156, 0.409, 0.693],
      [-s * 0.156, -0.19, 0.939],
      [-s * 0.156, -0.19, 0.421],
      [-s * 0.156, -0.19, 0],
    ]
    for (let j = 1; j < ribs.length; j++) p.span(edge, ribs[j - 1], ribs[j], 0.026, 0.03, 0.006)
    p.span(edge, ribs[1], ribs[4], 0.026, 0.03, 0.006)
    disc(0.201, 0.165, 0.033, -0.157, edge)
    for (const [y, z] of [
      [0.19, 0.371],
      [-0.19, 0.421],
      [-0.19, 0.94],
      [0.074, 0.609],
    ]) {
      p.cyl(edge, 0.057, 0.042, [-s * 0.157, y, z], 'x', 16)
      p.cyl(black, 0.017, 0.014, [-s * 0.178, y, z], 'x', 10)
    }
    const cy = 0.096,
      cz = 1.048
    p.cyl(shell, 0.283, 0.258, [-s * 0.26, cy, cz], 'x')
    p.cyl(silver, 0.2215, 0.614, [-s * 0.635, cy, cz], 'x', 48)
    for (const x of [0.444, 0.874, 0.945]) p.cyl(edge, 0.224, 0.02, [-s * x, cy, cz], 'x')
    for (let i = 0; i < 6; i++) {
      const a = (i * pi) / 3
      p.box(
        black,
        [0.127, 0.01, 0.087],
        [-s * 0.776, cy + 0.221 * Math.cos(a), cz + 0.221 * Math.sin(a)],
        0.004,
        [a, 0, 0],
      )
      p.cyl(ink, 0.033, 0.027, [-s * 0.959, cy + 0.144 * Math.cos(a), cz + 0.144 * Math.sin(a)], 'x')
    }
    p.cyl(silver, 0.079, 0.081, [-s * 0.983, cy, cz], 'x')
    for (const k of sides) {
      p.box(brass, [0.071, 0.033, 0.054], [-s * 0.98, cy + k * 0.123, cz], 0.007)
      p.tube(
        k > 0 ? green : yellow,
        [
          [-s, cy + k * 0.123, cz],
          [-s * 1.062, 0.132 + k * 0.066, cz + 0.054],
          [-s * 1.14, 0.15 + k * 0.028, cz + 0.188],
          [-s * 1.17, 0.123 + k * 0.026, cz + 0.34],
        ],
        0.016,
      )
    }
    p.box(white, [0.124, 0.128, 0.195], [-s * 1.17, 0.123, cz + 0.416], 0.015)
    return p
  })
  // HY2005RX-24V/40A. Socket count and sunburst vents follow the seller photo.
  const board = create(
    'HY2005RX-24V/40A',
    '96033',
    'Photographic proportions. Case and plug sizes estimated.',
  )
  board.box(ink, [1, 0.159, 1.182], [0, 0.092, 0], 0.036)
  board.box(blue, [0.901, 0.037, 1.04], [0, 0.174, 0], 0.012)
  board.box(edge, [0.64, 0.314, 1.223], [-0.061, 0.28, 0], 0.036)
  board.box(ink, [0.574, 0.014, 0.454], [-0.064, 0.438, -0.301], 0.006)
  for (let i = 0; i < 32; i++) {
    const a = (i * pi) / 16
    board.box(
      black,
      [0.018, 0.013, 0.186],
      [-0.061 + 0.19 * Math.sin(a), 0.441, 0.281 + 0.19 * Math.cos(a)],
      0.005,
      [0, a, 0],
    )
  }
  for (let i = 0; i < 3; i++) {
    const z = -0.063 + 0.158 * i
    board.box(ink, [0.214, 0.16, 0.13], [0.374, 0.211, z], 0.015)
    board.box(black, [0.167, 0.022, 0.091], [0.391, 0.293, z])
    for (const s of sides) board.box(brass, [0.081, 0.023, 0.014], [0.401, 0.306, z + 0.026 * s])
  }
  for (const z of [-0.374, 0.016, 0.36]) {
    board.box(white, [0.089, 0.104, 0.213], [-0.428, 0.22, z], 0.01)
    for (let i = -2; i < 3; i++) board.box(edge, [0.034, 0.014, 0.019], [-0.428, 0.273, z + 0.035 * i])
  }
  board.box(white, [0.164, 0.145, 0.158], [0.373, 0.24, -0.339], 0.02)
  for (const x of [-0.445, 0.445])
    for (const z of [-0.534, 0.534]) board.cyl(silver, 0.031, 0.052, [x, 0.18, z], 'y', 8)
  for (let i = 0; i < 4; i++) {
    const x = -0.267 + i * 0.133
    board.box(edge, [0.101, 0.013, 0.088], [x, 0.452, -0.45])
    board.box(white, [0.059, 0.009, 0.013], [x, 0.46, -0.45])
    board.box(white, [0.417 - i * 0.041, 0.005, 0.016], [-0.083, 0.449, -0.347 + i * 0.05])
  }
  const remote = create(
    'Parent remote · candidate',
    'Unverified',
    'Illustrative handset. Pairing and inclusion unconfirmed.',
  )
  remote.box(white, [1.296, 0.276, 0.631], [0, 0.158, 0], 0.138)
  for (const s of sides) {
    remote.box(white, [0.424, 0.296, 0.744], [s * 0.484, 0.158, 0.073], 0.144, [0, s * 0.281, 0])
    remote.cyl(ink, 0.174, 0.071, [s * 0.381, 0.31, -0.014], 'y')
    for (const k of sides)
      remote.box(
        edge,
        [0.1, 0.047, 0.083],
        [s * 0.381 + (s > 0 ? 0.09 * k : 0), 0.354, -0.014 + (s < 0 ? 0.085 * k : 0)],
        0.016,
      )
  }
  remote.cyl(red, 0.069, 0.04, [0, 0.309, 0.047], 'y')
  for (let j = -1; j < 2; j++) remote.cyl(green, 0.017, 0.014, [j * 0.061, 0.302, -0.103], 'y')
  const fuse = create('DC inline fuse holder', 'Protection concept', 'No fuse rating specified')
  fuse.box(ink, [0.372, 0.157, 0.218], [0, 0.079, 0], 0.026)
  fuse.box(orange, [0.284, 0.071, 0.17], [0, 0.178, 0], 0.017)
  for (const s of sides) fuse.cyl(red, 0.029, 0.174, [s * 0.25, 0.078, 0], 'x')
  const regulator = create(
    '12V supply interface',
    'Control concept',
    'Auxiliary supply and compatible steering control still required',
  )
  regulator.box(edge, [0.559, 0.204, 0.44], [0, 0.107, 0], 0.029)
  for (let i = -3; i <= 3; i++) regulator.box(silver, [0.036, 0.092, 0.38], [i * 0.069, 0.24, 0], 0.008)
  for (const s of sides) regulator.box(white, [0.092, 0.096, 0.221], [s * 0.293, 0.109, 0], 0.011)
  for (const item of items) {
    item.bake()
    item.scale.setScalar(0.1)
  }
  return { items, packs, chargers, gears, board, remote, fuse, regulator }
}

// A neutral, uninstalled parts tray, independent of the stock GLB.
export function createUpgradeKit() {
  const kit = createHardware()
  const root = new T.Group()
  root.name = '24V upgrade candidates'
  root.userData = {
    units: 'metres',
    scope:
      'Visual references only. Alternative batteries, assumed clearances and unverified electrical compatibility.',
  }
  const layout: [Part, V][] = [
    [kit.gears[0], [-0.34, 0.065, -0.24]],
    [kit.gears[1], [-0.038, 0.065, -0.24]],
    [kit.board, [0.107, 0, -0.193]],
    [kit.remote, [0.294, 0, -0.193]],
    [kit.packs['80042'], [-0.256, 0, 0.066]],
    [kit.chargers['80042'], [-0.032, 0, 0.065]],
    [kit.packs['13882'], [0.125, 0, 0.065]],
    [kit.chargers['13882'], [0.31, 0, 0.065]],
    [kit.fuse, [-0.097, 0, 0.242]],
    [kit.regulator, [0.021, 0, 0.242]],
  ]
  for (const [p, v] of layout) {
    p.position.set(...v)
    root.add(p)
  }
  return root
}
