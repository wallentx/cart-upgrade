import * as T from 'three'
import { Part, panel, pi, sides, type V } from './geometry.ts'

export type AddPart = (name: string, origin: V, spread: V, system: string) => Part
type Finish = Record<'trim' | 'metal' | 'satin' | 'dark', T.Material>

// The two slots straddle the rear axle. Step 2 gives the relative positions
// of the splined outputs, gear cases, motor cans and inward frame members.
export const rear = { caseX: 2.02, braceX: 1.53, offset: 0.69, motorHeight: 1.698, motorEnd: 1.143 }
export const steeringAxis = { hub: [0, 4.78, 0.15] as V, link: [0, 1.129, 3.037] as V }
export const rake = -Math.atan2(
  steeringAxis.link[2] - steeringAxis.hub[2],
  steeringAxis.hub[1] - steeringAxis.link[1],
)

// Annular parts leave an actual bore for the axle, including in the exported GLB.
function sleeve(radius: number, length: number, bore = 0.085) {
  const shape = new T.Shape()
  shape.absarc(0, 0, radius, 0, 2 * pi, false)
  const hole = new T.Path()
  hole.absarc(0, 0, bore, 0, 2 * pi, true)
  shape.holes.push(hole)
  return new T.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false, curveSegments: 18 }).translate(
    0,
    0,
    -length / 2,
  )
}

export function rearDrive(part: AddPart, f: Finish, axleY: number, z: number) {
  const { trim, metal, satin, dark } = f
  const carrier = part('Rear gearbox frame', [0, 0, z], [0, -0.54, -1.12], 'Frame')
  carrier.cyl(trim, 0.084, 2 * rear.braceX, [0, 0.887, 0], 'x')
  for (const s of sides) {
    const side = s > 0 ? 'Left' : 'Right',
      x = s * rear.braceX
    // Low cradle, swept front legs, bolted rear feet and a transverse pivot.
    carrier.span(trim, [x, 0.887, 0], [x, 1.86, -1.073], 0.19, 0.17, 0.039)
    carrier.span(trim, [x, 0.887, 0], [x, 1.294, 0.966], 0.19, 0.17, 0.039)
    carrier.span(trim, [x, 1.294, 0.966], [x, 1.62, 1.275], 0.19, 0.17, 0.039)
    carrier.box(trim, [0.347, 0.149, 0.292], [x, 1.952, -1.073], 0.037)
    carrier.cyl(metal, 0.083, 0.094, [x, 1.861, -1.073], 'y', 6)
    carrier.cyl(satin, 0.126, 0.313, [x, 1.581, 1.277], 'x')
    carrier.cyl(metal, 0.063, 0.346, [x, 1.581, 1.277], 'x', 6)
    carrier.box(trim, [0.23, 0.421, 0.246], [x, 1.094, 0], 0.052)
    carrier.put(trim, sleeve(0.195, 0.354), [s * 1.624, axleY, 0], [0, pi / 2, 0])

    const g = part(side + ' gearbox', [s * rear.caseX, axleY, z], [s * 1.34, -0.378, -1.38], 'Drive')
    const y = rear.motorHeight - axleY
    g.put(trim, sleeve(0.409, 0.404), [0, 0, 0], [0, pi / 2, 0])
    // In this plane, horizontal coordinates follow +Z and vertical ones follow +Y.
    g.put(
      trim,
      panel(
        [
          [0.185, -0.328],
          [0.717, -0.18],
          [0.931, 0.084],
          [0.931, 0.441],
          [0.77, 0.565],
          [0.507, 0.529],
          [0.172, 0.324],
        ],
        0.366,
        0.02,
      ),
      [0, 0, 0],
      [0, -pi / 2, 0],
    )
    g.put(trim, sleeve(0.364, 0.036), [s * 0.217, 0, 0], [0, pi / 2, 0])
    g.put(trim, sleeve(0.273, 0.259), [s * 0.354, 0, 0], [0, pi / 2, 0])
    for (let i = 0; i < 10; i++) {
      const a = (2 * pi * i) / 10
      g.box(satin, [0.234, 0.092, 0.087], [s * 0.366, 0.279 * Math.cos(a), 0.279 * Math.sin(a)], 0.008, [
        a,
        0,
        0,
      ])
    }
    for (const [v, w] of [
      [-0.256, 0.141],
      [0.226, -0.196],
      [0.764, 0.404],
      [0.783, 0.025],
    ]) {
      g.cyl(metal, 0.036, 0.047, [s * 0.201, w, v], 'x', 6)
    }
    const motor = part(
      side + ' rear motor',
      [s * rear.motorEnd, rear.motorHeight, z + rear.offset],
      [s * 0.58, -0.76, -0.69],
      'Drive',
    )
    motor.cyl(dark, 0.163, 0.095, [s * 0.048, 0, 0], 'x')
    motor.cyl(metal, 0.178, 0.55, [s * 0.37, 0, 0], 'x')
    motor.cyl(dark, 0.181, 0.066, [s * 0.661, 0, 0], 'x')
    motor.box(dark, [0.078, 0.122, 0.232], [-s * 0.003, 0, 0], 0.018)
    motor.cyl(dark, 0.117, 0.034, [s * 0.012, 0, 0], 'x')
    for (const k of sides) {
      motor.box(metal, [0.068, 0.045, 0.053], [-s * 0.029, 0, k * 0.086], 0.007)
      for (let j = -1; j <= 1; j++)
        motor.box(dark, [0.101, 0.014, 0.035], [s * 0.166, k * 0.176, j * 0.056], 0.005, [
          k * j * 0.313,
          0,
          0,
        ])
    }
  }
}

