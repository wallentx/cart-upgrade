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
    const lift = kit.select(pack ? '24v' : 'stock', pack ?? '80042')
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

test('elbows stay outside and behind the hands across the steering and seat travel', () => {
  const truck = createRideOnModel()
  const driver = createDriver(truck)
  const kit = createPowertrain(truck)
  const parts = (name) => driver.root.children.filter((part) => part.name === name)
  const elbows = parts('Elbow')
  const wrists = parts('Wrist')
  const upperArms = parts('Upper arm')
  const grips = parts('Grip')
  assert.equal(elbows.length, 2)
  for (const pack of [null, '13882', '80042']) {
    const lift = kit.select(pack ? '24v' : 'stock', pack ?? '80042')
    for (const steer of [-0.53, -0.26, 0, 0.26, 0.53]) {
      truck.steering.rotation.y = steer * 0.63
      for (const travel of [-Math.PI / 10, 0, Math.PI / 10]) {
        driver.pose(steer, travel, 2, lift)
        for (const [i, elbow] of elbows.entries()) {
          const hand = grips[i].position
          const joint = elbow.position
          const wrist = wrists[i].position
          assert.ok(Math.sign(hand.x) * joint.x > Math.abs(hand.x) + 0.08, 'elbows must point outward')
          assert.ok(joint.z < hand.z, 'elbow must stay behind the grip')
          assert.ok(joint.y > wrist.y && joint.y < upperArms[i].position.y)
          const toShoulder = upperArms[i].position.clone().sub(joint)
          const toWrist = wrist.clone().sub(joint)
          const degrees = (toShoulder.angleTo(toWrist) * 180) / Math.PI
          assert.ok(degrees > 90 && degrees < 135, 'elbow angle ' + degrees)
        }
      }
    }
  }
})
