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
    for (const key of ['whine', 'rattle', 'torque', 'rolling', 'squeal', 'scrape', 'siren'])
      assert.equal(stopped[key], 0)
    advance(car, { pedal: true, steer: 0 }, 0.12)
    const launch = soundLevels(car, true)
    assert.ok(launch.whine > 0 && launch.rolling > 0)
    if (motor === 'ebike') assert.ok(launch.squeal > 0)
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
  assert.equal(skid.whine, 0)
  assert.ok(skid.rolling > 0 && skid.squeal > 0)
  car.x = 7
  const turf = soundLevels(car, false)
  assert.ok(turf.squeal < skid.squeal && turf.cutoff < skid.cutoff)
  car.warning = 'yard'
  assert.equal(soundLevels(car, false).siren, 0)
  car.warning = 'street'
  const distant = soundLevels(car, false).siren
  car.remaining = 1
  assert.ok(distant > 0 && soundLevels(car, false).siren > distant)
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
