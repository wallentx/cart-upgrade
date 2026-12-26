import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Box3 } from 'three'
import {
  advance,
  freshRide,
  grace,
  topSpeed,
  resetRide,
  shift,
  upgrade,
  motors,
} from '../src/world/driving.ts'
import { boundary, home, street, spawn, surface, obstacles, hits } from '../src/world/plan.ts'
import { neighborhood } from '../src/world/neighborhood.ts'
import { createWorkshop } from '../src/world/workshop.ts'

import { elevation, wheelPlane } from '../src/world/terrain.ts'
function move(car, seconds, throttle = 0, steer = 0) {
  if (throttle && car.reverse !== throttle < 0) assert.equal(shift(car, false), true)
  advance(car, { pedal: !!throttle, steer }, seconds)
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
  move(c, 0.7)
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
    move(retreat, 0.7)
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
test('reverse cannot tunnel through the garage, and the pedal must be released to stop', () => {
  const c = freshRide()
  move(c, 10, -1)
  assert.ok(c.z > 0.55 && c.z < 0.65)
  assert.equal(c.speed, 0)
  move(c, 2, 1)
  assert.equal(c.speed, topSpeed)
  assert.equal(shift(c, false), false)
  move(c, 0.1)
  assert.ok(c.speed > 0 && c.speed < topSpeed)
  move(c, 0.5)
  assert.equal(c.speed, 0)
  resetRide(c)
  assert.equal(c.travel, 0)
  assert.equal(c.yaw, spawn.yaw)
})
test('side passage provides a clear route to the fenced rear lawn and back', () => {
  const c = freshRide()
  c.x = -4.08
  move(c, 22, -1)
  assert.equal(surface(c.x, c.z), 'Backyard')
  assert.equal(c.warning, null)
  move(c, 0.7)
  move(c, 19, 1)
  assert.ok(c.z > 0)
  assert.equal(c.resetCount, 0)
})
test('the deck blocks all three exposed sides in either gear and allows backing away', () => {
  const deck = obstacles.find((o) => o.kind === 'deck')
  assert.ok(deck)
  for (const motor of motors) {
    for (const gear of [1, -1]) {
      for (const [dx, dz, half] of [
        [0, 1, deck.d / 2],
        [1, 0, deck.w / 2],
        [-1, 0, deck.w / 2],
      ]) {
        const car = {
          ...freshRide(),
          motor,
          x: deck.x - dx * (half + 2.5),
          z: deck.z - dz * (half + 2.5),
          yaw: Math.atan2(gear * dx, gear * dz),
        }
        const gap = () => (deck.x - car.x) * dx + (deck.z - car.z) * dz - half
        move(car, 5, gear)
        assert.ok(gap() > 0.55 && gap() < 0.59)
        assert.equal(car.speed, 0)
        move(car, 1.5, -gear)
        assert.ok(gap() > 0.8)
        assert.equal(car.resetCount, 0)
      }
    }
  }
})
test('workshop keeps the inspection camera clear and both worlds have finite geometry', () => {
  const bay = createWorkshop()
  const camera = new PerspectiveCamera(47, 1, 0.055, 30)
  const opening = bay.room.getObjectByName('Inspection opening')
  for (const y of [1, 0, -0.2, -2, -5, 4]) {
    camera.position.set(2, y, 2)
    bay.update(camera, false)
    assert.equal(bay.room.visible, true)
    assert.equal(opening.visible, y <= 0)
    assert.equal(bay.room.getObjectByName('Floor markings').visible, y > 0)
    assert.deepEqual(bay.room.scale.toArray(), [1, 1, 1])
    assert.equal(camera.near, 0.055)
  }
  camera.position.set(0, -1, 2)
  bay.update(camera, false)
  assert.equal(opening.children.filter((side) => side.visible).length, 3)
  camera.position.set(0, -2, 0)
  bay.update(camera, false)
  assert.ok(opening.children.every((side) => side.visible))
  bay.update(camera, true)
  assert.equal(bay.room.visible, false)
  assert.equal(camera.near, 0.055)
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

test('one pedal drives the selected direction and low range limits both directions', () => {
  const c = freshRide()
  c.low = true
  assert.equal(shift(c, true), false)
  move(c, 2, 1)
  const forward = c.speed
  assert.ok(forward > 0 && forward < topSpeed)
  move(c, 1)
  assert.equal(c.speed, 0)
  move(c, 2, -1)
  assert.ok(Math.abs(c.speed + forward) < 1e-6)
  assert.equal(shift(c, false), false)
  move(c, 1)
  assert.equal(c.speed, 0)
  assert.equal(shift(c, false), true)
})
test('24V uses the upgrade scenario, retains momentum on switching and survives respawn', () => {
  const c = freshRide()
  move(c, 1.2, 1)
  c.motor = '24v'
  move(c, 0.1, 1)
  assert.ok(c.speed > topSpeed && c.speed < upgrade.speed)
  move(c, 0.8, 1)
  assert.equal(c.speed, upgrade.speed)
  resetRide(c)
  assert.equal(c.motor, '24v')
  assert.equal(c.speed, 0)
})
test('every build can climb and descend the curb in either gear', () => {
  for (const motor of motors) {
    for (const { heading, throttle, direction } of [
      { heading: 0, throttle: 1, direction: 1 },
      { heading: Math.PI, throttle: 1, direction: -1 },
      { heading: Math.PI, throttle: -1, direction: 1 },
      { heading: 0, throttle: -1, direction: -1 },
    ]) {
      const c = {
        ...freshRide(),
        x: 7,
        z: street.near - direction * 1.25,
        yaw: heading,
        motor,
      }
      // Stop sampling just beyond the lip, before faster builds reach the house.
      for (let tick = 0; tick < 480 && direction * (c.z - street.near) < 0.85; tick++)
        move(c, 1 / 120, throttle)
      assert.ok(
        direction * (c.z - street.near) > 0.7,
        `${motor} ${throttle > 0 ? 'forward' : 'reverse'} crossed the curb`,
      )
      assert.ok(Math.abs(c.speed) > 0.15)
    }
    const driveway = { ...freshRide(), z: 8, motor }
    move(driveway, motor === 'ebike' ? 1 : 3, 1)
    assert.ok(driveway.z > street.near, 'driveway cut remains a clear, gentler crossing')
  }
})
test('straddling a curb keeps moving along it with two wheels on each height', () => {
  for (const motor of motors) {
    for (const { heading, throttle, direction } of [
      { heading: Math.PI / 2, throttle: 1, direction: 1 },
      { heading: -Math.PI / 2, throttle: 1, direction: -1 },
      { heading: -Math.PI / 2, throttle: -1, direction: 1 },
      { heading: Math.PI / 2, throttle: -1, direction: -1 },
    ]) {
      const c = {
        ...freshRide(),
        x: 7,
        z: street.near,
        yaw: heading,
        motor,
      }
      const initial = wheelPlane(c.x, c.z, c.yaw)
      assert.ok(Math.abs(initial.roll) > 0.1, 'contact patches span both sides of the curb')
      // Compare the same stretch of raised curb before the next driveway.
      for (let tick = 0; tick < 360 && direction * (c.x - 7) < 1.8; tick++) move(c, 1 / 120, throttle)
      assert.ok(direction * (c.x - 7) > 1.5, 'truck traveled along the curb')
      assert.ok(Math.abs(c.speed) > 0.15, 'curb did not become a horizontal wall')
      assert.ok(
        Math.abs(wheelPlane(c.x, c.z, c.yaw).roll + c.roll) > 0.04,
        'body follows the unequal tire heights',
      )
    }
  }
})
test('a rock remains a solid collision and allows reversing out', () => {
  for (const motor of motors) {
    const rock = { ...freshRide(), x: 4.98, z: 2.5, yaw: Math.PI, motor }
    move(rock, 4, 1)
    assert.ok(rock.z > 0.79 && rock.z < 1)
    assert.equal(rock.speed, 0)
    move(rock, 1, -1)
    assert.ok(rock.z > 1.1)
  }
})
test('a glancing deck impact preserves tangential travel', () => {
  const deck = obstacles.find((o) => o.kind === 'deck')
  assert.ok(deck)
  const c = {
    ...freshRide(),
    x: deck.x,
    z: deck.z - deck.d / 2 - 0.48,
    yaw: Math.PI - 2.1,
    speed: topSpeed,
  }
  move(c, 0.04, 1)
  const gap = deck.z - deck.d / 2 - c.z
  assert.ok(c.x > deck.x + 0.02 && gap >= 0.468 && gap < 0.48)
  assert.ok(c.pitch > 0 && Math.abs(c.slip) > 0.01)
})
test('tire contacts follow the street grade, crown, grass and dropped driveway apron', () => {
  assert.ok(elevation(10, 14) - elevation(-10, 14) > 0.8)
  assert.ok(elevation(0, 14) > elevation(0, street.near))
  assert.ok(elevation(0, 0) > elevation(0, street.near))
  for (const [x, raised] of [
    [0, false],
    [6, true],
  ]) {
    const lip = elevation(x, street.near - 0.1) - elevation(x, street.near)
    assert.equal(lip > 0.09, raised)
  }
  assert.ok(wheelPlane(0, 14, 0).roll > 0.035)
  assert.ok(Math.abs(wheelPlane(7, 5, 1).twist) > 0.0001)
  const up = { ...freshRide(), z: 14, yaw: Math.PI / 2 },
    down = { ...up, yaw: -Math.PI / 2 }
  move(up, 0.35, 1)
  move(down, 0.35, 1)
  assert.ok(down.speed > up.speed)
  const turf = { ...freshRide(), x: 8, z: 2.5 }
  move(turf, 2, 1)
  assert.ok(turf.speed > 0 && turf.speed < topSpeed)
})
