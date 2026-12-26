import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createShow } from '../src/upgrade/show.ts'
import { createUpgradeKit } from '../src/upgrade/hardware.ts'
import {
  baseline,
  caseHeight,
  chapters,
  chapterAt,
  defaults,
  drive,
  duration,
  launch,
  mph,
  scenario,
  shortage,
  trayTop,
} from '../src/upgrade/scenario.ts'

const calc = scenario(defaults, '80042')
const show = createShow(null, new T.Texture())
const sample = (t, pack = '80042', w = 1280, h = 905) => {
  const motion = show.renderAt(t, pack, scenario(defaults, pack), w, h)
  show.scene.updateMatrixWorld(true)
  return motion
}

test('stock speed, integrated braking, launch and distance use elapsed seconds', () => {
  assert.equal(mph(drive(1, calc).speed), baseline.mph)
  assert.equal(drive(6, calc).speed, 0)
  assert.equal(drive(66, calc).speed, 0)
  assert.ok(Math.abs(drive(5.9999, calc).metres - 5 * baseline.mph * 0.44704) < 1e-6)
  for (const t of [1, 4.8, 66.1, 68, 72]) {
    const derivative = (drive(t + 0.001, calc).metres - drive(t - 0.001, calc).metres) / 0.002
    assert.ok(Math.abs(derivative - drive(t, calc).speed) < 1e-5)
  }
  assert.deepEqual(launch(10, 2, 0), { speed: 0, metres: 0 })
  assert.equal(scenario({ ...defaults, torque: 0 }, '80042').speed, 0)
})

test('scenario labels and values distinguish battery options and propagate assumptions', () => {
  assert.equal(calc.wh, 288)
  assert.ok(Math.abs(calc.runtime - 1.536) < 0.000001)
  assert.equal(calc.wheelRpm, 140)
  assert.equal(calc.wheelTorque, 14.7)
  assert.equal(scenario({ ...defaults, ratio: defaults.ratio * 2 }, '80042').speed, calc.speed / 2)
  assert.equal(scenario(defaults, '13882').runtime, null)
  assert.equal(scenario({ ...defaults, bundleAh: 8 }, '13882').wh, 192)
  assert.equal(shortage('13882'), 4)
  assert.equal(shortage('80042'), 23)
})

test('scrubbing and swapping packs restore the expected assemblies, camera and wheel poses', () => {
  const get = (n) => show.truck.parts.find((p) => p.name === n)
  const { board, gears, packs, chargers } = show.hardware
  const { truck, camera } = show
  for (const [i, [time]] of chapters.entries()) assert.equal(chapterAt(time), i)
  const stock = sample(1)
  assert.equal(show.driver.root.visible, true)
  assert.equal(get('12V battery').visible, true)
  assert.equal(board.visible, false)
  assert.equal(truck.wheels[0].rotation.x, stock.metres / 0.13786)
  sample(15)
  assert.equal(show.driver.root.visible, false)
  assert.ok(get('12V battery').position.y > 3)
  sample(24)
  assert.equal(get('12V battery').visible, false)
  assert.equal(get('Rear left wheel').visible, false)
  sample(28)
  assert.ok(gears.every((p) => p.visible))
  assert.equal(truck.root.visible, false)
  sample(39)
  assert.equal(get('Controller').visible, false)
  assert.ok(board.visible && show.hardware.remote.visible)
  for (const pack of ['80042', '13882']) {
    sample(47, pack)
    assert.ok(packs[pack].visible && chargers[pack].visible)
    assert.equal(Object.values(packs).filter((p) => p.visible).length, 1)
    sample(duration, pack, 390, 844)
    assert.equal(show.driver.root.visible, true)
    assert.equal(chargers[pack].visible, false)
    assert.equal(get('Rear left wheel').visible, true)
    assert.equal(get('Left rear motor').visible, false)
    assert.equal(packs[pack].position.y, trayTop)
    assert.ok(new T.Box3().setFromObject(get('Driver seat'), true).min.y > trayTop + caseHeight[pack] * 0.001)
  }
  const pose = (t) => {
    sample(t)
    return [
      camera.matrixWorld.toArray(),
      ...[...truck.parts, ...show.hardware.items]
        .filter((p) => p.visible)
        .map((p) => [p.name, ...p.matrixWorld.toArray()]),
    ]
  }
  const first = pose(32.1)
  for (let i = 0; i <= duration; i += 0.5) {
    sample(i)
    assert.ok(camera.projectionMatrix.elements.every(Number.isFinite))
    assert.ok(camera.matrixWorld.elements.every(Number.isFinite))
  }
  assert.deepEqual(pose(32.1), first)
  assert.deepEqual(sample(1), stock)
  assert.ok(truck.parts.every((p) => p.visible))
})

test('the exported GLB contains ten independent candidate models with provenance and finite geometry', async () => {
  const bytes = await readFile(new URL('../upgrade-parts.glb', import.meta.url))
  const { scene } = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    '',
  )
  const items = scene.children[0].children
  assert.equal(items.length, 10)
  assert.deepEqual(
    items.map((p) => p.userData.ref),
    createUpgradeKit().children.map((p) => p.userData.ref),
  )
  for (const item of items) {
    assert.ok(item.userData.scope)
    item.traverse((m) => {
      if (!m.isMesh) return
      for (const attr of Object.values(m.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite))
    })
  }
})

test('comparison shots highlight the original assembly with the seat and wheels still mounted', () => {
  const get = (name) => show.truck.parts.find((p) => p.name === name)
  const cases = [
    ['motors', ['Left rear motor', 'Right rear motor', 'Right gearbox', 'Left gearbox']],
    ['battery', ['12V battery']],
    ['controller', ['Controller']],
    ['support', ['Media player', 'Steering actuator', 'Right headlight', 'Left headlight']],
  ]
  for (const [kind, names] of cases) {
    show.renderAt(6, '80042', calc, 1280, 850, drive(6, calc), { kind, progress: 0.5 })
    const highlighted = show.truck.parts.filter((p) =>
      p.children.some((m) => m.material.name === 'Stock highlight'),
    )
    assert.deepEqual(highlighted.map((p) => p.name).sort(), names.sort())
    for (const p of [get('Driver seat'), ...show.truck.wheels]) {
      assert.equal(p.visible, true)
      assert.deepEqual(p.position.toArray(), p.userData.origin)
    }
  }
  sample(14)
  assert.equal(get('Driver seat').visible, false)
})
