import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { createDriver } from '../src/driver/driver.ts'
import { createRideOnModel } from '../src/model.ts'
import { createPowertrain } from '../src/world/powertrain.ts'

test('the seated driver keeps both feet in the well and both hands on the steering rim', () => {
  const truck = createRideOnModel()
  const driver = createDriver(truck)
  const kit = createPowertrain(truck)
  const seat = truck.root.getObjectByName('Driver seat')
  const grips = driver.root.children.filter((p) => p.name === 'Grip')
  assert.equal(grips.length, 2)
  for (const pack of ['80042', '13882', null]) {
    const lift = kit.select(!!pack, pack ?? '80042')
    assert.equal(kit.root.visible, !!pack)
    assert.equal(truck.root.getObjectByName('Left rear motor').visible, !pack)
    assert.equal(truck.root.getObjectByName('12V battery').visible, !pack)
    assert.equal(seat.position.y * truck.root.scale.y, lift)
    for (const steer of [-0.53, 0, 0.53]) {
      truck.steering.rotation.y = steer * 0.63
      driver.pose(steer, 4, 1, lift)
      const box = new Box3().setFromObject(driver.root, true)
      assert.ok(box.max.y - lift > 1.2 && box.max.y - lift < 1.3)
      for (const label of ['Right shoe · pedal', 'Left shoe · floor']) {
        const shoe = new Box3().setFromObject(driver.root.getObjectByName(label), true)
        assert.ok(shoe.min.y > 0.22 && shoe.max.y < 0.34)
        assert.ok(shoe.min.x > -0.18 && shoe.max.x < 0.18)
        assert.ok(shoe.min.z > -0.04 && shoe.max.z < 0.14)
      }
      for (const grip of grips) {
        const p = truck.steering.worldToLocal(grip.getWorldPosition(new Vector3()))
        assert.ok(Math.abs(Math.hypot(p.x, p.z) - 1.01) < 0.01)
      }
    }
  }
  assert.equal(truck.root.getObjectByName('Driver'), undefined)
})
