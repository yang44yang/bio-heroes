// 用同一浏览器上下文在旧版与候选版之间切换，只使用合成存档。
// PLAYWRIGHT_MODULE、BROWSER_CHANNEL、QA_URL、QA_BASELINE_DIST 与 audit-camp-home.mjs 一致。
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { readFile } from 'node:fs/promises'
import { ALL_DEX_CARDS } from '../src/data/dexSets.js'
import { SAVE_KEYS } from '../src/utils/saveManager.js'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const url = new URL(process.env.QA_URL || 'http://127.0.0.1:4317')
const baseline = process.env.QA_BASELINE_DIST
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL })
const context = await browser.newContext({ serviceWorkers: 'block', reducedMotion: 'reduce',
  viewport: { width: 390, height: 844 } })
const page = await context.newPage()
page.setDefaultTimeout(10000)
const errors = []
page.on('pageerror', e => errors.push(e.message))
const snapshot = () => page.evaluate(keys => Object.fromEntries(keys.map(k => [k, localStorage.getItem(k)])), SAVE_KEYS)
const button = name => page.getByRole('button', { name }).first()
const home = () => page.locator('.camp-page').waitFor()
const ids = ALL_DEX_CARDS.map(c => c.id)
const collection = Object.fromEntries(ids.map((id, i) => [id, 1 + i % 3]))
const count = Object.values(collection).reduce((sum, n) => sum + n, 0)
const deck = { name: '测试卡组', main: ids.slice(0, 25), sp: ids.slice(-3) }
const oldSite = async route => {
  const path = decodeURIComponent(new URL(route.request().url()).pathname)
  await route.fulfill({ path: join(baseline, path === '/' ? 'index.html' : path) })
}
const pattern = url.origin + '/**'
const economy = 'bio-heroes-economy'
try {
  if (baseline) await page.route(pattern, oldSite)
  await page.goto(url.href)
  await home()
  await button('先逛逛营地').click()
  await page.evaluate(({ collection, deck, economy }) => {
    const wallet = JSON.parse(localStorage.getItem(economy))
    localStorage.setItem(economy, JSON.stringify({ ...wallet, collection, coins: 7260, diamonds: 85,
      pityCounter: 43, totalPulls: 83, fragments: { ant_soldier: 17 }, unlockedSPs: ['sp_vaccine_shield'] }))
    localStorage.setItem('bio-heroes-decks', JSON.stringify([deck, null]))
    localStorage.setItem('bio-heroes-deck-drafts', JSON.stringify([null, { main: deck.main.slice(0, 7), sp: [] }]))
    localStorage.setItem('bio-heroes-campaign', JSON.stringify({ _idMigrationVersion: 2,
      stageStars: { stage_2_8: 3 }, claimedRewards: { stage_2_8_first: true, ch2_complete: true } }))
  }, { collection, deck, economy })
  await page.reload()
  await home()
  const original = await snapshot()
  if (baseline) await page.unroute(pattern, oldSite)
  await page.reload()
  await home()
  assert.deepEqual(await snapshot(), original)
  const wallet = JSON.parse(original[economy])
  assert.deepEqual(wallet.collection, collection)
  assert.equal(wallet.coins, 7260)
  await page.locator('.camp-gear').click()
  const [download] = await Promise.all([page.waitForEvent('download'), button('导出存档').click()])
  const data = JSON.parse(await readFile(await download.path(), 'utf8'))
  const preview = backup => page.locator('input[type=file]').setInputFiles({
    name: 'test-save.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)),
  })
  const fewer = { ...wallet.collection }
  delete fewer[ids[1]]
  await preview({ ...data, [economy]: JSON.stringify({ ...wallet, collection: fewer }) })
  await page.getByText(/少了你现在的 2 张卡/).waitFor()
  await button('取消，保留本机进度').click()
  assert.deepEqual(await snapshot(), original)
  await page.evaluate(() => localStorage.setItem('bio-heroes-tutorial-reward-claimed', '1'))
  await preview(data)
  await Promise.all([page.waitForEvent('load'), button('确认恢复备份').click()])
  await home()
  assert.deepEqual(await snapshot(), original)
  // 两个同源标签页同时单抽。二者从同一余额开始，两次扣费与抽卡都应保留。
  const second = await context.newPage()
  second.setDefaultTimeout(10000)
  second.on('pageerror', e => errors.push(e.message))
  await second.goto(url.href)
  await Promise.all([page, second].map(async tab => {
    await tab.getByRole('button', { name: /抽卡/ }).first().click()
    await tab.getByRole('button', { name: /单抽/ }).first().waitFor()
  }))
  await Promise.all([page, second].map(tab => tab.getByRole('button', { name: /单抽/ }).first().click()))
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).totalPulls === 85, economy)
  const after = JSON.parse((await snapshot())[economy])
  assert.equal(after.coins, 7060)
  for (const id of ids) assert(after.collection[id] >= collection[id])
  console.log('PASS two tabs, 2 draws, 200 coins spent, all prior copies retained')
  assert.deepEqual(errors, [])
  console.log('PASS', baseline ? 'upgrade' : 'reload', ids.length, 'IDs,', count,
    'copies, decks, drafts, wallet, progress, missing card warning, cancel and restore')
} finally {
  await browser.close()
}
