import { electrical } from './electrical.ts'
import { rearDrive, driverControls, steeringAxis } from './drive.ts'
import * as T from 'three'
import { Part, finish, panel, pi, sides, type V, type P } from './geometry.ts'

// Design units are decimetres. +Z points through the grille, +Y is up.
export const dimensions = { track: 6.12, wheelbase: 7.06, radius: 1.3384 }
export const red = 0xd40923
export function createRideOnModel() {
  const root = new T.Group()
  root.name = '12V Ride-On'
  root.scale.set(0.096, 0.103, 0.1)
  const parts: Part[] = []
  function part(label: string, origin: V, spread: V, system = 'Shell') {
    const p = new Part(label, origin, spread, system)
    parts.push(p)
    root.add(p)
    return p
  }
  const paint = finish('Candy red', red, 0.266, 0.08),
    trim = finish('Molded graphite', 0x202329, 0.43)
  const dark = finish('Recess', 0x080a0e, 0.74),
    satin = finish('Black satin', 0x101217, 0.32)
  const rubber = finish('Tire', 0x18191c, 0.71),
    grip = finish('Tread', 0x242529, 0.66)
  const metal = finish('Axle steel', 0x939aa3, 0.28, 0.78),
    alloy = finish('Reflector', 0xd0d6dc, 0.22, 0.68)
  const lens = finish('Lamp lens', 0xbfc5ca, 0.19, 0.47),
    amber = finish('Amber marker', 0xff8209, 0.25)
  const stop = finish('Tail lens', 0x9b0613, 0.18, 0.24),
    glass = finish('Mirror', 0x9ab5c9, 0.13, 0.55)
  const fabric = finish('Seat', 0x24262b, 0.66),
    belt = finish('Webbing', 0x101116, 0.91)
  const { track, wheelbase, radius } = dimensions
  const wheels: Part[] = [],
    knuckles: Part[] = []
  for (const end of sides)
    for (const s of sides) {
      const origin: V = [(s * track) / 2, radius, (end * wheelbase) / 2]
      const label = (end > 0 ? 'Front' : 'Rear') + (s > 0 ? ' left' : ' right')
      const wheel = part(label + ' wheel', origin, [s * 2, 0, end * 0.82], 'Wheels')
      wheels.push(wheel)
      // Opposite shoulder rows are offset by half a tooth. A fine rib runs down the center.
      for (let i = 0; i < 26; i++) {
        for (const side of sides) {
          const a = ((i + (side > 0 ? 0.5 : 0)) * 2 * pi) / 26
          const y = Math.cos(a),
            z = Math.sin(a)
          wheel.box(grip, [0.476, 0.123, 0.212], [side * 0.38, 1.298 * y, 1.298 * z], 0.018, [
            a,
            0,
            side * -0.085,
          ])
          wheel.box(rubber, [0.135, 0.257, 0.194], [side * 0.59, 1.164 * y, 1.164 * z], 0, [
            a,
            0,
            -side * 0.32,
          ])
        }
      }
      for (let i = 0; i < 94; i++) {
        const a = (i * 2 * pi) / 94
        wheel.box(grip, [0.298, 0.067, 0.052], [0, 1.298 * Math.cos(a), 1.298 * Math.sin(a)], 0, [a, 0, 0])
      }
      wheel.scale.y = 1 / 1.03
      wheel.ring(rubber, 0.928, 0.017, [s * 0.632, 0, 0], 'x')
      wheel.ring(trim, 0.682, 0.019, [s * 0.679, 0, 0], 'x')
      if (end > 0) knuckles.push(wheel)
      // A revolved casing gives a flat running surface and rounded shoulders.
      const section: P[] = [
        [0.73, -0.6],
        [0.85, -0.63],
        [1.01, -0.63],
        [1.12, -0.61],
        [1.2, -0.56],
        [1.25, -0.46],
        [1.275, -0.34],
        [1.275, 0.34],
        [1.25, 0.46],
        [1.2, 0.56],
        [1.12, 0.61],
        [1.01, 0.63],
        [0.85, 0.63],
        [0.73, 0.6],
        [0.73, -0.6],
      ]
      wheel.put(
        rubber,
        new T.LatheGeometry(
          section.map((p) => new T.Vector2(...p)),
          64,
        ),
        [0, 0, 0],
        [0, 0, pi / 2],
      )
      wheel.cyl(dark, 0.775, 1.11, [0, 0, 0], 'x', 48)
      wheel.ring(satin, 0.762, 0.07, [s * 0.608, 0, 0], 'x')
      wheel.cyl(trim, 0.235, 0.22, [s * 0.618, 0, 0], 'x')
      wheel.cyl(satin, 0.156, 0.06, [s * 0.747, 0, 0], 'x', 10)
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * pi) / 5,
          c = Math.cos(a),
          b = Math.sin(a)
        wheel.box(satin, [0.17, 0.651, 0.187], [s * 0.64, c * 0.458, b * 0.458], 0.038, [a, 0, 0])
        wheel.cyl(
          trim,
          0.047,
          0.045,
          [s * 0.752, 0.173 * Math.cos(a + 0.55), 0.173 * Math.sin(a + 0.55)],
          'x',
          6,
        )
      }
    }

  const frame = part('Chassis', [0, 0, 0], [0, 0, 0], 'Frame')
  frame.box(trim, [3.7, 0.18, 1.169], [0, 1.57, -0.1555], 0.055)
  frame.box(trim, [0.515, 0.18, 0.805], [-1.5925, 1.57, 0.695], 0.035)
  frame.box(trim, [2.827, 0.18, 0.805], [0.4365, 1.57, 0.695], 0.035)
  frame.box(trim, [3.33, 0.151, 1.286], [0, 1.562, -1.954], 0.053)
  for (const z of [-2.261, 1.337, 4.17]) frame.box(trim, [4.2, 0.235, 0.21], [0, 1.522, z], 0.039)
  frame.box(trim, [3.26, 0.235, 0.21], [-0.47, 1.522, -1.088], 0.032)
  frame.box(trim, [0.544, 0.235, 0.21], [1.828, 1.522, -1.088], 0.032)
  for (const s of sides) {
    frame.cyl(metal, 0.063, track, [0, radius, (s * wheelbase) / 2], 'x')
    frame.box(satin, [0.34, 0.38, 6.56], [s * 1.78, 1.424, 1.045], 0.05)
    // Split the central crossmember around the sloping column.
    frame.box(trim, [1.86, 0.21, 0.21], [s * 1.17, 1.522, 2.9], 0.039)
  }
  frame.box(trim, [4.54, 0.23, 0.36], [0, 1.31, 3.53], 0.04)
  const hardware = { trim, metal, satin, dark }
  rearDrive(part, hardware, radius, -wheelbase / 2)
  const body = part('Body tub', [0, 0, 0], [0, 0.5, 0])
  // Hollow engine bay, slotted floor and rear pockets give the moving parts clearance.
  // Leave an opening under the pedal switch for its cable.
  body.box(paint, [4.74, 0.52, 1.49], [0, 1.96, -0.269], 0.064)
  body.box(paint, [4.74, 0.52, 0.635], [0, 1.96, 1.0885], 0.064)
  body.box(paint, [1.078, 0.52, 0.442], [-1.831, 1.96, 0.623], 0.026)
  body.box(paint, [3.407, 0.52, 0.442], [0.6665, 1.96, 0.623], 0.026)
  body.box(paint, [4.74, 0.52, 1.414], [0, 1.96, 4.033], 0.09)
  body.box(paint, [4.74, 0.149, 2.076], [0, 2.071, -3.702], 0.052)
  for (const s of sides) {
    body.box(paint, [2.08, 0.52, 0.704], [s * 1.33, 1.96, 1.71], 0.042)
    body.box(paint, [2.08, 0.52, 0.483], [s * 1.33, 1.96, 3.133], 0.042)
    body.box(paint, [0.714, 0.52, 0.982], [s * 2.013, 1.96, 2.487], 0.052)
    body.box(paint, [0.403, 0.535, 1.646], [s * 2.185, 1.96, -1.698], 0.043)
    body.box(paint, [0.175, 1.76, 3.4], [s * 2.2725, 2.99, 3.11], 0.085)
    body.box(paint, [1.984, 0.861, 0.179], [s * 1.285, 2.552, 1.542], 0.053)
  }
  body.box(paint, [4.4, 1.76, 0.218], [0, 2.99, 4.675], 0.073)
  body.box(paint, [4.8, 1.72, 1.88], [0, 2.95, -3.92], 0.18)
  body.box(paint, [5.3, 0.72, 2.55], [0, 3.46, -3.885], 0.15)
  for (const s of sides) {
    body.box(paint, [0.38, 1.42, 4.6], [s * 2.41, 2.57, -0.54], 0.095)
    body.box(paint, [0.93, 0.36, 4.1], [s * 2.79, 1.92, -0.04], 0.1)
    for (const e of sides) {
      const guard = part(
        (e > 0 ? 'Front' : 'Rear') + (s > 0 ? ' left' : ' right') + ' fender',
        [s * 2.87, 0, e * 3.53],
        [s * 1.45, 0.9, e * 0.78],
      )
      const profile: P[] = [
        [-1.79, 1.84],
        [-1.42, 2.88],
        [-1.03, 3.27],
        [1.05, 3.27],
        [1.54, 2.95],
        [1.76, 2.61],
        [1.73, 2.38],
        [1.36, 2.79],
        [1.0, 3.0],
        [-0.93, 3.0],
        [-1.19, 2.73],
        [-1.56, 1.82],
      ]
      guard.put(paint, panel(profile, 1.47, 0.045), [0, 0, 0], [0, (-e * pi) / 2, 0])
    }
    const rail = part(s > 0 ? 'Left door rail' : 'Right door rail', [2.53 * s, 0, 0], [1.9 * s, 1, 0])
    rail.box(trim, [0.29, 0.27, 3.9], [0, 3.95, -0.51], 0.08)
    rail.box(trim, [0.29, 0.674, 0.519], [0, 3.56, 1.018], 0.044)
    for (let j = 0; j < 3; j++)
      rail.box(satin, [0.317, 0.433, 0.062], [0, 3.564, 0.87 + j * 0.136], 0.014, [-0.19, 0, 0])
    rail.box(trim, [0.28, 0.23, 3.25], [0, 3.2, -0.43], 0.065)
    for (const e of sides)
      rail.span(trim, [0, 3.84, -0.51 + e * 1.84], [0, 3.2, -0.43 + e * 1.56], 0.28, 0.3, 0.055)
  }
  const hood = part('Hood', [0, 0, 0], [0, 2, 1.44])
  hood.box(paint, [4.78, 0.55, 3.79], [0, 3.937, 3.198], 0.21)
  hood.box(paint, [2.83, 0.21, 3.32], [0, 4.166, 3.14], 0.1)
  const screen = part('Windshield', [0, 4.18, 1.46], [0, 1.95, 0.56])
  screen.rotation.x = -0.32
  screen.box(trim, [5.13, 0.2, 0.26], [0, 0.04, 0], 0.06)
  screen.box(trim, [4.67, 0.176, 0.22], [0, 1.39, 0], 0.055)
  for (const s of sides) screen.span(trim, [2.48 * s, 0.02, 0], [2.24 * s, 1.39, 0], 0.217, 0.23, 0.05)
  const rack = part('Rear frame', [0, 0, 0], [0, 1.91, -1.62])
  rack.box(trim, [4.73, 0.28, 0.31], [0, 5.83, -3.6], 0.084)
  for (const s of sides) {
    rack.span(trim, [2.17 * s, 3.72, -4.48], [2.17 * s, 5.82, -3.6], 0.32, 0.34, 0.08)
    rack.span(trim, [2.17 * s, 3.72, -2.96], [2.17 * s, 5.82, -3.6], 0.24, 0.27, 0.066)
    rack.box(trim, [0.84, 0.61, 0.44], [1.31 * s, 6.26, -3.6], 0.115)
  }
  const seat = part('Driver seat', [0, 0, 0], [0, 2.13, -0.36], 'Interior')
  seat.box(fabric, [4.04, 0.42, 2.51], [0, 2.73, -1.72], 0.2)
  const steering = part('Steering wheel', steeringAxis.hub, [0, 1.42, -0.32], 'Interior')
  driverControls(part, hardware, steering)
  steering.ring(trim, 1.01, 0.108, [0, 0, 0], 'y')
  steering.cyl(trim, 0.37, 0.3, [0, 0, 0], 'y')

  const face = part('Grille and headlights', [0, 0, 0], [0, 0.53, 1.74])
  face.box(paint, [4.72, 1.44, 0.5], [0, 3.26, 4.89], 0.195)
  face.box(dark, [2.98, 1.13, 0.18], [0, 3.277, 5.092], 0.087)
  for (let j = 0; j < 5; j++) {
    face.box(trim, [2.82, 0.101, 0.125], [0, 2.842 + j * 0.211, 5.176], 0.039)
    face.box(satin, [2.77, 0.037, 0.04], [0, 2.877 + j * 0.211, 5.237], 0.015)
  }
  for (let j = -4; j <= 4; j++) face.box(satin, [0.038, 1.04, 0.043], [j * 0.305, 3.28, 5.185])
  for (const s of sides) {
    const x = 1.862 * s
    face.cyl(satin, 0.445, 0.118, [x, 3.504, 5.118])
    face.ring(trim, 0.391, 0.06, [x, 3.504, 5.19])
    face.cyl(alloy, 0.345, 0.061, [x, 3.504, 5.213])
    face.ring(lens, 0.297, 0.031, [x, 3.504, 5.25])
    face.cyl(lens, 0.23, 0.068, [x, 3.504, 5.254], 'z', 32, 0.19)
    for (let i = -2; i <= 2; i++) face.box(alloy, [0.014, 0.29, 0.015], [x + i * 0.069, 3.504, 5.291])
    face.box(trim, [0.57, 0.206, 0.1], [x, 2.893, 5.127], 0.049)
    face.box(amber, [0.435, 0.127, 0.063], [x, 2.893, 5.186], 0.03)
    hood.box(satin, [0.348, 0.033, 1.18], [s * 1.635, 4.211, 2.55], 0.016)
    for (let j = 0; j < 6; j++)
      hood.box(trim, [0.32, 0.055, 0.055], [s * 1.635, 4.235, 2.07 + j * 0.19], 0.012)
    hood.box(trim, [0.18, 0.31, 0.26], [s * 2.363, 3.8, 3.984], 0.04)
    hood.box(satin, [0.151, 0.37, 0.1], [s * 2.436, 3.8, 3.984], 0.03)
    body.box(paint, [0.51, 1.33, 0.54], [s * 2.457, 3.57, 1.417], 0.076)
    body.box(trim, [0.29, 0.93, 0.242], [s * 2.574, 3.706, 1.264], 0.045)
    body.box(paint, [0.89, 0.74, 0.82], [s * 2.565, 3.475, -2.69], 0.102)
    for (let i = -8; i <= 8; i++) body.box(paint, [0.46, 0.055, 0.055], [s * 2.955, 2.097, i * 0.19], 0.013)
  }
  const bumper = part('Front bumper', [0, 0, 0], [0, 0.08, 2.67])
  bumper.box(trim, [5.02, 0.63, 0.716], [0, 2.365, 5.233], 0.092)
  bumper.box(satin, [2.48, 0.625, 0.197], [0, 2.326, 5.581], 0.083)
  bumper.box(dark, [1.64, 0.36, 0.052], [0, 2.324, 5.69], 0.025)
  for (let j = -1; j <= 1; j++) bumper.box(trim, [1.52, 0.042, 0.049], [0, 2.333 + j * 0.093, 5.723])
  bumper.box(trim, [3.56, 0.171, 0.23], [0, 2.07, 5.569], 0.044)
  bumper.tube(
    trim,
    [
      [-2.09, 2.564, 5.458],
      [-1.956, 2.807, 5.57],
      [-1.176, 3.267, 5.588],
      [-0.957, 3.336, 5.588],
      [0.957, 3.336, 5.588],
      [1.176, 3.267, 5.588],
      [1.956, 2.807, 5.57],
      [2.09, 2.564, 5.458],
    ],
    0.098,
    36,
  )
  for (const s of sides) {
    bumper.span(trim, [s * 1.29, 2.57, 5.44], [s * 0.865, 3.3, 5.59], 0.127, 0.146, 0.039)
    bumper.box(trim, [1.35, 0.63, 0.76], [s * 2.188, 2.393, 5.081], 0.093, [0, 0.4 * s, 0])
    bumper.box(satin, [0.82, 0.398, 0.127], [s * 2, 2.384, 5.557], 0.052, [0, 0.25 * s, 0])
    bumper.box(lens, [0.535, 0.154, 0.064], [s * 2, 2.381, 5.618], 0.028, [0, 0.25 * s, 0])
    for (const x of [1.07, 1.42, 2.552])
      for (const y of [2.195, 2.551])
        bumper.cyl(metal, 0.045, 0.055, [s * x, y, x > 2.5 ? 5.365 : 5.599], 'z', 6)
  }
  const tail = part('Tail panel', [0, 0, 0], [0, 0.48, -1.58])
  tail.box(paint, [5.32, 1.37, 0.45], [0, 2.918, -4.97], 0.149)
  tail.box(paint, [4.04, 1.175, 0.143], [0, 3.069, -5.183], 0.06)
  tail.box(trim, [1.03, 0.142, 0.101], [0, 3.514, -5.263], 0.03)
  tail.box(paint, [5.73, 0.53, 0.59], [0, 2.008, -5], 0.128)
  tail.box(satin, [3.92, 0.233, 0.27], [0, 1.889, -5.213], 0.06)
  for (const s of sides) {
    tail.box(satin, [0.52, 0.731, 0.11], [2.283 * s, 3.013, -5.17], 0.047)
    tail.box(stop, [0.437, 0.585, 0.08], [2.283 * s, 3.037, -5.238], 0.036)
    tail.box(lens, [0.401, 0.194, 0.032], [2.283 * s, 2.943, -5.289], 0.012)
    tail.box(trim, [0.752, 0.149, 0.1], [2.332 * s, 2.015, -5.295], 0.043)
    for (let j = 0; j < 3; j++) tail.box(trim, [0.371, 0.043, 0.043], [s * 1.83, 2.683 + 0.088 * j, -5.263])
  }
  for (let j = -10; j <= 10; j++) tail.box(trim, [0.053, 0.035, 0.193], [j * 0.153, 2.272, -5.193])
  for (let j = 1; j <= 4; j++) screen.box(trim, [4.8 - j * 0.076, 0.044, 0.073], [0, j * 0.265, 0.01])
  for (let j = -8; j <= 8; j++) screen.span(trim, [j * 0.27, 0.049, 0], [j * 0.244, 1.382, 0], 0.039, 0.06)
  for (const s of sides) {
    const mirror = part(s > 0 ? 'Left mirror' : 'Right mirror', [s * 2.5, 4.18, 1.375], [s * 2, 1.057, 0.68])
    mirror.rotation.y = s * -0.24
    mirror.span(satin, [0, -0.058, 0], [s * 0.246, 0.859, 0], 0.16, 0.2, 0.058)
    mirror.box(trim, [0.89, 0.733, 0.323], [s * 0.439, 0.966, 0], 0.125)
    mirror.box(satin, [0.782, 0.625, 0.115], [s * 0.439, 0.966, -0.128], 0.055)
    mirror.box(glass, [0.685, 0.527, 0.058], [s * 0.439, 0.966, -0.185], 0.028)
    mirror.box(satin, [0.681, 0.461, 0.078], [s * 0.439, 0.966, 0.145], 0.037)
    rack.box(trim, [0.32, 0.235, 0.22], [1.31 * s, 6.017, -3.6], 0.055)
    rack.box(lens, [0.681, 0.436, 0.055], [1.31 * s, 6.26, -3.367], 0.026)
    for (let j = -1; j <= 1; j++) {
      rack.box(trim, [0.039, 0.506, 0.063], [1.31 * s + j * 0.186, 6.26, -3.315], 0.011)
      rack.box(trim, [0.761, 0.034, 0.065], [1.31 * s, 6.26 + j * 0.152, -3.318], 0.01)
      rack.box(satin, [0.644, 0.048, 0.065], [1.31 * s, 6.26 + j * 0.121, -3.826], 0.019)
    }
    rack.tube(
      trim,
      [
        [2.24 * s, 4.97, -3.93],
        [2.24 * s, 5.26, -3.73],
        [2.24 * s, 5.26, -3.12],
        [2.24 * s, 5.15, -2.96],
        [2.24 * s, 3.74, -2.82],
      ],
      0.081,
    )
  }
  // Seat shell and stitched insert follow the rake of the backrest.
  const back = part('Quilted backrest', [0, 3.94, -2.97], [0, 2.6, -0.92], 'Interior')
  back.rotation.x = -0.17
  back.box(fabric, [3.75, 2.39, 0.46], [0, 0, 0], 0.21)
  back.box(fabric, [2.12, 0.91, 0.52], [0, 1.17, 0], 0.24)
  back.box(trim, [2.88, 1.52, 0.146], [0, -0.16, 0.222], 0.069)
  const stitching = finish('Raised stitching', 0x45454b, 0.76)
  for (const d of sides)
    for (let j = -4; j <= 4; j++) {
      const b = j * 0.368
      const lo = Math.max(-1.361, (-0.683 - b) / 0.72),
        hi = Math.min(1.361, (0.683 - b) / 0.72)
      if (lo < hi)
        back.span(
          stitching,
          [lo * d, 0.72 * lo + b - 0.16, 0.302],
          [hi * d, 0.72 * hi + b - 0.16, 0.302],
          0.021,
          0.019,
        )
    }
  for (const s of sides) {
    back.box(fabric, [0.427, 2.08, 0.41], [s * 1.652, 0.007, 0.181], 0.154)
    back.box(belt, [0.224, 1.98, 0.053], [1.507 * s, -0.114, 0.405], 0.025)
    back.box(satin, [0.263, 0.32, 0.119], [1.507 * s, -0.638, 0.454], 0.034)
    seat.box(fabric, [0.464, 0.356, 2.35], [1.77 * s, 2.89, -1.714], 0.16)
    seat.span(belt, [s * 1.56, 2.95, -2.6], [s * 0.173, 2.968, -1.425], 0.195, 0.042)
  }
  seat.box(trim, [0.462, 0.165, 0.35], [0, 3.001, -1.45], 0.048)
  seat.box(stop, [0.237, 0.05, 0.241], [0, 3.086, -1.44], 0.02)
  for (const a of [pi / 2, -pi / 2, pi]) {
    steering.box(trim, [0.22, 0.167, 0.783], [0.604 * Math.sin(a), 0, 0.604 * Math.cos(a)], 0.048, [0, a, 0])
    steering.box(metal, [0.189, 0.046, 0.113], [0.642 * Math.sin(a), 0.09, 0.642 * Math.cos(a)], 0.014, [
      0,
      a,
      0,
    ])
  }
  steering.box(satin, [0.785, 0.233, 0.643], [0, 0.101, 0], 0.105)
  const dash = part('Dashboard', [0, 0, 0], [0, 1.1, 0.72], 'Interior')
  dash.box(trim, [0.246, 0.179, 0.507], [0.454, 3.102, 1.469], 0.039)
  dash.box(satin, [4.52, 0.129, 0.41], [0, 4.034, 1.262], 0.06)
  for (const s of sides) {
    dash.box(trim, [2.078, 1.18, 0.098], [s * 1.315, 3.513, 1.178], 0.04)
    const x = 1.844 * s
    dash.box(dark, [0.559, 0.49, 0.12], [x, 3.614, 1.106], 0.06)
    for (let i = -2; i <= 2; i++) dash.box(trim, [0.492, 0.037, 0.058], [x, 3.608 + i * 0.083, 1.038], 0.015)
    const dial = s * 0.621
    dash.cyl(satin, 0.309, 0.142, [dial, 3.681, 1.122])
    dash.ring(metal, 0.264, 0.021, [dial, 3.681, 1.044])
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.398
      dash.box(
        lens,
        [0.014, 0.045, 0.013],
        [dial + 0.218 * Math.sin(a), 3.681 + 0.218 * Math.cos(a), 1.041],
        0,
        [0, 0, -a],
      )
    }
    dash.span(paint, [dial, 3.681, 1.018], [dial + 0.143 * s, 3.763, 1.018], 0.02, 0.015)
  }
  for (const s of sides) {
    const spring = part(
      s > 0 ? 'Left front spring' : 'Right front spring',
      [s * 2.025, 1.38, 3.53],
      [s * 0.77, -0.486, 1.32],
      'Drive',
    )
    spring.cyl(metal, 0.096, 1.069, [0, 0.526, 0], 'y')
    spring.tube(
      metal,
      Array.from(
        { length: 81 },
        (_, i) => [0.189 * Math.cos((i * pi) / 8), 0.084 + i * 0.0106, 0.189 * Math.sin((i * pi) / 8)] as V,
      ),
      0.038,
      112,
    )
    spring.cyl(satin, 0.26, 0.094, [0, 0.102, 0], 'y')
    spring.cyl(satin, 0.26, 0.11, [0, 0.974, 0], 'y')
  }
  const circuits = electrical(part, parts, { ...hardware, paint, glass }, -wheelbase / 2)
  const linkage = part('Steering linkage', [0, 0, 0], [0, -0.47, 1.03], 'Drive')
  linkage.box(metal, [4.34, 0.133, 0.158], [0, 1.129, 3.037], 0.042)
  linkage.cyl(trim, 0.133, 0.178, steeringAxis.link, 'y')
  linkage.cyl(metal, 0.091, 0.061, [0, 1.013, steeringAxis.link[2]], 'y', 6)
  for (const s of sides)
    linkage.span(trim, [2.1 * s, 1.132, 3.034], [2.38 * s, 1.36, 3.53], 0.163, 0.171, 0.032)
  for (const p of parts) p.bake()
  root.userData.sculptRuntime = {
    units: 'meters',
    forward: '+Z',
    up: '+Y',
    estimatedDimensions: true,
    wheelAxles: wheels.map((w) => w.name),
    steering: steering.name,
    assemblies: parts.map((p) => p.name),
  }
  // TubeGeometry's U coordinate runs from one connector to the other.
  // Reuse the immutable rest geometry so cycling the slider never adds drift.
  const wires = circuits.flatMap(({ from, to, loom }) =>
    loom.children.map((child) => {
      const g = (child as T.Mesh).geometry
      const positions = g.getAttribute('position')
      const uv = g.getAttribute('uv')
      const rest = positions.array.slice()
      const delta = new Float32Array(rest.length)
      for (let i = 0; i < positions.count; i++) {
        for (let j = 0; j < 3; j++)
          delta[3 * i + j] = T.MathUtils.lerp(from.userData.spread[j], to.userData.spread[j], uv.getX(i))
      }
      return (amount: number) => {
        for (let i = 0; i < rest.length; i++) positions.array[i] = rest[i] + delta[i] * amount
        positions.needsUpdate = true
        g.computeBoundingSphere()
        g.computeBoundingBox()
      }
    }),
  )
  function explode(value: number) {
    for (const move of wires) move(value)
    for (const p of parts)
      p.position.fromArray(p.userData.origin).addScaledVector(new T.Vector3(...p.userData.spread), value)
  }
  return { root, parts, circuits, wheels, knuckles, paint, lens, steering, explode }
}
