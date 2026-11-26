// Browser regression for the portable game's draw path and the entire owned catalog.
// Uses an isolated browser context; the game bundle and player saves are never modified.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { ALL_DEX_CARDS } from '../src/data/dexSets.js'
import { COLLECTION_ACHIEVEMENTS, BATTLE_ACHIEVEMENTS, QUIZ_ACHIEVEMENTS } from '../src/data/achievements.js'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const url = pathToFileURL(resolve(process.argv[2] || 'outputs/ui-review/生物英雄传·全游戏试玩.html')).href
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL })
const allIds = ALL_DEX_CARDS.map(c => c.id)
const achievements = [...COLLECTION_ACHIEVEMENTS, ...BATTLE_ACHIEVEMENTS, ...QUIZ_ACHIEVEMENTS].map(a => a.id)

async function game(owned) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  await ctx.addInitScript(({ owned, achievements }) => {
    const key = 'bio-heroes-full-preview/bio-heroes-'
    localStorage.setItem(key + 'intro-seen', '1')
    localStorage.setItem(key + 'tutorial', JSON.stringify({ graduated: true, completedLevels: [1, 2, 3, 4, 5] }))
    localStorage.setItem(key + 'economy', JSON.stringify({
      saveVersion: 3, collection: Object.fromEntries(owned.map(id => [id, 1])), coins: 2000,
      diamonds: 60, fragments: {}, unlockedAchievements: achievements,
    }))
  }, { owned, achievements })
  const page = await ctx.newPage()
  await page.goto(url)
  return page
}

async function visibleImage(locator) {
  await locator.waitFor()
  return locator.evaluate(async img => {
    await img.decode()
    if (!(img.naturalWidth && img.clientWidth && img.clientHeight)) throw new Error('Missing card illustration')
    return img.getAttribute('src')
  })
}

try {
  const page = await game(['ant_soldier'])
  const id = 'norovirus_storm'
  const pool = ALL_DEX_CARDS.filter(c => c.type !== 'sp' && c.rarity === 'R')
  const index = pool.findIndex(c => c.id === id)
  assert(index >= 0)
  await page.getByRole('button', { name: /抽卡/ }).first().click()
  // Fix only the two synchronous random draws (rarity, then index) of this click.
  await page.getByRole('button', { name: /单抽/ }).evaluate((button, indexRoll) => {
    const random = Math.random
    const rolls = [.95, indexRoll]
    Math.random = () => rolls.shift() ?? random()
    try { button.click() } finally { Math.random = random }
  }, (index + .5) / pool.length)
  const source = await visibleImage(page.locator(`[data-flip-card="${id}"] img`))
  const reveal = page.locator(`[data-showcase-card="${id}"]`)
  assert.equal(await visibleImage(reveal.locator('[data-detail-art]')), source)
  assert.deepEqual(await reveal.locator('.card-vitals dd').allTextContents(), ['2000', '1000', '1'])
  await page.evaluate(() => document.fonts.ready)
  const client = await page.context().newCDPSession(page)
  await client.send('DOM.enable')
  await client.send('CSS.enable')
  const { root } = await client.send('DOM.getDocument')
  const { nodeIds } = await client.send('DOM.querySelectorAll', {
    nodeId: root.nodeId, selector: '[data-showcase-card] .card-vitals dt span',
  })
  assert.equal(nodeIds.length, 3)
  for (const nodeId of nodeIds) {
    const { fonts } = await client.send('CSS.getPlatformFontsForNode', { nodeId })
    assert(fonts.some(font => font.familyName === 'Bio Field Symbols' && font.isCustomFont))
  }
  await client.detach()
  await reveal.locator('button').last().click()
  assert.equal(await visibleImage(page.locator(`[data-pull-result="${id}"] img`)), source)

  const dex = await game(allIds)
  await dex.getByRole('button', { name: /收集/ }).first().click()
  const faces = dex.locator('.grid > button:has(> [data-card-id])')
  await faces.first().waitFor()
  assert.equal(await faces.count(), allIds.length)
  for (const cardId of allIds) {
    const face = dex.locator(`.grid > button:has(> [data-card-id="${cardId}"])`)
    const thumbnail = await visibleImage(face.locator('img'))
    await face.click()
    const detail = dex.getByRole('dialog')
    assert.equal(await visibleImage(detail.locator('[data-detail-art]')), thumbnail, cardId)
    await dex.keyboard.press('Escape')
    await detail.waitFor({ state: 'hidden' })
  }
  console.log(`Passed the norovirus draw and ${allIds.length} collectible thumbnails and details.`)
} finally {
  await browser.close()
}
