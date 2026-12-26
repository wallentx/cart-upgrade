import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { filmDuration, frame, filmDrive, filmChapters } from '../src/upgrade/timeline.ts'
import { cues } from '../src/upgrade/cues.ts'
import { buildPrice, products } from '../src/upgrade/catalog.ts'
import { defaults, scenario, mph } from '../src/upgrade/scenario.ts'

test('both MP3s and transcripts match the entire paced timeline', async () => {
  assert.equal(cues.length, 17)
  assert.equal(filmDuration, 192)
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
      assert.equal(animation, cue.source)
      assert.ok(cue.seconds >= 8 && cue.seconds >= copy.seconds + 2.3)
      assert.ok(transcript.toString().includes(copy.voice))
      assert.ok(vtt.toString().includes(copy.text))
    }
  }
  assert.notEqual(frame(125, '80042').copy.id, frame(125, '13882').copy.id)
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
  assert.equal(filmDrive(11, calc).speed, 0)
  assert.equal(filmDrive(filmChapters.at(-1)[0], calc).speed, 0)
  assert.ok(filmDrive(filmDuration, calc).speed > calc.speed * 0.99)
})

test('garage totals count one battery option, receiver and quoted motor quantity', () => {
  assert.equal(products.length, 4)
  for (const p of products) assert.ok(p.url.startsWith('https://www.magiccars.com/products/'))
  const unit = products[0].price
  assert.deepEqual(buildPrice('80042', 2), { total: 28870 + 2 * (unit ?? 0), missing: unit === null ? 1 : 0 })
  assert.deepEqual(buildPrice('13882', 2, 5025), { total: 49922, missing: 0 })
  assert.deepEqual(buildPrice('80042', 1, 8000), { total: 36870, missing: 0 })
})
