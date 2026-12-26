// The listing describes a motor, not an instrumented vehicle. These are independent,
// editable scenario inputs. Motor RPM at no load is not the wheel RPM on the ground.
export type Pack = '80042' | '13882'
export const baseline = { mph: 2.8, voltage: 12, ah: 4.5, charge: '8–12 h', runtime: '1–2 h' }
// Derived from the existing tub in model.ts, not a measurement of the vehicle.
// Tray top 1.562 + 0.151 / 2, seat underside 2.73 - 0.42 / 2, root Y scale .103.
export const trayTop = (1.562 + 0.151 / 2) * 0.103
export const seatGap = (2.52 * 0.103 - trayTop) * 1000
export const caseHeight: Record<Pack, number> = { '80042': 4.5 * 25.4, '13882': 3.75 * 25.4 }
// Proposed seat spacer in the truck model's decimetres.
export const seatLift = (p: Pack) => (p === '80042' ? 0.67 : 0.31)
export const shortage = (p: Pack) => Math.round(caseHeight[p] - seatGap)
export const defaults = {
  rpm: 14000,
  ratio: 100,
  diameter: 276,
  torque: 0.105,
  efficiency: 70,
  mass: 32,
  resistance: 0.04,
  draw: 150,
  usable: 80,
  bundleAh: 0,
}
export type Inputs = typeof defaults
export const fields: [keyof Inputs, string, number, number, number][] = [
  ['rpm', 'Loaded motor RPM', 100, 25000, 100],
  ['ratio', 'Reduction ratio  (n : 1)', 1, 500, 1],
  ['diameter', 'Tire diameter · mm', 100, 500, 1],
  ['torque', 'Launch torque · Nm / motor', 0, 2, 0.005],
  ['efficiency', 'Gear efficiency · %', 1, 100, 1],
  ['mass', 'All-up mass · kg', 10, 100, 1],
  ['resistance', 'Rolling resistance coefficient', 0, 0.3, 0.005],
  ['draw', 'Average battery draw · W', 1, 2000, 5],
  ['usable', 'Usable energy · %', 1, 100, 1],
  ['bundleAh', 'Kit 13882 capacity · Ah (0 unknown)', 0, 100, 0.5],
]
export const mph = (mps: number) => mps / 0.44704
export function scenario(p: Inputs, pack: Pack) {
  const radius = p.diameter / 2000
  const wheelRpm = p.rpm / p.ratio
  const wheelTorque = (2 * p.torque * p.ratio * p.efficiency) / 100
  const acceleration = Math.max(0, wheelTorque / radius / p.mass - 9.81 * p.resistance)
  const speed = acceleration > 0 ? (Math.PI * radius * wheelRpm) / 30 : 0
  const capacity = pack === '80042' ? 12 : p.bundleAh
  const wh = capacity > 0 ? 24 * capacity : null
  const runtime = wh === null ? null : (wh * p.usable) / 100 / p.draw
  const charge = pack === '80042' ? '6 h+' : '5 h'
  return { wheelTorque, acceleration, speed, wheelRpm, wh, runtime, charge }
}
// Integrate a linearly tapering acceleration vs. speed. The distance and angle
// are functions of time alone, including backward seeks and chapter jumps.
export function launch(seconds: number, limit: number, accel: number) {
  if (limit <= 0 || accel <= 0 || seconds <= 0) return { speed: 0, metres: 0 }
  const tau = limit / accel
  const speed = limit * -Math.expm1(-seconds / tau)
  return { speed, metres: Math.max(0, seconds * limit - tau * speed) }
}
export const chapters = [
  [0, 'Stock run'],
  [6, 'Isolate power'],
  [13, 'Remove the pack'],
  [18, 'Strip the rear drive'],
  [26, 'Twin RS775 drives'],
  [35, 'Receiver & remote'],
  [44, 'Battery options'],
  [53, 'Protection & controls'],
  [61, 'Reassemble'],
  [66, '24V simulation'],
] as const
export const duration = 78
export function chapterAt(t: number) {
  let i = 0
  while (i + 1 < chapters.length && t >= chapters[i + 1][0]) i++
  return i
}
export const clamp = (x: number) => Math.min(1, Math.max(0, x))
export function smooth(t: number, start: number, end: number) {
  const x = clamp((t - start) / (end - start))
  return x * x * (3 - 2 * x)
}
export function drive(t: number, calc: ReturnType<typeof scenario>) {
  const stock = baseline.mph * 0.44704
  if (t < 6) {
    // Hold the published speed for four seconds, then brake to the workshop.
    const b = Math.max(0, t - 4)
    return { speed: stock * (1 - b / 2), metres: stock * (t - (b * b) / 4) }
  }
  if (t < 66) return { speed: 0, metres: 0 }
  return launch(t - 66, calc.speed, calc.acceleration)
}
