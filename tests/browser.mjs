import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { preview } from 'vite'

const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'msedge',
})
const server = await preview({
  preview: { port: 5193, strictPort: true, host: '127.0.0.1' },
})
const errors = []
try {
  for (const entry of ['index.html', 'dist/index.html']) {
    const page = await browser.newPage()
    const destination = pathToFileURL(resolve(entry, '../Lantern-Arcade.html')).href
    await page.goto(pathToFileURL(resolve(entry)).href, { waitUntil: 'commit' })
    await page.waitForURL(destination, { timeout: 10000 })
    await page.click('.spin:enabled', { timeout: 10000 })
    await page.waitForSelector('.spin:enabled', { timeout: 10000 })
    console.log('Passed double-click launch and spin:', entry)
    await page.close()
  }
  for (const url of [
    'http://127.0.0.1:5193/',
    pathToFileURL(resolve('dist/Lantern-Arcade.html')).href,
  ]) {
    const page = await browser.newPage()
    page.setDefaultTimeout(10000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 200))
    })
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    const ready = () => page.waitForSelector('.spin:enabled')
    const saved = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem('lantern-arcade-v1')))
    await page.goto(url)
    await ready()
    for (const [width, height] of [
      [1440, 900],
      [320, 568],
      [812, 375],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(200)
      for (const el of await page
        .locator('.deck button, header button, .frame')
        .all()) {
        const b = await el.boundingBox()
        assert.ok(
          b &&
            b.x >= 0 &&
            b.y >= 0 &&
            b.x + b.width <= width + 1 &&
            b.y + b.height <= height + 1,
          'Outside viewport ' + width + ' ' + JSON.stringify(b),
        )
      }
    }
    await page.click('[aria-label="Increase bet"]')
    await page.click('[aria-label="Decrease bet"]')
    await page.click('.mode:last-child')
    await page.click('[aria-label="Mute"]')
    await page.click('.spin')
    const pending = await saved()
    await page.reload()
    await ready()
    assert.deepEqual(await saved(), pending)
    assert.equal(
      await page.locator('.credits strong').innerText(),
      pending.credits.toLocaleString('en-US'),
    )
    for (let i = 0; i < 5; i++) {
      // Clear the demo session between cabinets to avoid random bonus chains.
      if (i) {
        await page.evaluate(() => localStorage.removeItem('lantern-arcade-v1'))
        await page.reload()
        await ready()
        await page.click('.mode:last-child')
        await page.click('header .pill')
        await page.locator('.choice').nth(i).click()
      }
      if (i === 3) await page.click('[aria-label="Hold reel 1"]')
      await page.click('.spin')
      await ready()
      const session = await saved()
      assert.equal(session.id, i)
      if (i === 3)
        assert.deepEqual(
          [0, 3, 6].map((n) => session.board[n]),
          [0, 3, 2],
        )
      await page.waitForFunction(
        () => document.querySelector('h1 img').naturalWidth > 0,
      )
      await page.click('[aria-label="How to play"]')
      await page.keyboard.press('Escape')
    }
    await page.locator('.mode').first().click()
    await page.locator('.options button').first().click()
    await page.waitForFunction(() =>
      document.querySelector('.spin').innerText.includes('STOP'),
    )
    await page.click('.spin')
    await ready()
    assert.equal(await page.locator('.mode.active').count(), 1)
    assert.deepEqual(errors, [])
    console.log(
      'Passed',
      new URL(url).protocol,
      'all five cabinets, reload, controls and layout',
    )
    await page.close()
  }
} finally {
  await browser.close()
  server.httpServer.close()
}
