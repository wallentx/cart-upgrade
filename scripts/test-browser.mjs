import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const url = 'http://127.0.0.1:4173/cart-upgrade/'
const browser = await chromium.launch({
  channel: 'chrome',
  args: [
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--enable-unsafe-webgpu',
    '--use-vulkan=swiftshader',
    '--enable-features=Vulkan',
    '--disable-vulkan-surface',
  ],
})
try {
  for (const viewport of [
    { width: 1280, height: 850 },
    { width: 390, height: 844 },
  ]) {
    console.log('Testing', viewport)
    const page = await browser.newPage({ viewport })
    page.setDefaultTimeout(45000)
    const problems = []
    page.on('pageerror', (err) => {
      console.error(err)
      problems.push(err.message)
    })
    page.on('crash', () => console.error('Browser page crashed'))
    page.on('response', (response) => {
      if (response.status() >= 400) problems.push(response.url())
    })
    const fallback = viewport.width === 390
    page.on('console', (msg) => {
      if (msg.type() === 'warning') console.log('Browser warning:', msg.text().slice(0, 200))
      if (msg.type() === 'error') {
        console.error(msg.text().slice(0, 500))
        problems.push(msg.text().slice(0, 500))
      }
    })
    await page.goto(url + (fallback ? '?renderer=webgl' : ''))

    await page.waitForSelector('#loading', { state: 'hidden' })
    const backend = await page.getAttribute('html', 'data-renderer')
    console.log('Renderer:', backend)
    if (fallback) assert.equal(backend, 'WebGL 2')
    else assert.equal(backend, 'WebGPU')
    await page.click('button[data-mode="wire"]')
    await page.waitForSelector('#cover')
    await page.screenshot({ path: 'test-wireframe-' + viewport.width + '.png' })
    await page.click('button[data-mode="model"]')
    await page.click('#upgrade')
    await page.waitForSelector('#garage')
    assert.equal(new URL(page.url()).searchParams.get('garage'), '1')
    assert.equal(await page.locator('.part-row a').count(), 4)
    assert.equal(await page.inputValue('#quantity'), '1')
    assert.equal(await page.textContent('.part-row button b'), '$85.61 / pair')
    assert.equal(await page.textContent('#subtotal'), '$374.31')
    await page.fill('#motor-price', '50.25')
    await page.selectOption('#quantity', '2')
    await page.locator('.part-row button').last().click()
    assert.equal(await page.textContent('#subtotal'), '$499.22')
    await page.locator('.part-row button').first().click()
    await page.fill('#motor-price', '')
    assert.equal(await page.inputValue('#quantity'), '1')
    assert.equal(await page.textContent('#subtotal'), '$484.33')
    await page.click('#watch')
    await page.waitForFunction(() => document.querySelector('#seek').valueAsNumber > 0.2)
    assert.equal(await page.inputValue('#pack'), '13882')
    assert.equal(await page.getAttribute('#voice', 'aria-pressed'), 'true')
    await page.click('#voice')
    assert.equal(await page.getAttribute('#voice', 'aria-pressed'), 'false')
    await page.selectOption('#chapters', { label: '2 · Your build' })
    await page.waitForSelector('.selected-list > div')
    assert.match(await page.textContent('.selected-list'), /Twin 12V kit/)
    assert.match(await page.textContent('.selected-list'), /484.33/)
    await page.selectOption('#chapters', { label: '3 · Why motors?' })
    await page.waitForSelector('#comparison[data-kind="motors"] #part-window')
    await page.screenshot({ path: 'test-overview-' + viewport.width + '.png' })
    await page.selectOption('#chapters', { label: '4 · Why 24V?' })
    await page.waitForFunction(() => document.querySelector('.replacement h3').textContent.includes('Twin'))
    await page.selectOption('#chapters', { label: '12 · Battery options' })
    await page.waitForFunction(() => document.querySelector('#scene-title').textContent.includes('Twin'))
    await page.selectOption('#pack', '80042')
    await page.waitForFunction(() => document.querySelector('#scene-title').textContent.includes('lithium'))
    await page.click('#close-film')
    await page.waitForSelector('#garage')
    await page.click('#garage-back')
    await page.waitForSelector('#upgrade')
    assert.equal(new URL(page.url()).pathname, '/cart-upgrade/')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    // Target the actual center of each HUD control, independent of the
    // animation-frame stability heuristic used by locator.click().
    async function tap(selector) {
      const target = page.locator(selector)
      await target.waitFor({ state: 'visible' })
      const rect = await target.boundingBox()
      assert.ok(rect)
      const x = rect.x + rect.width / 2,
        y = rect.y + rect.height / 2
      assert.ok(await target.evaluate((el, [x, y]) => el.contains(document.elementFromPoint(x, y)), [x, y]))
      await page.mouse.click(x, y)
    }
    // Software WebGPU and WebGL can take over 45s to present a whole block
    // with shadows. Bound the Drive checks separately from the viewer tests.
    page.setDefaultTimeout(150000)
    await page.click('#drive')
    await page.waitForSelector('#drive-view')
    assert.equal(new URL(page.url()).searchParams.get('drive'), '1')
    await page.waitForFunction(() => document.querySelector('#zone').textContent === 'Driveway')
    console.log('First driveway frame submitted')
    await page.evaluate(() => {
      const start = OscillatorNode.prototype.start
      window.hornStarts = 0
      OscillatorNode.prototype.start = function (...args) {
        if (this.type === 'triangle') window.hornStarts++
        return start.apply(this, args)
      }
    })
    await tap('#drive-horn')
    const honked = await page.evaluate(() => window.hornStarts)
    assert.ok(honked >= 2)
    await tap('#drive-sound')
    assert.equal(await page.getAttribute('#drive-sound', 'aria-pressed'), 'false')
    assert.ok(await page.isDisabled('#drive-horn'))
    await page.keyboard.press('b')
    assert.equal(await page.evaluate(() => window.hornStarts), honked)
    await page.keyboard.press('m')
    assert.equal(await page.getAttribute('#drive-sound', 'aria-pressed'), 'true')

    if (!fallback) await page.screenshot({ path: 'test-drive-' + viewport.width + '.png' })
    for (const selector of ['#drive-camera', '#drive-power', '#drive-range', '#drive-direction']) {
      console.log('Checking switch', selector)
      await tap(selector)
      assert.equal(await page.getAttribute(selector, 'aria-pressed'), 'true', selector)
    }
    await tap('#drive-bike')
    assert.equal(await page.getAttribute('#drive-bike', 'aria-pressed'), 'true')
    assert.equal(await page.getAttribute('#drive-power', 'aria-pressed'), 'false')
    assert.ok(await page.isVisible('#bike-spec'))
    await page.keyboard.press('u')
    assert.equal(await page.getAttribute('button[data-motor=stock]', 'aria-pressed'), 'true')
    await page.keyboard.press('u')
    assert.equal(await page.getAttribute('#drive-power', 'aria-pressed'), 'true')
    assert.equal(await page.isVisible('#bike-spec'), false)
    await page.waitForFunction(() => document.querySelector('#gear').textContent === 'R')
    assert.equal(await page.textContent('#drive-range'), 'Low')
    assert.equal(await page.textContent('#camera-label'), 'Chase')
    await tap('#drive-direction')
    await page.waitForFunction(() => document.querySelector('#gear').textContent === 'F')
    if (fallback) {
      const forward = await page.locator('[data-command=pedal]').boundingBox()
      await page.mouse.move(forward.x + forward.width / 2, forward.y + forward.height / 2)
      await page.mouse.down()
    } else await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => Number(document.querySelector('#mph').textContent) > 0)
    if (fallback) await page.mouse.up()
    else await page.keyboard.up('ArrowUp')
    console.log('Vehicle moved')
    if (fallback) await tap('#drive-pause')
    else await page.keyboard.press('p')
    await page.waitForFunction(() => document.querySelector('#alert-title').textContent === 'Drive paused')
    console.log('Drive paused')
    assert.ok(await page.isDisabled('#drive-horn'))
    assert.equal(await page.getAttribute('#drive-power', 'aria-pressed'), 'true')
    if (fallback) await page.screenshot({ path: 'test-drive-' + viewport.width + '.png' })
    await tap('#drive-reset')
    await page.waitForFunction(() => document.querySelector('#mph').textContent === '0.0')
    await page.waitForFunction(
      () => document.querySelector('#alert-title').textContent === 'Back on the driveway',
    )
    assert.equal(await page.getAttribute('#drive-power', 'aria-pressed'), 'true')
    console.log('Vehicle respawned')
    await tap('#drive-exit')
    await page.waitForSelector('#drive')
    assert.deepEqual(problems, [])
    await page.close()
  }
} finally {
  await browser.close()
}
