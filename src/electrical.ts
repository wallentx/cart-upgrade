import * as T from 'three'
import { type AddPart, rear, rake, steeringAxis } from './drive.ts'
import { at, finish, Part, sides, type V } from './geometry.ts'

export interface Circuit {
  name: string
  from: Part
  to: Part
  loom: Part
  evidence: string
  manualStep: number | null
  start: V
  end: V
  color: number
}

// Cable geometry is illustrative. A reference to a connector does not imply a
// pin assignment, a confirmed conductor count, or a measured route.
export function electrical(
  part: AddPart,
  parts: Part[],
  materials: Record<'satin' | 'metal' | 'trim' | 'dark' | 'paint' | 'glass', T.Material>,
  axleZ: number,
) {
  const { satin, metal, trim, dark, paint, glass } = materials
  const ivory = finish('Plug nylon', 0xe0dcce, 0.52)
  const lead = finish('Red insulation', 0xb80c19, 0.48)
  const sheath = finish('Loom jacket', 0x32363d, 0.63)
  const battery = part('12V battery', [0, 2.046, -1.931], [0, 1.29, -0.31], 'Power')
  battery.box(satin, [1.999, 0.794, 1.153], [0, 0, 0], 0.062)
  battery.box(trim, [2.028, 0.128, 1.171], [0, 0.326, 0], 0.038)
  battery.box(satin, [0.224, 0.033, 1.176], [0, 0.402, 0], 0.013)
  for (const s of sides)
    battery.box(s > 0 ? lead : metal, [0.146, 0.072, 0.189], [s * 0.783, 0.419, 0.411], 0.013)
  const control = part('Controller', [1.523, 2.024, -1.834], [1.219, 1.14, 0.35], 'Power')
  control.box(ivory, [0.791, 0.538, 1.156], [0, 0, 0], 0.048)
  control.box(dark, [0.607, 0.026, 0.754], [0, 0.27, 0], 0.01)
  for (let i = -3; i <= 3; i++) control.box(ivory, [0.672, 0.054, 0.053], [0, 0.296, i * 0.112], 0.012)
  for (const s of sides) {
    control.box(ivory, [0.243, 0.23, 0.153], [s * 0.181, 0.074, -0.629], 0.015)
    control.box(satin, [0.187, 0.151, 0.05], [s * 0.181, 0.074, -0.712], 0.008)
  }
  control.box(dark, [0.59, 0.248, 0.131], [0, 0.055, 0.6], 0.019)
  const plug = part('Battery connector', [0.667, 2.335, -1.177], [0.27, 1.12, 0.43], 'Power')
  for (const s of sides) plug.box(lead, [0.196, 0.178, 0.249], [s * 0.101, 0, 0], 0.013)
  plug.box(trim, [0.039, 0.157, 0.234], [0, 0, 0], 0.01)
  plug.box(lead, [0.147, 0.049, 0.123], [0.024, 0.109, 0], 0.009)
  const charge = part('Charge port and speed switch', [1.579, 2.319, -0.435], [0.933, 0.817, 0.964], 'Power')
  charge.box(satin, [0.468, 0.439, 0.349], [0, 0, 0], 0.038)
  charge.cyl(metal, 0.083, 0.049, [0, -0.086, 0.179])
  charge.cyl(dark, 0.059, 0.058, [0, -0.086, 0.183])
  charge.box(trim, [0.304, 0.146, 0.075], [0, 0.103, 0.198], 0.018, [0, 0.234, 0])
  const steeringMotor = part('Steering actuator', [0.617, 1.986, 2.521], [0.789, 0.316, 1.068], 'Drive')
  steeringMotor.box(trim, [0.841, 0.452, 0.632], [0, 0, 0], 0.068)
  steeringMotor.cyl(metal, 0.172, 0.431, [0.637, 0, 0], 'x')
  steeringMotor.cyl(satin, 0.164, 0.079, [0.888, 0, 0], 'x')
  steeringMotor.box(trim, [0.17, 0.192, 0.207], [-0.369, 0, -0.129], 0.037)
  const power = part('Power button', [0.801, 3.217, 1.095], [0.48, 1, 0.41], 'Interior')
  power.cyl(satin, 0.156, 0.144, [0, 0, 0])
  power.cyl(paint, 0.106, 0.068, [0, 0, -0.084])
  const light = part('Light switch', [1.775, 3.196, 1.095], [0.84, 1, 0.392], 'Interior')
  light.cyl(satin, 0.136, 0.135, [0, 0, 0])
  light.cyl(metal, 0.089, 0.09, [0, 0, -0.067])
  light.box(dark, [0.083, 0.114, 0.082], [0, 0.034, -0.142], 0.018, [0.31, 0, 0])
  const direction = part('Direction switch', [-1.235, 3.652, 1.063], [-0.6, 0.92, 0.346], 'Interior')
  direction.box(trim, [0.52, 0.518, 0.197], [0, 0, 0], 0.036)
  direction.box(dark, [0.325, 0.415, 0.093], [0, 0, -0.106], 0.033, [0.172, 0, 0])
  for (const s of sides) direction.box(ivory, [0.155, 0.019, 0.017], [0, s * 0.092, -0.154 + s * 0.016])
  const radio = part('Media player', [-1.299, 3.189, 1.074], [-0.822, 0.624, 0.395], 'Interior')
  radio.box(satin, [1.194, 0.384, 0.185], [0, 0, 0], 0.049)
  radio.box(glass, [0.593, 0.106, 0.035], [0.129, 0.085, -0.101], 0.016)
  for (let i = -2; i <= 2; i++) radio.cyl(ivory, 0.034, 0.027, [i * 0.139, -0.058, -0.105], 'z', 10)
  for (const unit of [light, direction, radio, power])
    unit.box(dark, [0.139, 0.119, 0.178], [0, 0, 0.109], 0.016)
  const lampUnits = sides.map((s) => {
    const p = part(
      s > 0 ? 'Left headlight' : 'Right headlight',
      [s * 1.862, 3.504, 4.474],
      [s * 0.51, 0.82, 1.78],
      'Power',
    )
    p.cyl(satin, 0.228, 0.267, [0, 0, 0])
    p.box(ivory, [0.192, 0.13, 0.19], [0, 0, -0.167], 0.023)
    return p
  })

  function find(name: string) {
    const target = parts.find((p) => p.name === name)
    if (!target) throw new Error('Missing wiring endpoint ' + name)
    return target
  }
  const circuits: Circuit[] = []
  const red = 0xd82837,
    blue = 0x0067ca,
    teal = 0x008463,
    ochre = 0xb65607,
    purple = 0x8339cb
  // Points are in the common design frame. Only the two end connectors are
  // bound to moving parts. The rest of the bend follows them during explosion.
  function route(
    name: string,
    from: Part,
    to: Part,
    points: V[],
    color: number,
    evidence: string,
    paired = false,
  ) {
    const loom = part(name, [0, 0, 0], [0, 0, 0], 'Power')
    const manualStep = name === 'Steering wheel plug' ? 6 : evidence === step8 ? 8 : null
    const circuit = {
      name,
      from,
      to,
      loom,
      evidence,
      manualStep,
      start: points[0],
      end: points.at(-1)!,
      color,
    }
    circuits.push(circuit)
    loom.userData.circuit = { from: from.name, to: to.name, evidence, manualStep, route: 'Illustrative' }
    if (paired) {
      const curve = new T.CatmullRomCurve3(points.map(at), false, 'catmullrom', 0.32)
      const n = points.length * 6
      const { normals } = curve.computeFrenetFrames(n, false)
      for (const sign of sides) {
        const path = normals.map(
          (v, i) =>
            curve
              .getPointAt(i / n)
              .addScaledVector(v, sign * 0.023)
              .toArray() as V,
        )
        loom.tube(sign > 0 ? lead : dark, path, 0.019, n)
      }
    } else
      loom.tube(
        name === 'Battery positive lead' ? lead : name === 'Battery negative lead' ? dark : sheath,
        points,
        0.032,
        points.length * 6,
      )
  }

  const step8 = 'Battery plug shown in step 8'
  route(
    'Battery negative lead',
    battery,
    plug,
    [
      [-0.783, 2.466, -1.432],
      [-0.761, 2.414, -1.246],
      [-0.394, 2.384, -1.122],
      [0.264, 2.334, -1.19],
      [0.481, 2.335, -1.206],
    ],
    0x272d3c,
    step8,
  )
  route(
    'Battery positive lead',
    battery,
    plug,
    [
      [0.783, 2.466, -1.432],
      [0.877, 2.465, -1.34],
      [0.897, 2.357, -1.235],
      [0.84, 2.337, -1.193],
    ],
    red,
    step8,
  )
  route(
    'Controller power cable',
    plug,
    control,
    [
      [0.856, 2.342, -1.13],
      [1.043, 2.354, -1.095],
      [1.24, 2.223, -1.106],
      [1.328, 2.117, -1.184],
    ],
    red,
    step8,
    true,
  )
  route(
    'Charging and speed loom',
    charge,
    control,
    [
      [1.58, 2.416, -0.593],
      [1.72, 2.411, -0.848],
      [1.753, 2.333, -1.11],
      [1.709, 2.09, -1.178],
    ],
    teal,
    'Controls on page 14 · connection inferred',
  )
  for (const s of sides) {
    const label = s > 0 ? 'Left' : 'Right'
    route(
      label + ' motor leads',
      control,
      find(label + ' rear motor'),
      [
        [1.523 + s * 0.181, 2.098, -2.56],
        [1.526 + s * 0.191, 1.917, -2.617],
        [1.294, 1.858, -2.642],
        [s * 0.912, 1.809, -2.639],
        [s * 0.98, 1.71, axleZ + rear.offset],
        [s * (rear.motorEnd - 0.03), rear.motorHeight, axleZ + rear.offset],
      ],
      blue,
      'Motor plugs inferred from step 8',
      true,
    )
  }
  // Follow the footwell edge and turn up inside the hollow front bay.
  const trunk: V[] = [
    [1.532, 2.066, -1.182],
    [1.367, 1.897, -1.16],
    [1.333, 1.519, -1.077],
    [1.294, 1.298, -0.874],
    [1.294, 1.288, 1.008],
    [1.267, 1.243, 1.718],
  ]
  route(
    'Pedal loom',
    control,
    find('Foot pedal'),
    [
      ...trunk.slice(0, 4),
      [0.897, 1.323, -0.65],
      [-1.066, 1.337, -0.648],
      [-1.172, 1.358, 0.423],
      [-1.17, 1.524, 0.622],
      [-1.17, 1.754, 0.637],
      [-1.17, 2.317, 0.651],
    ],
    teal,
    'Pedal switch connection inferred',
  )
  route(
    'Steering motor loom',
    control,
    steeringMotor,
    [...trunk, [1.364, 1.435, 2.199], [1.56, 1.691, 2.445], [1.56, 1.989, 2.519], [1.536, 1.989, 2.521]],
    blue,
    'Remote steering mechanism inferred',
  )
  const dash = find('Dashboard')
  route(
    'Dashboard trunk',
    control,
    dash,
    [
      ...trunk.map(([x, y, z]) => [x + 0.077, y, z] as V),
      [1.374, 1.445, 2.036],
      [1.3, 1.533, 2.26],
      [0.437, 1.542, 2.286],
      [0.136, 1.765, 2.118],
      [0.144, 2.367, 1.949],
      [0.467, 2.764, 1.865],
      [0.455, 3.107, 1.715],
    ],
    purple,
    'Main control loom inferred',
  )
  for (const [device, x, y] of [
    [power, 0.801, 3.22],
    [light, 1.775, 3.196],
    [radio, -1.299, 3.189],
    [direction, -1.235, 3.652],
  ] as const) {
    route(
      device.name + ' lead',
      dash,
      device,
      [
        [0.455, 3.107, 1.715],
        [0.394, 3.239, 1.807],
        [x * 0.82, 3.287, 1.859],
        [x, y, 1.564],
        [x, y, device.position.z + 0.184],
      ],
      purple,
      'Dashboard controls on page 14 · links inferred',
    )
  }
  const wheelConnector = at([0.174, -1.274, 0])
    .applyAxisAngle(new T.Vector3(1, 0, 0), rake)
    .add(at(steeringAxis.hub))
    .toArray() as V
  route(
    'Steering wheel plug',
    find('Steering wheel'),
    find('Steering column'),
    [[0.174, 4.003, 0.759], wheelConnector, [0.219, 3.596, 1.051], [0.197, 3.506, 1.167]],
    red,
    'Wheel-to-mount plug shown in step 6',
    true,
  )
  route(
    'Horn and sound loom',
    find('Steering column'),
    dash,
    [
      [0.197, 3.506, 1.167],
      [0.234, 3.236, 1.272],
      [0.241, 3.096, 1.532],
      [0.349, 3.107, 1.672],
    ],
    purple,
    'Wheel functions on page 14 · link inferred',
  )
  for (const [i, s] of sides.entries())
    route(
      (s > 0 ? 'Left' : 'Right') + ' lamp loom',
      light,
      lampUnits[i],
      [
        [1.775, 3.197, 1.283],
        [1.747, 3.113, 1.924],
        [1.427, 3.12, 2.162],
        [s * 1.494, 3.036, 2.684],
        [s * 1.811, 3.264, 3.918],
        [s * 1.862, 3.504, 4.222],
      ],
      ochre,
      'Headlight route inferred',
    )
  return circuits
}
