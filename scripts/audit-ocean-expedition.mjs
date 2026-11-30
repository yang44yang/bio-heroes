import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { SAVE_KEYS } from '../src/utils/saveManager.js'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const portable = new URL('../outputs/ui-review/第五章·海洋深渊试玩.html', import.meta.url)
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL })
const page = await browser.newPage({ viewport: { width: 820, height: 1040 }, reducedMotion: 'reduce', storageState: process.env.QA_STORAGE_STATE })
page.setDefaultTimeout(6000)
const errors = []
page.on('pageerror', error => errors.push(error.message))
const button = name => page.getByRole('button', { name }).first()
const route = page.locator('.ocean-route')
const row = side => page.locator(`[data-field-area][data-side="${side}"]`)
const card = (side, id) => row(side).locator(`[data-card-id="${id}"]`).first()
let classic = false
const face = slot => classic ? slot.first() : slot.locator('[data-face-action]').first()
const hand = id => face(page.locator('[data-hand-card]').filter({ has: page.locator(`[data-card-id="${id}"]`) }).first())
const empty = () => face(row('player').locator(':scope > div:not(:has([data-card-id]))').first())
const action = selector => face(row('player').locator(selector).first())
const enemyTargets = row('enemy').locator('[data-attack-target]')
const result = page.locator('.battle-result')
const nextPhase = () => button(classic ? /结束出牌/ : /进入攻击/)
const roundTwo = () => (classic ? page.locator('[data-top-bar]').getByText('R2', { exact: true })
  : page.locator('.field-toolbar').getByText('第 2 回合')).waitFor({ timeout: 16000 })
async function leaveBattle() {
  if (classic) await button('🚪').click()
  else {
    await page.locator('.field-toolbar summary').click()
    await button(/退出/).click()
  }
  await button('确认退出').click()
  await route.waitFor()
}

async function play(id) {
  await hand(id).click()
  await empty().click()
}
async function openStop(number) {
  await route.getByRole('button', { name: new RegExp('^5-' + number) }).click()
  await page.locator('.ocean-note').waitFor()
}
async function checkHp(side, id, hp) {
  await card(side, id).getByLabel('生命 ' + hp, { exact: true }).waitFor()
}
async function fight(focusId, playMoreCards = true) {
  // Drive the same controls as the player, including quizzes and environmental events.
  const deadline = Date.now() + 150000
  while (Date.now() < deadline) {
    if (await result.isVisible()) {
      assert.match(await result.innerText(), /胜利/)
      return
    }
    if (await button(/^继续 ▶/).isVisible()) {
      await button(/^继续 ▶/).click()
      await page.waitForTimeout(1300) // The awakened strike resolves after its animation.
    } else if (await button(/^A\. /).isVisible()) {
      await button(/^A\. /).click()
    } else if (await button(/^确认$/).isVisible()) {
      await button(/^确认$/).click()
    } else if (await button(/我看好了/).isVisible()) {
      await button(/我看好了/).click()
    } else if (await nextPhase().isVisible()) {
      const affordable = page.locator('[data-hand-card]:not(:has([data-shortfall],[data-faction-lock])) [data-face-action]').first()
      const freeSlots = row('player').locator(':scope > div:not(:has([data-card-id]))')
      if (playMoreCards && await affordable.isVisible() && await freeSlots.count()) {
        await affordable.click()
        if (await empty().isVisible()) { await empty().click(); continue }
      }
      await nextPhase().click()
    } else if (focusId && await enemyTargets.filter({ has: page.locator(`[data-card-id="${focusId}"]`) }).count()) {
      await face(enemyTargets.filter({ has: page.locator(`[data-card-id="${focusId}"]`) })).click()
    } else if (await page.locator('[data-leader-panel][data-attack-target]').isVisible()) {
      if (focusId === 'anglerfish') assert.match(await page.locator('.ocean-note').innerText(), /击败敌方主将/)
      if (classic) await page.locator('[data-leader-panel][data-attack-target]').click()
      else await button(/^攻击主将$/).click()
    } else if (await enemyTargets.count()) {
      await face(enemyTargets.first()).click()
    } else if (await action('[data-ready]').isVisible()) {
      await action('[data-ready]').click()
    } else if (await button(/^结束回合$/).isVisible()) {
      await button(/^结束回合$/).click()
    } else {
      await page.waitForTimeout(150)
    }
  }
  throw Error('Timed out playing ' + await page.locator('.ocean-note').innerText())
}
async function finish(number, focusId) {
  await fight(focusId)
  if (focusId) assert.equal(await card('enemy', focusId).count(), 0, 'Featured enemy was defeated')
  if (number === 4) assert.match(await result.innerText(), /管虫给章鱼补了 1,000 生命/)
  if (number === 5) assert.match(await result.innerText(), /回声找到了大王乌贼.*先退场/)
  await button(/^返回航线$/).click()
  await route.waitFor()
  assert.match(await route.locator('li').nth(number - 1).innerText(), /已通过/)
  assert.equal(await route.getByRole('button', { name: /已通过 · 再试一次/ }).count(), number)
  assert.match(await page.getByRole('status').filter({ hasText: '本次航线' }).innerText(), new RegExp(number + ' / 5'))
  console.log('5-' + number + ' won, returned to route, ' + number + '/5 recorded')
}
const save = () => page.evaluate(keys => {
  const prefix = document.getElementById('root').dataset.start === 'ocean' ? 'bio-heroes-ocean-preview/' : ''
  return Object.fromEntries(keys.map(key => [key, localStorage.getItem(prefix + key)]))
}, SAVE_KEYS)

