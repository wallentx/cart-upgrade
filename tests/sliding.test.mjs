import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Scene } from 'three'
import { advance, bikeSpeed, freshRide, resetRide, shift } from '../src/world/driving.ts'
import { tireRadius } from '../src/world/terrain.ts'
import { street } from '../src/world/plan.ts'
import { createSkids } from '../src/world/skids.ts'

const launch = () => ({
  ...freshRide(),
  motor: 'ebike',
  x: -9,
  z: (street.near + street.far) / 2,
  yaw: Math.PI / 2,
})
const gas = { pedal: true, steer: 0 },
  release = { pedal: false, steer: 0 }

test('arcade launch spins the driven axle, hooks up, then skids on lift-off', () => {
  const c = launch()
  advance(c, gas, 0.1)
  assert.equal(c.rearSpeed, bikeSpeed)
  assert.ok(c.rearSpeed > c.speed * 5 && c.rearTravel > c.travel)
  assert.ok(c.skid > 0.9)
  advance(c, gas, 0.2)
  assert.ok(c.speed > 8 * 0.44704 && c.speed < 14 * 0.44704)
  advance(c, gas, 0.3)
  assert.ok(c.skid > 0.9 && c.rearSpeed - c.speed > 5)
  const extraRotations = (c.rearTravel - c.travel) / (2 * Math.PI * tireRadius)
  assert.ok(extraRotations > 6, 'rear tires still spinning well ahead of the truck')
  advance(c, gas, 0.55)
  assert.equal(c.speed, bikeSpeed)
  assert.equal(c.skid, 0)
  advance(c, release, 0.15)
  assert.ok(c.speed > bikeSpeed * 0.8 && c.rearSpeed < c.speed * 0.1)
  assert.ok(c.skid > 0.9)
  assert.equal(shift(c, false), false)
  advance(c, release, 3)
  assert.equal(c.speed, 0)
  assert.equal(c.skid, 0)
  assert.ok(shift(c, false))
})

test('a hard turn carries momentum sideways and countersteering catches it in either direction', () => {
  for (const steer of [-1, 1]) {
    const c = launch()
    advance(c, gas, 1.15)
    assert.equal(c.speed, bikeSpeed)
    const start = { ...c }
    advance(c, { pedal: true, steer }, 0.3)
    assert.ok(c.slip * steer < -4)
    assert.ok(c.skid > 0.8)
    assert.ok(c.x - start.x > 3.5 && Math.abs(c.z - start.z) < 0.5)
    assert.ok((c.yaw - start.yaw) * steer > 0.6)
    const outward = { ...c }
    advance(c, { pedal: true, steer: -steer }, 0.22)
    advance(outward, { pedal: true, steer }, 0.22)
    assert.ok(Math.abs(c.slip) < Math.abs(outward.slip) * 0.25)
    advance(c, release, 2.5)
    assert.equal(c.slip, 0)
    assert.equal(c.speed, 0)
    resetRide(outward)
    assert.equal(outward.rearTravel, 0)
    assert.equal(outward.rearSpeed, 0)
    assert.equal(outward.skid, 0)
  }
})

test('rear tire scuffs pause, clear on respawn and fade after the slide', () => {
  const scene = new Scene(),
    update = createSkids(scene, new PerspectiveCamera()),
    c = launch()
  const tracks = scene.getObjectByName('Plastic tire scuffs')
  update(c, 0, true)
  advance(c, gas, 0.2)
  assert.ok(update(c, 0.2, false))
  assert.ok(tracks.visible)
  const paused = tracks.instanceMatrix.array.slice()
  assert.ok(update(c, 0, false))
  assert.deepEqual(tracks.instanceMatrix.array, paused)
  resetRide(c)
  assert.equal(update(c, 0, true), false)
  assert.ok(!tracks.visible)
  advance(c, release, 0.05)
  advance(c, gas, 0.15)
  assert.ok(update(c, 0.15, false))
  c.skid = 0
  for (let i = 0; i < 22; i++) update(c, 0.1, false)
  assert.ok(!tracks.visible)
})
