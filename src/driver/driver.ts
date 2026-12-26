import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { at, finish, pi, sides, type V } from '../geometry.ts'
import type { createRideOnModel } from '../model.ts'
import type { loadDriverTextures } from './textures.ts'

type Truck = ReturnType<typeof createRideOnModel>
export type Portrait = Awaited<ReturnType<typeof loadDriverTextures>>
type Ring = [height: number, halfWidth: number, front: number, back: number]
const up = at([0, 1, 0])
const v = new T.Vector3()

// The driver is in metres, independent of the truck's decimetre modeling frame.
export const stature = 1.8542
const arm = 0.274,
  forearm = 0.248
const skin = finish('Skin', 0xae7e6f, 0.81)
const ear = finish('Ear', 0xa16657, 0.83)
const jeans = finish('Indigo denim', 0x263650, 0.9)
const hem = finish('Rolled hem', 0x435475, 0.84)
const rubber = finish('Sole', 0xe8e4d8, 0.89)
const leather = finish('Sneakers', 0x26313e, 0.68)
const button = finish('Shirt buttons', 0xdad3bf, 0.62)
const hair = finish('Hair', 0x221f23, 0.94)

// Each closed cross-section has its own front and rear contours. The seam
// runs along the spine. The face atlas is registered to the same latitudes.
function loft(rings: Ring[], steps = 14, face = false) {
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  for (const [j, [y, w, front, back]] of rings.entries()) {
    for (let i = 0; i <= steps; i++) {
      const u = i / steps,
        theta = (u - 0.5) * 2 * pi
      const c = Math.cos(theta),
        x = w * Math.sin(theta)
      const center = (front + back) / 2
      let z = center + ((front - back) / 2) * Math.sign(c) * Math.abs(c) ** (face && c > 0 ? 0.67 : 1)
      if (face && c > 0) {
        // Brow, sockets, bridge, tip, cheekbones and lips.
        const bump = (dx: number, dy: number, rx: number, ry: number) =>
          Math.exp(-(((x - dx) / rx) ** 2 + ((y - dy) / ry) ** 2))
        z +=
          0.026 * bump(0, 0.152, 0.017, 0.017) +
          0.013 * bump(0, 0.18, 0.012, 0.034) +
          0.006 * bump(0, 0.121, 0.034, 0.014) +
          0.006 * bump(0, 0.09, 0.039, 0.018)
        for (const s of sides)
          z +=
            0.007 * bump(s * 0.036, 0.208, 0.034, 0.013) -
            0.007 * bump(s * 0.034, 0.187, 0.022, 0.013) +
            0.006 * bump(s * 0.048, 0.166, 0.024, 0.018)
      }
      pos.push(x, y, z)
      uv.push(u, (y - rings[0][0]) / (rings.at(-1)![0] - rings[0][0]))
      if (i < steps && j + 1 < rings.length) {
        const a = j * (steps + 1) + i,
          b = a + steps + 1
        idx.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function mesh(parent: T.Object3D, name: string, g: T.BufferGeometry, m: T.Material, p: V = [0, 0, 0]) {
  const o = new T.Mesh(g, m)
  o.name = name
  o.position.set(...p)
  parent.add(o)
  return o
}
function ball(parent: T.Object3D, name: string, m: T.Material, p: V, r: V) {
  const o = mesh(parent, name, new T.SphereGeometry(1, 12, 9), m, p)
  o.scale.set(...r)
  return o
}
function box(parent: T.Object3D, name: string, m: T.Material, p: V, size: V, r = 0.004) {
  return mesh(parent, name, new RoundedBoxGeometry(...size, 1, r), m, p)
}
function between(o: T.Object3D, a: T.Vector3, b: T.Vector3) {
  const axis = v.subVectors(b, a)
  o.scale.y = axis.length()
  o.quaternion.setFromUnitVectors(up, axis.normalize())
  o.position.copy(a).lerp(b, 0.5)
}
function tube(parent: T.Object3D, name: string, m: T.Material, r1: number, r2: number) {
  return mesh(parent, name, new T.CylinderGeometry(r2, r1, 1, 12), m)
}
function group(parent: T.Object3D, name: string, p: V = [0, 0, 0]) {
  const g = new T.Group()
  g.name = name
  g.position.set(...p)
  parent.add(g)
  return g
}

function makeHead(parent: T.Group, portrait?: Portrait) {
  const head = group(parent, 'Head', [0, 0.544, 0.034])
  const mat = finish('Portrait', 0xffffff, 0.86)
  if (portrait) {
    mat.map = portrait.face
    // The portrait already carries some illumination. Keep detail in shadow.
    mat.emissiveMap = portrait.face
    mat.emissive.setScalar(0.24)
  } else mat.color.copy(skin.color)
  const profile: Ring[] = [
    [0.022, 0.003, 0.087, 0.081],
    [0.03, 0.032, 0.101, 0.05],
    [0.044, 0.05, 0.107, 0.019],
    [0.067, 0.06, 0.109, -0.016],
    [0.084, 0.067, 0.11, -0.047],
    [0.105, 0.073, 0.108, -0.068],
    [0.12, 0.075, 0.106, -0.074],
    [0.137, 0.077, 0.103, -0.08],
    [0.146, 0.078, 0.1, -0.086],
    [0.153, 0.079, 0.099, -0.089],
    [0.16, 0.08, 0.099, -0.092],
    [0.17, 0.081, 0.098, -0.097],
    [0.187, 0.083, 0.096, -0.099],
    [0.198, 0.085, 0.099, -0.103],
    [0.209, 0.085, 0.103, -0.104],
    [0.226, 0.084, 0.102, -0.104],
    [0.248, 0.082, 0.093, -0.099],
    [0.267, 0.074, 0.082, -0.086],
    [0.284, 0.062, 0.062, -0.067],
    [0.299, 0.044, 0.042, -0.046],
    [0.307, 0.019, 0.018, -0.022],
    [0.31, 0.001, 0.001, -0.001],
  ]
  mesh(head, 'Face and beard', loft(profile, 38, true), mat)
  // A swept hair cap fills the unseen side without duplicating facial features.
  ball(head, 'Crown', hair, [0, 0.236, -0.039], [0.079, 0.066, 0.065])
  for (const s of sides) {
    ball(head, 'Ear', skin, [s * 0.084, 0.164, -0.002], [0.014, 0.033, 0.02]).rotation.z = -s * 0.15
    ball(head, 'Ear fold', ear, [s * 0.092, 0.166, 0.006], [0.007, 0.022, 0.012])
    for (let i = 0; i < 5; i++) {
      const tuft = ball(
        head,
        'Hair lock',
        hair,
        [s * (0.007 + i * 0.011), 0.305 - i * i * 0.00114, 0.012],
        [0.016, 0.009, 0.035],
      )
      tuft.rotation.x = 0.15
      tuft.rotation.y = -0.28
    }
  }
  return head
}

// The stock footwell is only about 18 cm deep between seat and dashboard.
// Tuck the heels under the cuffs and taper the toe boxes under the dash.
function leg(root: T.Group, s: number) {
  const onPedal = s < 0
  const shoe = group(root, onPedal ? 'Right shoe · pedal' : 'Left shoe · floor', [s * 0.128, 0.229, 0])
  const sole = group(shoe, 'Sneaker', [0, onPedal ? 0.043 : 0.007, onPedal ? 0.043 : 0.055])
  sole.rotation.x = onPedal ? -0.226 : 0
  box(sole, 'Outsole', rubber, [0, 0, 0], [0.086, 0.011, 0.142], 0.005)
  box(sole, 'Toe box', leather, [0, 0.013, 0], [0.083, 0.019, 0.14], 0.011)
  box(sole, 'Heel', leather, [0, 0.033, -0.039], [0.078, 0.066, 0.053], 0.013)
  box(sole, 'Tongue', leather, [0, 0.038, -0.015], [0.078, 0.022, 0.077], 0.012).rotation.x = 0.391
  for (let j = 0; j < 4; j++) {
    box(
      sole,
      'Laces',
      rubber,
      [0, 0.056 - j * 0.006, -0.019 + 0.013 * j],
      [0.055, 0.006, 0.006],
      0.002,
    ).rotation.x = 0.39
  }
  const hip = at([s * 0.09, 0.43, -0.15])
  const ankle = at([s * 0.09, 0.333, 0.004])
  const knee = ball(root, 'Raised knee', jeans, [0, 0, 0], [0.074, 0.076, 0.077]).position
  const thigh = tube(root, 'Jeans · thigh', jeans, 0.082, 0.071)
  const shin = tube(root, 'Jeans · shin', jeans, 0.054, 0.033)
  const cuff = tube(root, 'Denim cuff', hem, 0.05, 0.05)
  const sock = tube(root, 'Ankle sock', rubber, 0.036, 0.033)
  const upper = 0.444,
    lower = 0.477
  const a = new T.Vector3(),
    b = new T.Vector3()
  return (lift: number) => {
    hip.y = 0.43 + lift * 0.65
    hip.z = -0.15 - lift * 0.28
    // Intersect two circles in the vertical plane of the flared knee.
    // Keep the knees clear of the forearms as the seat rises.
    knee.x = s * (0.413 - lift * 0.02)
    const dy = ankle.y - hip.y,
      dz = ankle.z - hip.z,
      d = Math.hypot(dy, dz)
    const r = upper ** 2 - (knee.x - hip.x) ** 2,
      t = lower ** 2 - (knee.x - ankle.x) ** 2
    const along = (r - t + d * d) / (2 * d),
      across = Math.sqrt(Math.max(0, r - along * along))
    knee.y = hip.y + (dy * along + dz * across) / d
    knee.z = hip.z + (dz * along - dy * across) / d
    between(thigh, hip, knee)
    between(shin, knee, a.copy(ankle).lerp(knee, 0.049))
    between(cuff, a, b.copy(ankle).lerp(knee, 0.116))
    between(sock, a, b.copy(ankle).add(new T.Vector3(0, -0.031, 0)))
  }
}

function makeArm(root: T.Group, s: number, cloth: T.Material) {
  const upper = tube(root, 'Upper arm', skin, 0.056, 0.046)
  const sleeve = tube(root, 'Floral sleeve', cloth, 0.077, 0.068)
  const cuff = tube(root, 'Sleeve hem', cloth, 0.069, 0.069)
  const elbow = ball(root, 'Elbow', skin, [0, 0, 0], [0.046, 0.046, 0.046])
  const lower = tube(root, 'Forearm', skin, 0.043, 0.028)
  const wrist = ball(root, 'Wrist', skin, [0, 0, 0], [0.029, 0.029, 0.029]).position
  // The fingers curl around the rim, just above the horizontal spokes.
  const angle = 0.36
  const grip = at([s * 1.01 * Math.cos(angle), 0.241, 1.01 * Math.sin(angle)])
  const gripRotation = new T.Quaternion().setFromAxisAngle(up, -s * angle)
  const hand = group(root, 'Grip')
  ball(hand, 'Palm', skin, [s * 0.004, 0.008, -0.001], [0.032, 0.025, 0.038])
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * 0.016 - 0.007
    ball(hand, 'Finger', skin, [s * 0.023, -0.012, z], [0.012, 0.024, 0.0095]).rotation.z = -s * 0.16
    ball(hand, 'Fingertip', skin, [s * 0.009, -0.038, z], [0.019, 0.009, 0.0095]).rotation.z = s * 0.26
  }
  ball(hand, 'Thumb', skin, [-s * 0.018, -0.001, -0.003], [0.014, 0.015, 0.032]).rotation.y = s * 0.36

  // Solve the two arm segments to the wrist, keeping the elbow out to
  // the side and just above the thigh as the wheel turns.
  const axis = new T.Vector3(),
    bend = new T.Vector3(),
    joint = elbow.position,
    shoulder = new T.Vector3()
  const sleeveEnd = new T.Vector3(),
    seam = new T.Vector3()
  return (torso: T.Group, steering: T.Group) => {
    shoulder
      .set(s * 0.183, 0.48, -0.017)
      .applyQuaternion(torso.quaternion)
      .add(torso.position)
    steering.localToWorld(hand.position.copy(grip))
    root.worldToLocal(hand.position)
    hand.quaternion.copy(steering.quaternion).multiply(gripRotation)
    wrist.set(s * 0.004, 0.041, -0.009).add(hand.position)
    axis.subVectors(wrist, shoulder)
    const d = axis.length()
    axis.normalize()
    const along = (arm * arm - forearm * forearm + d * d) / (2 * d)
    bend.set(s, 0, 1.36).projectOnPlane(axis).normalize()
    joint
      .copy(shoulder)
      .addScaledVector(axis, along)
      .addScaledVector(bend, Math.sqrt(Math.max(0, arm * arm - along * along)))
    between(upper, shoulder, joint)
    between(lower, joint, wrist)
    between(sleeve, shoulder, sleeveEnd.copy(shoulder).lerp(joint, 0.68))
    between(cuff, seam.copy(shoulder).lerp(joint, 0.625), sleeveEnd)
  }
}

export function createDriver(truck: Truck, portrait?: Portrait) {
  const root = new T.Group()
  root.name = 'Driver'
  root.userData.statureMetres = stature
  const torso = group(root, 'Torso', [0, 0.395, -0.156])
  const fabric = finish('Printed cotton', 0xe8ebff, 0.92)
  const cloth = finish('Floral shirt', 0xf5f6ff, 0.9)
  if (portrait) {
    fabric.map = portrait.sleeve
    cloth.map = portrait.shirt
  }
  const body = mesh(
    torso,
    'Button-down',
    loft(
      [
        [0.014, 0.145, 0.048, -0.085],
        [0.043, 0.173, 0.061, -0.091],
        [0.098, 0.162, 0.082, -0.091],
        [0.169, 0.157, 0.105, -0.088],
        [0.233, 0.165, 0.12, -0.089],
        [0.341, 0.189, 0.139, -0.093],
        [0.425, 0.205, 0.131, -0.09],
        [0.498, 0.215, 0.095, -0.086],
        [0.533, 0.185, 0.084, -0.077],
        [0.56, 0.108, 0.072, -0.061],
        [0.567, 0.06, 0.054, -0.054],
      ],
      20,
    ),
    cloth,
  )
  body.receiveShadow = true
  const hips = ball(root, 'Seated hips', jeans, [0, 0.394, -0.156], [0.174, 0.091, 0.081])
  ball(torso, 'Neck', skin, [0, 0.568, 0.012], [0.059, 0.093, 0.056])
  const head = makeHead(torso, portrait)
  const legs = sides.map((s) => leg(root, s))
  const arms = sides.map((s) => {
    ball(torso, 'Shoulder seam', fabric, [s * 0.188, 0.486, 0], [0.076, 0.073, 0.083])
    const collar = box(torso, 'Collar', fabric, [s * 0.062, 0.532, 0.079], [0.099, 0.075, 0.025], 0.008)
    collar.rotation.set(-0.19, -s * 0.29, -s * 0.54)
    return makeArm(root, s, fabric)
  })
  for (const [y, z] of [
    [0.479, 0.109],
    [0.387, 0.142],
    [0.305, 0.137],
    [0.215, 0.122],
    [0.133, 0.096],
    [0.058, 0.075],
  ])
    ball(torso, 'Button', button, [0, y, z], [0.006, 0.006, 0.004])
  // Lean back enough to reach the low wheel while keeping his gaze level.
  const recline = 0.165
  const roll = new T.Quaternion(),
    pitch = new T.Quaternion()
  function pose(steer: number, travel: number, speed: number, lift = 0) {
    root.rotation.z = truck.root.rotation.z
    torso.position.y = 0.395 + lift
    hips.position.y = 0.394 + lift
    for (const solve of legs) solve(lift)
    const motion = Math.min(1, Math.abs(speed) / 1.25)
    const bounce = Math.sin(travel * 5) * motion
    pitch.setFromAxisAngle(at([1, 0, 0]), -recline + 0.014 * bounce)
    roll.setFromAxisAngle(at([0, 0, 1]), -0.024 * steer)
    torso.quaternion.copy(roll).multiply(pitch)
    head.rotation.set(recline - 0.008 - 0.025 * bounce, 0.48 * steer, 0.106 + 0.018 * bounce)
    for (const solve of arms) solve(torso, truck.steering)
  }
  pose(0, 0, 0)
  return { root, pose, head }
}
