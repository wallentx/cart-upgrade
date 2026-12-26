import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Box3 } from 'three'
import { advance, freshRide, grace, topSpeed, resetRide } from '../src/world/driving.ts'
import { boundary, home, street, spawn, surface, obstacles, hits } from '../src/world/plan.ts'
import { neighborhood } from '../src/world/neighborhood.ts'
import { createWorkshop } from '../src/world/workshop.ts'

function move(car, seconds, throttle = 0, steer = 0, brake = false) {
  advance(car, { throttle, steer, brake }, seconds)
}
test('driveway starts clear and the sidewalk, street and home yard allow recovery', () => {
  assert.equal(surface(spawn.x, spawn.z), 'Driveway')
  assert.ok(!obstacles.some((o) => hits(spawn.x, spawn.z, o, 0.58)))
  assert.equal(boundary(spawn.x, spawn.z), null)
  assert.equal(boundary(home.left - 0.01, 3), 'yard')
  assert.equal(boundary(home.right + 0.01, 3), 'yard')
  assert.equal(boundary(home.left - 0.01, street.near - 1), null)
  assert.equal(boundary(0, street.far + street.walk + 0.1), 'yard')
  for (const side of [-1, 1]) {
    assert.equal(boundary(side * street.limit, 14), null)
    assert.equal(boundary(side * (street.limit + 0.01), 14), 'street')
  }
})
test('an eight-second neighbor warning cancels on return and resets at zero', () => {
  const c = freshRide()
  move(c, 14, 1)
  assert.equal(c.warning, 'yard')
  move(c, 2)
  assert.ok(c.remaining > 4 && c.remaining < grace)
  move(c, 3, -1)
  assert.equal(c.warning, null)
  assert.equal(c.remaining, grace)
  move(c, 4, 1)
  assert.equal(c.warning, 'yard')
  move(c, c.remaining - 0.01)
  assert.equal(c.resetCount, 0)
  move(c, 0.02)
  assert.equal(c.resetCount, 1)
  assert.equal(c.reason, 'yard')
  assert.equal(c.x, spawn.x)
  assert.equal(c.z, spawn.z)
  assert.equal(c.speed, 0)
  assert.equal(c.warning, null)
})
test('a turn onto either end of the road allows a retreat or a full patrol countdown', () => {
  for (const side of [-1, 1]) {
    const c = freshRide()
    move(c, 5.9, 1)
    move(c, 1.524, 1, side)
    move(c, 18, 1)
    assert.equal(c.warning, 'street')
    assert.equal(surface(c.x, c.z), 'Street')
    const retreat = { ...c }
    move(retreat, 4, -1)
    assert.equal(retreat.warning, null)
    assert.equal(retreat.remaining, grace)
    move(c, 8, 1)
    assert.equal(c.reason, 'street')
    assert.equal(c.resetCount, 1)
    assert.equal(c.yaw, spawn.yaw)
    move(c, 2, 1)
    assert.equal(c.z, spawn.z, 'still holding the gas after respawn')
    move(c, 0.1)
    move(c, 1, 1)
    assert.ok(c.z > spawn.z)
  }
})
test('reverse cannot tunnel through the garage, and braking stops both directions', () => {
  const c = freshRide()
  move(c, 10, -1)
  assert.ok(c.z > 0.55 && c.z < 0.65)
  assert.equal(c.speed, 0)
  move(c, 2, 1)
  assert.equal(c.speed, topSpeed)
  move(c, 0.5, 1, 0, true)
  assert.equal(c.speed, 0)
  resetRide(c)
  assert.equal(c.travel, 0)
  assert.equal(c.yaw, spawn.yaw)
})
test('side passage provides a clear route to the fenced rear lawn and back', () => {
  const c = freshRide()
  c.x = -4.08
  move(c, 24, -1)
  assert.equal(surface(c.x, c.z), 'Backyard')
  assert.equal(c.warning, null)
  move(c, 17, 1)
  assert.ok(c.z > 0)
  assert.equal(c.resetCount, 0)
})
test('workshop keeps the inspection camera clear and both worlds have finite geometry', () => {
  const bay = createWorkshop()
  bay.update({ position: new Vector3(2, 1, 2) }, false)
  assert.equal(bay.room.visible, true)
  bay.update({ position: new Vector3(0, -1, -2) }, false)
  assert.equal(bay.room.visible, false)
  bay.update({ position: new Vector3(0, 2, 3) }, true)
  assert.equal(bay.room.visible, false)
  for (const group of [bay.room, neighborhood().world]) {
    const box = new Box3().setFromObject(group)
    assert.ok([...box.min, ...box.max].every(Number.isFinite))
    let count = 0
    group.traverse((mesh) => {
      if (!mesh.isMesh) return
      count++
      if (mesh.isInstancedMesh) assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
    })
    assert.ok(count > 3 && count <= 30)
  }
})