export function driverControls(part: AddPart, f: Finish, steering: Part) {
  const { trim, metal, satin, dark } = f
  // A straight column and two concentric sockets replace intersecting shaft segments.
  steering.rotation.x = rake
  steering.cyl(trim, 0.177, 1.14, [0, -0.685, 0], 'y')
  steering.cyl(satin, 0.212, 0.147, [0, -1.185, 0], 'y')
  steering.cyl(metal, 0.052, 0.456, [0, -1.079, 0], 'x', 6)
  const column = part('Steering column', steeringAxis.hub, [0, 0.45, 0.25], 'Drive')
  column.rotation.x = rake
  const distance = new T.Vector3(...steeringAxis.hub).distanceTo(new T.Vector3(...steeringAxis.link))
  column.cyl(metal, 0.072, distance - 1.255, [0, -(distance + 1.255) / 2, 0], 'y')
  column.put(trim, sleeve(0.218, 0.76, 0.085), [0, -1.661, 0], [pi / 2, 0, 0])
  column.put(trim, sleeve(0.26, 0.061, 0.087), [0, -1.335, 0], [pi / 2, 0, 0])
  column.put(trim, sleeve(0.139, 0.44, 0.08), [0, -3.446, 0], [pi / 2, 0, 0])
  // The driver looks toward +Z, so their right foot is at negative X.
  // Local +Z climbs from the heel pivot towards the front of the vehicle.
  const pedal = part('Foot pedal', [-1.17, 2.22, 0.177], [-0.48, 0.67, 0.18], 'Drive')
  pedal.box(dark, [0.575, 0.092, 0.976], [0, 0.047, 0.348], 0.04)
  pedal.cyl(metal, 0.078, 0.536, [0, 0.143, 0.014], 'x')
  pedal.box(dark, [0.3, 0.222, 0.279], [0, 0.18, 0.492], 0.032)
  const angle = -0.366
  const point = (h: number, l: number): V => [
    0,
    0.151 + h * Math.cos(angle) - l * Math.sin(angle),
    0.014 + h * Math.sin(angle) + l * Math.cos(angle),
  ]
  pedal.box(trim, [0.48, 0.106, 0.756], point(0, 0.366), 0.045, [angle, 0, 0])
  for (let i = 1; i <= 7; i++)
    pedal.box(dark, [0.393, 0.026, 0.036], point(0.057, i * 0.09), 0.009, [angle, 0, 0])
}
