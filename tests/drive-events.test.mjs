import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advance, freshRide, topSpeed } from '../src/world/driving.ts'
import { obstacles, street } from '../src/world/plan.ts'

const pedal = { pedal: true, steer: 0 }

test('curb contact reports a finite bump for both a climb and a drop', () => {
  for (const direction of [-1, 1]) {
    const ride = {
      ...freshRide(),
      x: 7,
      z: street.near - direction * 1.3,
      yaw: direction > 0 ? 0 : Math.PI,
      speed: topSpeed,
    }
    let bump = 0
    for (let step = 0; step < 180 && direction * (ride.z - street.near) < 0.8; step++)
      bump = Math.max(bump, advance(ride, pedal, 1 / 120).bump)
    assert.ok(bump > 0.05, direction > 0 ? 'climb emitted a bump' : 'drop emitted a bump')
  }
})

test('ordinary pavement and a parked tire on the curb do not emit a bump', () => {
  const road = { ...freshRide(), x: 0, z: 14, yaw: Math.PI / 2, speed: topSpeed }
  const smooth = advance(road, pedal, 1 / 5)
  assert.ok(smooth.bump < 0.01)

  const straddle = { ...freshRide(), x: 7, z: street.near, yaw: Math.PI / 2 }
  assert.equal(advance(straddle, { pedal: false, steer: 0 }, 1 / 2).bump, 0)
})

test('solid impacts report only on inward contact and settle without repeated thuds', () => {
  const deck = obstacles.find((block) => block.kind === 'deck')
  assert.ok(deck)
  const ride = {
    ...freshRide(),
    x: deck.x,
    z: deck.z - deck.d / 2 - 0.7,
    yaw: 0,
    speed: topSpeed,
  }
  let hit = 0
  for (let step = 0; step < 60; step++) hit = Math.max(hit, advance(ride, pedal, 1 / 120).impact)
  assert.ok(hit > 0.15)
  assert.equal(ride.speed, 0)
  assert.equal(advance(ride, pedal, 1 / 4).impact, 0)
})
