import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Texture, Vector3 } from 'three'
import { createRideOnModel } from '../src/model.ts'
import { advance, freshRide, motors, bikeSpeed, resetRide, topSpeed, upgrade } from '../src/world/driving.ts'
import { street } from '../src/world/plan.ts'
import { createPowertrain } from '../src/world/powertrain.ts'
import { createSuspension } from '../src/world/suspension.ts'
import { elevation, wheelPlane, tireRadius, wheelbase, track } from '../src/world/terrain.ts'

const pedal = { pedal: true, steer: 0 }
const coast = { pedal: false, steer: 0 }

test('the front tires roll up onto the lip before their centers reach it and stay level at a driveway cut', () => {
  const z = street.near + wheelbase / 2 + 0.03
  for (const x of [0, 7]) {
    const g = wheelPlane(x, z, Math.PI)
    const y = elevation(x - track / 2, z - wheelbase / 2)
    if (x === 0) assert.ok(g.fl - y < 0.01)
    else assert.ok(g.fl - y > 0.02 && g.fl - y < 0.11)
    assert.equal(g.grass, 0)
    assert.ok(Math.abs(g.rl - elevation(x - track / 2, z + wheelbase / 2)) < 0.001)
  }
})

test('split heights reach all four rendered wheel hubs independently of chassis bounce and steering', () => {
  const truck = createRideOnModel(),
    car = new Group(),
    body = new Group()
  car.add(body)
  body.add(truck.root)
  const settle = createSuspension(car, body, truck, new Texture())
  for (const [yaw, offset] of [
    [Math.PI / 2, 0],
    [Math.PI * 0.75, 0.27],
    [Math.PI, 0],
  ]) {
    const c = {
      ...freshRide(),
      x: 7,
      z: street.near + offset,
      yaw,
      steer: 0.3,
      heave: -0.009,
      pitch: 0.023,
      roll: -0.015,
    }
    const ground = settle(c)
    if (offset) assert.ok(Math.abs(ground.twist) > 0.015)
    if (yaw === Math.PI / 2) assert.ok(body.rotation.z > 0.1 && ground.grass === 0.5)
    if (yaw === Math.PI) assert.ok(body.rotation.x < -0.08)
    car.updateMatrixWorld()
    for (const wheel of truck.wheels) {
      const [x, , z] = wheel.userData.origin
      const key = (z > 0 ? 'f' : 'r') + (x > 0 ? 'l' : 'r')
      const hub = wheel.getWorldPosition(new Vector3())
      assert.ok(Math.abs(hub.y - tireRadius - ground[key]) < 0.004, key)
      assert.ok(Math.abs(hub.x - (c.x + x * 0.096 * Math.cos(yaw) + z * 0.1 * Math.sin(yaw))) < 0.001)
      assert.ok(Math.abs(hub.z - (c.z - x * 0.096 * Math.sin(yaw) + z * 0.1 * Math.cos(yaw))) < 0.001)
    }
  }
})

test('climbing a curb costs speed, compresses the suspension and settles after stopping', () => {
  for (const motor of motors) {
    const speed = motor === 'ebike' ? bikeSpeed : motor === '24v' ? upgrade.speed : topSpeed
    const c = { ...freshRide(), motor, speed, x: 7, z: street.near + 0.65, yaw: Math.PI }
    let lowest = speed,
      compression = 0
    for (let tick = 0; tick < 240 && c.z > street.near - 0.46; tick++) {
      advance(c, pedal, 1 / 120)
      compression = Math.max(compression, -c.heave)
      lowest = Math.min(lowest, c.speed)
    }
    assert.ok(c.z <= street.near - 0.46)
    assert.ok(lowest > 0 && lowest < speed * 0.94)
    assert.ok(compression > 0.004 && compression < 0.04)
    advance(c, coast, 2.5)
    assert.equal(c.speed, 0)
    assert.ok(Math.abs(c.heave) + Math.abs(c.pitch) + Math.abs(c.roll) < 0.001)
  }
})

test('the arcade motor is exclusive, reaches 36 mph, steers at speed, and survives respawn', () => {
  const truck = createRideOnModel(),
    kit = createPowertrain(truck)
  kit.select('ebike', '13882')
  assert.ok(kit.bike.visible && !kit.root.visible)
  assert.equal(truck.root.getObjectByName('Left rear motor').visible, false)
  for (const mode of ['24v', 'stock']) {
    kit.select(mode, '80042')
    assert.equal(kit.bike.visible, false)
  }
  const c = { ...freshRide(), motor: 'ebike', z: 14, yaw: Math.PI / 2 }
  advance(c, pedal, 1.15)
  assert.equal(c.speed, 36 * 0.44704)
  advance(c, { ...pedal, steer: 1 }, 0.3)
  assert.ok(c.yaw > Math.PI / 2 && c.steer < 0.2)
  assert.ok(c.speed < bikeSpeed && c.speed > upgrade.speed)
  resetRide(c)
  assert.equal(c.motor, 'ebike')
  assert.equal(c.speed, 0)
  assert.equal(c.heave, 0)
  advance(c, coast, 0.1)
  c.reverse = true
  advance(c, pedal, 0.7)
  assert.equal(c.speed, -3)
})