try {
  const url = new URL(process.env.QA_URL || portable.href)
  await page.goto(url.href)
  if (url.protocol !== 'file:' && !url.searchParams.has('preview')) {
    await page.locator('.camp-page, .home-menu').first().waitFor()
    if (await page.locator('.camp-page').isVisible()) await button(/^选择关卡$/).click()
    else {
      if (await button(/我已经会玩了，跳过/).isVisible()) await button(/我已经会玩了，跳过/).click()
      await button(/闯关战役/).click()
    }
    await button(/查看试玩航线/).click()
  }
  await route.waitFor()
  assert.equal(await route.getByRole('button').count(), 5)
  const before = await save()
  if (process.env.QA_STORAGE_STATE) {
    const profile = JSON.parse(await readFile(process.env.QA_STORAGE_STATE, 'utf8'))
    const stored = new Map(profile.origins.find(o => o.origin === url.origin).localStorage.map(item => [item.name, item.value]))
    const expected = Object.fromEntries(SAVE_KEYS.map(key => [key, stored.get(key) ?? null]))
    assert.deepEqual(before, expected, 'The new version must open the existing player save intact')
  }

  await openStop(1)
  await checkHp('player', 'sea_turtle_navigator', '1000/3500')
  await play('clownfish_anemone')
  await card('player', 'sea_turtle_navigator').locator('[data-shield-value]').getByText('2000').waitFor()
  await play('hermit_crab')
  await card('player', 'hermit_crab').locator('[data-shield-value]').getByText('2000').waitFor()
  await finish(1)
  assert.deepEqual(await save(), before, 'The first loan battle must preserve the player save')

  await page.setViewportSize({ width: 390, height: 844 })
  await openStop(2)
  await play('hermit_crab')
  await play('electric_eel_battery')
  await button(/进入攻击/).click()
  await action('[data-ready]').click()
  assert.equal(await row('enemy').locator('[data-card-id]').count(), 2)
  assert.equal(await enemyTargets.count(), 1)
  assert.equal(await enemyTargets.locator('[data-card-id=anglerfish]').count(), 1)
  assert.equal(await button(/^攻击主将$/).count(), 0)
  assert.match(await page.locator('.ocean-note').innerText(), /安康鱼守护着队友，点它/)
  await enemyTargets.locator('[data-card-info]').first().click()
  await page.getByRole('dialog').waitFor()
  await button('关闭卡牌详情').click()
  assert.equal(await enemyTargets.locator('[data-card-id=anglerfish]').count(), 1)
  await finish(2, 'anglerfish')

  await openStop(3)
  for (const [id, forecast] of [['jellyfish_stealth', '2000 → 2000'], ['bee_worker', '2000 → 1500']]) {
    await hand(id).click()
    assert((await page.locator('[data-pressure-forecast]').innerText()).includes(forecast))
    await empty().click()
  }
  await button(/进入攻击/).click()
  await button(/^结束回合$/).click()
  await roundTwo()
  await card('player', 'jellyfish_stealth').getByLabel('攻击 2000', { exact: true }).waitFor()
  await card('player', 'bee_worker').getByLabel('攻击 1500', { exact: true }).waitFor()
  await finish(3)

  await openStop(4)
  await checkHp('player', 'octopus_genius', '2000/4000')
  await play('tube_worm_vent')
  await checkHp('player', 'octopus_genius', '2000/4000')
  await play('jellyfish_stealth')
  await button(/进入攻击/).click()
  await button(/^结束回合$/).click()
  await roundTwo()
  await checkHp('player', 'octopus_genius', '3000/4000')
  await checkHp('player', 'tube_worm_vent', '8000/8000')
  await finish(4)

  await openStop(5)
  await checkHp('enemy', 'giant_squid', '9000/9000')
  await play('sperm_whale')
  await checkHp('enemy', 'giant_squid', '6500/9000')
  assert.match(await page.locator('.ocean-note').innerText(), /抹香鲸正在隐身/)
  await play('sea_turtle_navigator')
  await button(/进入攻击/).click()
  await action('[data-ready]').click()
  await enemyTargets.filter({ has: page.locator('[data-card-id="giant_squid"]') }).locator('[data-face-action]').click()
  if (await button(/^A\. /).isVisible()) {
    await button(/^A\. /).click()
    await button(/^继续 ▶/).click()
  }
  await button(/^结束回合$/).click()
  await page.locator('.field-toolbar').getByText('敌方...', { exact: true }).waitFor()
  assert.match(await page.locator('.ocean-note').innerText(), /抹香鲸正在隐身/)
  await roundTwo()
  assert.doesNotMatch(await page.locator('.ocean-note').innerText(), /抹香鲸正在隐身/)
  await finish(5, 'giant_squid')
  assert.deepEqual(await save(), before)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  if (process.env.QA_ROUTE_IMAGE) {
    await page.setViewportSize({ width: 820, height: 1040 })
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: process.env.QA_ROUTE_IMAGE, fullPage: true })
  }
  async function lateBee() {
    await openStop(3)
    await play('jellyfish_stealth')
    await nextPhase().click()
    await button(/^结束回合$/).click()
    await roundTwo()
    await play('bee_worker')
    assert.match(await page.locator('.ocean-note').innerText(), /蜜蜂刚上场，下回合再看/)
    await nextPhase().click()
    await button(/^结束回合$/).click()
    await page.locator('.ocean-note').filter({ hasText: /蜜蜂受压前后：2000 → 1500/ }).waitFor({ timeout: 16000 })
    if (await button(/^确认$/).isVisible()) await button(/^确认$/).click()
    await leaveBattle()
  }
  async function alternativeWins() {
    await openStop(4)
    await fight(null, false)
    assert.match(await result.innerText(), /下次试试让管虫和受伤的章鱼一起上场/)
    assert.doesNotMatch(await result.innerText(), /管虫给章鱼补了/)
    await button(/^返回航线$/).click()
    await openStop(5)
    await play('sperm_whale')
    await play('sea_turtle_navigator')
    await fight(null, false)
    assert.match(await result.innerText(), /回声找到了大王乌贼.*乌贼还在场上/)
    assert.equal(await card('enemy', 'giant_squid').count(), 1)
    await button(/^返回航线$/).click()
  }
  await lateBee()
  await alternativeWins()
  assert.deepEqual(await save(), before)
  await button(/^经典$/).click()
  classic = true
  const classicSave = await save()
  await page.setViewportSize({ width: 390, height: 844 })
  await openStop(2)
  await page.locator('[data-top-bar]').getByText('R1', { exact: true }).waitFor()
  assert.match(await page.locator('.ocean-note').innerText(), /结束出牌/)
  await button(/结束出牌/).click()
  await action('[data-ready]').click()
  assert.match(await page.locator('.ocean-note').innerText(), /安康鱼守护着队友，点它/)
  await leaveBattle()
  await lateBee()
  await alternativeWins()
  assert.equal(await route.getByRole('button', { name: /已通过 · 再试一次/ }).count(), 5)
  assert.deepEqual(await save(), classicSave)
  assert.deepEqual(errors, [])
  console.log('Five consecutive wins, encounter checks and campaign save isolation passed.')
} catch (error) {
  console.error((await page.locator('body').innerText()).slice(-1800))
  throw error
} finally {
  await browser.close()
}
