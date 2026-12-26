import { Part, finish, sides } from '../geometry.ts'

// Drive-only arcade hardware, in metres. The pack fits between the rear
// uprights. Its mounting rail carries the motor and controller over the tires.
export function createBikeDrive() {
  const unit = new Part('72V e-bike drive · fictional', [0, 0, 0], [0, 0, 0], 'Arcade')
  const black = finish('Battery case', 0x12171b, 0.36, 0.5)
  const graphite = finish('Motor housing', 0x29323a, 0.42, 0.48)
  const aluminum = finish('Cooling fins', 0xb5c2cc, 0.34, 0.59)
  const voltage = finish('Electric lime', 0xc8ef28, 0.38, 0.08)
  voltage.emissive.setHex(0x273a04)
  const copper = finish('Phase cables', 0xf67525, 0.42, 0.2)

  unit.box(graphite, [0.65, 0.024, 0.052], [0, 0.396, -0.49], 0.008)
  unit.box(black, [0.354, 0.164, 0.147], [0, 0.483, -0.434], 0.018)
  unit.box(graphite, [0.298, 0.103, 0.013], [0, 0.487, -0.509], 0.006)
  for (let i = -3; i <= 3; i++) unit.box(voltage, [0.024, 0.073, 0.009], [i * 0.039, 0.487, -0.517], 0.003)
  for (const side of sides) {
    unit.box(aluminum, [0.009, 0.13, 0.116], [side * 0.178, 0.482, -0.433], 0.003)
    unit.box(voltage, [0.031, 0.012, 0.145], [side * 0.135, 0.565, -0.433], 0.004)
  }

  unit.cyl(graphite, 0.079, 0.113, [0.296, 0.456, -0.409], 'x')
  for (let i = -3; i <= 3; i++) unit.cyl(aluminum, 0.084, 0.005, [0.296 + i * 0.014, 0.456, -0.409], 'x')
  unit.cyl(voltage, 0.071, 0.008, [0.355, 0.456, -0.409], 'x')
  unit.cyl(black, 0.055, 0.01, [0.362, 0.456, -0.409], 'x')
  unit.cyl(aluminum, 0.024, 0.01, [0.37, 0.456, -0.409], 'x')
  unit.box(graphite, [0.12, 0.12, 0.126], [-0.292, 0.464, -0.426], 0.012)
  for (let i = -2; i <= 2; i++)
    unit.box(aluminum, [0.098, 0.006, 0.016], [-0.292, 0.46 + i * 0.018, -0.494], 0.002)
  unit.box(voltage, [0.05, 0.012, 0.015], [-0.292, 0.512, -0.494], 0.002)

  for (const offset of [-0.019, 0, 0.019])
    unit.tube(
      copper,
      [
        [0.288, 0.452 + offset, -0.483],
        [0.232, 0.443 + offset, -0.515],
        [0.176, 0.426 + offset, -0.525],
        [0.132, 0.436 + offset, -0.496],
      ],
      0.007,
    )
  unit.tube(
    voltage,
    [
      [-0.29, 0.51, -0.46],
      [-0.213, 0.556, -0.515],
      [-0.122, 0.55, -0.499],
    ],
    0.008,
  )
  unit.bake()
  return unit
}
