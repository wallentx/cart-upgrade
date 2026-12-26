import { Group } from 'three'
import type { Motor } from './driving.ts'
import { createBikeDrive } from './ebike.ts'
import type { createRideOnModel } from '../model.ts'
import { sides } from '../geometry.ts'
import { createHardware } from '../upgrade/hardware.ts'
import { seatLift, trayTop, type Pack } from '../upgrade/scenario.ts'

// Match the final assembly of Play Upgrade, keeping the stock model reusable.
export function createPowertrain(truck: ReturnType<typeof createRideOnModel>) {
  const { board, gears, packs, fuse, regulator } = createHardware()
  const root = new Group()
  const bike = createBikeDrive()
  root.name = '24V drive'
  root.add(board, ...gears, ...Object.values(packs), fuse, regulator)
  board.position.set(-0.155, trayTop, -0.182)
  gears.forEach((gear, i) => gear.position.set(sides[i] * 0.195, 0.138, -0.353))
  for (const pack of Object.values(packs)) pack.position.set(0.024, trayTop, -0.197)
  regulator.position.set(-0.139, 0.17, -0.087)
  fuse.position.set(0.129, 0.224, -0.083)
  const replaced = truck.parts.filter(
    (p) =>
      p.userData.circuit ||
      / (gearbox|rear motor)$/.test(p.name) ||
      ['12V battery', 'Battery connector', 'Controller'].includes(p.name),
  )
  const seat = truck.parts.filter((p) => ['Driver seat', 'Quilted backrest'].includes(p.name))
  function select(motor: Motor, pack: Pack) {
    const upgraded = motor === '24v'
    bike.visible = motor === 'ebike'
    const lift = upgraded ? seatLift(pack) : 0
    root.visible = upgraded
    for (const p of Object.values(packs)) p.visible = p === packs[pack]
    for (const p of replaced) p.visible = motor === 'stock'
    for (const p of seat) p.position.y = p.userData.origin[1] + lift
    return lift * truck.root.scale.y
  }
  select('stock', '80042')
  return { root, bike, select }
}
