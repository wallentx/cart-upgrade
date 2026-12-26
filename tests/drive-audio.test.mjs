import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { soundLevels } from '../src/world/driveAudio.ts'
import { advance, freshRide, motors } from '../src/world/driving.ts'

test('parked truck is quiet, and the three motor profiles have distinct pitch at speed', () => {
  const pitches = new Set()
  for (const motor of motors) {
    const car = { ...freshRide(), motor }
    const stopped = soundLevels(car, false)
    for (const key of ['hum', 'tone', 'frontTread', 'rearTread', 'rolling', 'scrape', 'siren'])
      assert.equal(stopped[key], 0)
    advance(car, { pedal: true, steer: 0 }, 0.12)
    const launch = soundLevels(car, true)
    assert.ok(launch.hum > 0 && launch.rolling > 0)
    if (motor === 'ebike') assert.ok(launch.scrape > 0)
    advance(car, { pedal: true, steer: 0 }, 0.88)
    const top = soundLevels(car, true)
    assert.ok(top.pitch >= launch.pitch)
    pitches.add(top.pitch)
  }
  assert.equal(pitches.size, 3)
})
test('locked rears, grass and the patrol countdown each change the mix independently', () => {
  const car = { ...freshRide(), motor: 'ebike', speed: 7, rearSpeed: 0, skid: 1 }
  const skid = soundLevels(car, false)
  assert.equal(skid.hum, 0)
  assert.ok(skid.rolling > 0 && skid.scrape > 0)
  assert.equal(skid.rearTread, 0)
  assert.ok(skid.frontTread > 0)
  car.x = 7
  const turf = soundLevels(car, false)
  assert.ok(turf.scrape < skid.scrape && turf.cutoff < skid.cutoff)
  car.warning = 'yard'
  assert.equal(soundLevels(car, false).siren, 0)
  car.warning = 'street'
  const distant = soundLevels(car, false).siren
  car.remaining = 1
  assert.ok(distant > 0 && soundLevels(car, false).siren > distant)
})
test('plastic tread follows axle speed independently through burnout and hookup', () => {
  const car = { ...freshRide(), motor: 'ebike', z: 14, yaw: Math.PI / 2 }
  advance(car, { pedal: true, steer: 0 }, 0.1)
  const spinning = soundLevels(car, true)
  assert.ok(spinning.rearRate > spinning.frontRate)
  assert.ok(spinning.rearTread > spinning.frontTread)
  const stationary = soundLevels({ ...car, speed: 0 }, true)
  assert.equal(stationary.frontTread, 0)
  assert.ok(stationary.rearTread > 0 && stationary.scrape > 0)
  advance(car, { pedal: true, steer: 0 }, 1.1)
  const caught = soundLevels(car, true)
  assert.equal(caught.frontRate, caught.rearRate)
  assert.equal(caught.scrape, 0)
  assert.ok(caught.hum < caught.rearTread)
  const grass = soundLevels({ ...car, x: 7, z: 4 }, true)
  assert.ok(grass.frontTread < caught.frontTread && grass.rearTread < caught.rearTread)
})
test('Drive WAV has three loop regions and three audible one-shot effects', async () => {
  const wav = await readFile(new URL('../media/drive.wav', import.meta.url))
  assert.equal(wav.toString('ascii', 8, 12), 'WAVE')
  assert.equal(wav.readUInt16LE(22), 1)
  const rate = wav.readUInt32LE(24)
  const samples = new Int16Array(wav.buffer, wav.byteOffset + 44, (wav.length - 44) / 2)
  assert.equal(samples.length / rate, 7.25)
  for (const [start, end] of [
    [0, 2],
    [2, 4],
    [4, 6],
    [6, 6.5],
    [6.5, 7],
    [7, 7.25],
  ]) {
    assert.ok(samples.subarray(start * rate, end * rate).some((s) => Math.abs(s) > 1024))
  }
})
