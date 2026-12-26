import { layout, comparisons } from '../src/upgrade/overview.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { filmDuration, frame, filmDrive, filmChapters } from '../src/upgrade/timeline.ts'
import { cues } from '../src/upgrade/cues.ts'
import { selection, buildPrice, products } from '../src/upgrade/catalog.ts'
import { defaults, scenario, mph } from '../src/upgrade/scenario.ts'

test('both MP3s and transcripts match the entire paced timeline', async () => {
  assert.equal(cues.length, 22)
  assert.equal(filmDuration, 264)
  for (const pack of ['80042', '13882']) {
    const base = new URL('../media/upgrade-' + pack, import.meta.url).href
    const [mp3, transcript, vtt] = await Promise.all(
      ['mp3', 'txt', 'vtt'].map((ext) => readFile(new URL(base + '.' + ext))),
    )
    assert.equal(mp3.toString('ascii', 0, 3), 'ID3')
    assert.ok(Math.abs(mp3.length / 10000 - filmDuration) < 0.2) // 80 kb/s
    assert.equal(vtt.toString().split('-->').length - 1, cues.length)
    for (const cue of cues) {
      const { copy, animation } = frame(cue.start, pack)
      assert.equal(animation, cue.source > 0 && cue.source < 6 ? 6 : cue.source)
      assert.ok(cue.seconds >= 8 && cue.seconds >= copy.seconds + 2.3)
      assert.ok(transcript.toString().includes(copy.voice))
      assert.ok(vtt.toString().includes(copy.text))
    }
  }
  for (const at of [45, 190, 203]) assert.notEqual(frame(at, '80042').copy.id, frame(at, '13882').copy.id)
})

test('chapter jumps, rewind, and simulation preserve motion timing', () => {
  const calc = scenario(defaults, '80042')
  for (const [i, [time]] of filmChapters.entries()) assert.equal(frame(time, '80042').chapter, i)
  let last = -1
  for (let tick = 0; tick <= filmDuration * 10; tick++) {
    const t = tick / 10
    const sample = frame(t, '13882')
    assert.ok(sample.animation >= last && sample.animation <= 78)
    last = sample.animation
  }
  assert.equal(last, 78)
  assert.equal(frame(-1, '80042').animation, 0)
  assert.equal(mph(filmDrive(8, calc).speed), 2.8)
  assert.equal(filmDrive(18, calc).speed, 0)
  assert.equal(filmDrive(filmChapters.at(-1)[0], calc).speed, 0)
  assert.ok(filmDrive(filmDuration, calc).speed > calc.speed * 0.99)
})

test('garage totals count one battery option, receiver and quoted motor quantity', () => {
  assert.equal(products.length, 4)
  for (const p of products) assert.ok(p.url.startsWith('https://www.magiccars.com/products/'))
  assert.equal(products[0].price, 8561)
  assert.equal(buildPrice('80042'), 37431)
  assert.equal(buildPrice('80042', 2), 37431)
  assert.equal(buildPrice('13882'), 48433)
  assert.equal(buildPrice('13882', 2, 5025), 49922)
  assert.equal(buildPrice('80042', 1, 8000), 36870)
})

test('the narrated overview uses the garage build and explains the parts before disassembly', () => {
  for (const pack of ['80042', '13882']) {
    const first = frame(0, pack)
    assert.match(first.copy.kicker, /SKY5510/)
    assert.match(first.copy.text, /2.8 mph/)
    const parts = selection(pack, { kits: 2, quote: 5025 })
    assert.equal(
      parts.reduce((sum, p) => sum + p.price, 0),
      buildPrice(pack, 2, 5025),
    )
    assert.equal(parts[1].name, pack === '80042' ? '12 Ah lithium' : 'Twin 12V kit')
    assert.deepEqual(
      cues.slice(1, 6).map((c) => frame(c.start, pack).overview.kind),
      comparisons,
    )
    assert.equal(frame(90, pack).overview, undefined)
    assert.match(frame(90, pack).copy.title, /Lift the seat/)
    for (const cue of cues) {
      const copy = frame(cue.start, pack).copy
      assert.doesNotMatch(
        copy.text + ' ' + copy.voice,
        /unconfirmed|unverified|unknown|still need|verify|before ordering/i,
      )
    }
  }
})

test('preview panel stays separate from the highlighted truck on phone and desktop', () => {
  for (const [width, height] of [
    [390, 844],
    [360, 640],
    [800, 390],
    [1280, 850],
  ]) {
    const { panel, vehicle, stacked } = layout(width, height)
    assert.ok(panel.width > 0 && panel.height > 0 && panel.left >= 0 && panel.left + panel.width <= width)
    assert.ok(panel.top + panel.height <= height - 80)
    if (stacked) assert.ok(vehicle.y + vehicle.height / 2 < panel.top)
    else assert.ok(vehicle.x + vehicle.width / 2 < panel.left)
  }
})
