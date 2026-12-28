import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { SAVE_KEYS } from '../src/utils/saveManager.js'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const portable = new URL('../outputs/ui-review/第五章·海洋深渊试玩.html', import.meta.url)
const url = new URL(process.env.QA_URL || portable.href)
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL })
const page = await browser.newPage({ viewport: { width: 820, height: 1040 }, reducedMotion: 'reduce', storageState: process.env.QA_STORAGE_STATE })
page.setDefaultTimeout(6000)
const errors = []
page.on('pageerror', error => errors.push(error.message))
const button = name => page.getByRole('button', { name }).first()
const badges = page.getByRole('button', { name: '太棒了！', exact: true })
async function dismissBadges() {
  while (await badges.count()) {
    await badges.last().click({ force: true })
    await page.waitForTimeout(400) // AnimatePresence finishes the departing badge before the next click.
  }
}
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
// 只有旧的离线试玩页沿用原按钮，且空场也要先经过攻击阶段。
const offline = url.protocol === 'file:'
const chooseAttacker = button(offline
  ? /^((?:不再出牌\s*)?准备攻击|选伙伴出击|进入攻击(?: →)?)$/
  : /^(?:不再出牌\s*)?准备攻击$/)
const passTurnName = offline ? /^(让对方行动|结束回合)$/ : /^让对方行动$/
const passTurn = button(passTurnName)
const nextPhase = chooseAttacker.or(page.locator('[data-game-screen]:has([data-battle-phase=main])')
  .getByRole('button', { name: passTurnName }))
async function passWithoutAttacker() {
  if (offline && await chooseAttacker.isVisible()) await chooseAttacker.click()
  await passTurn.click()
}
const roundTwo = () => (classic ? page.locator('[data-top-bar]').getByText(/^(R2|第 2 回合)$/)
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
async function fight(focusId, playMoreCards = true, acceptDefeat = false) {
  // Drive the same controls as the player, including quizzes and environmental events.
  const deadline = Date.now() + 150000
  while (Date.now() < deadline) {
    try {
      if (await result.isVisible()) {
        const won = (await result.innerText()).includes('胜利')
        if (!acceptDefeat) assert(won, await result.innerText())
        return won
      }
      if (await button(/^继续 ▶/).isVisible()) {
        await button(/^继续 ▶/).click({ timeout: 1500 })
        await page.waitForTimeout(1300) // The awakened strike resolves after its animation.
      } else if (await button(/^A\. /).isVisible()) {
        await button(/^A\. /).click({ timeout: 1500 })
      } else if (await button(/^确认$/).isVisible()) {
        await button(/^确认$/).click({ timeout: 1500 })
      } else if (await button(/我看好了/).isVisible()) {
        await button(/我看好了/).click({ timeout: 1500 })
      } else if (await page.locator('.sp-choice-panel [data-card-id]').first().isVisible()) {
        await page.locator('.sp-choice-panel [data-card-id]').last().click({ timeout: 1500 })
      } else if (await nextPhase.isVisible()) {
        const affordable = classic ? page.locator('[data-hand-card].opacity-100').first()
          : page.locator('[data-hand-card]:not(:has([data-shortfall],[data-faction-lock])) [data-face-action]').first()
        const freeSlots = row('player').locator(':scope > div:not(:has([data-card-id]))')
        if (playMoreCards && await affordable.isVisible() && await freeSlots.count()) {
          await affordable.click({ timeout: 1500 })
          if (await button(/使用事件/).isVisible()) { await button(/使用事件/).click({ timeout: 1500 }); continue }
          if (await empty().isVisible()) { await empty().click({ timeout: 1500 }); continue }
        }
        await nextPhase.click({ timeout: 1500 })
      } else if (focusId && await enemyTargets.filter({ has: page.locator(`[data-card-id="${focusId}"]`) }).count()) {
        await face(enemyTargets.filter({ has: page.locator(`[data-card-id="${focusId}"]`) })).click({ timeout: 1500 })
      } else if (await page.locator('[data-leader-panel][data-attack-target]').isVisible()) {
        if (focusId === 'anglerfish' && !process.env.QA_CAMPAIGN) assert.match(await page.locator('.ocean-note').innerText(), /击败对方队长/)
        if (classic) await page.locator('[data-leader-panel][data-attack-target]').click({ timeout: 1500 })
        else await button(/^攻击队长$/).click({ timeout: 1500 })
      } else if (await enemyTargets.count()) {
        await face(enemyTargets.first()).click({ timeout: 1500 })
      } else if (await action('[data-ready]').isVisible()) {
        await action('[data-ready]').click({ timeout: 1500 })
      } else if (await passTurn.isVisible()) {
        await passTurn.click({ timeout: 1500 })
      } else {
        await page.waitForTimeout(150)
      }
    } catch (error) {
      // A turn can open a weather, quiz or SP dialog between the visibility check and the click.
      if (error.name !== 'TimeoutError') throw error
      const interrupted = await Promise.all([button(/^确认$/), button(/^A\. /), button(/^继续 ▶/), button(/我看好了/), page.locator('.sp-choice-panel'), result].map(control => control.isVisible()))
      if (!interrupted.some(Boolean)) throw error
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

async function auditPractice() {
  await page.goto(url.href)
  if (!offline && !url.searchParams.has('preview')) {
    await page.locator('.camp-page, .home-menu').first().waitFor()
    if (await page.locator('.camp-page').isVisible()) {
      if (await button('先逛逛营地').isVisible()) await button('先逛逛营地').click()
      await button(/^选择关卡$/).click()
    } else {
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
  await chooseAttacker.click()
  await action('[data-ready]').click()
  assert.equal(await row('enemy').locator('[data-card-id]').count(), 2)
  assert.equal(await enemyTargets.count(), 1)
  assert.equal(await enemyTargets.locator('[data-card-id=anglerfish]').count(), 1)
  assert.equal(await button(/^攻击队长$/).count(), 0)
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
  await passWithoutAttacker()
  await roundTwo()
  await card('player', 'jellyfish_stealth').getByLabel('攻击 2000', { exact: true }).waitFor()
  await card('player', 'bee_worker').getByLabel('攻击 1500', { exact: true }).waitFor()
  await finish(3)

  await openStop(4)
  await checkHp('player', 'octopus_genius', '2000/4000')
  await play('tube_worm_vent')
  await checkHp('player', 'octopus_genius', '2000/4000')
  await play('jellyfish_stealth')
  await chooseAttacker.click()
  await passTurn.click()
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
  await chooseAttacker.click()
  await action('[data-ready]').click()
  await enemyTargets.filter({ has: page.locator('[data-card-id="giant_squid"]') }).locator('[data-face-action]').click()
  if (await button(/^A\. /).isVisible()) {
    await button(/^A\. /).click()
    await button(/^继续 ▶/).click()
  }
  await passTurn.click()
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
    await passWithoutAttacker()
    await roundTwo()
    await play('bee_worker')
    assert.match(await page.locator('.ocean-note').innerText(), /蜜蜂刚上场，下回合再看/)
    await chooseAttacker.click()
    await passTurn.click()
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
  await page.locator('[data-top-bar]').getByText(/^(R1|第 1 回合)$/).waitFor()
  const attackLabel = (await chooseAttacker.innerText()).trim().replace(/^不再出牌\s*/, '').replace(/\s*→$/, '')
  assert((await page.locator('.ocean-note').innerText()).includes(attackLabel))
  await chooseAttacker.click()
  await action('[data-ready]').click()
  assert.match(await page.locator('.ocean-note').innerText(), /安康鱼守护着队友，点它/)
  await leaveBattle()
  await lateBee()
  await alternativeWins()
  assert.equal(await route.getByRole('button', { name: /已通过 · 再试一次/ }).count(), 5)
  assert.deepEqual(await save(), classicSave)
  assert.deepEqual(errors, [])
  console.log('Five consecutive wins, encounter checks and campaign save isolation passed.')
}

async function auditCampaign() {
  assert(url.protocol.startsWith('http'), 'Use the official campaign homepage')
  await page.goto(url.href)
  await page.locator('.camp-page').waitFor()
  if (await button('先逛逛营地').isVisible()) await button('先逛逛营地').click()
  await button('选择关卡').click()
  if (process.env.QA_CLASSIC) { await button(/^经典$/).click(); classic = true }
  await page.locator('[data-chapter-id="ch5"]').click()
  await page.getByRole('status').filter({ hasText: /超级细菌/ }).waitFor()
  assert.equal(await page.locator('[data-stage-id="stage_5_1"]').count(), 0)
  // A returning family who already cleared the prior boss. All subsequent
  // progression and payouts come from normal UI actions in this isolated profile.
  await page.evaluate(() => {
    localStorage.setItem('bio-heroes-campaign', JSON.stringify({
      stageStars: { '4-4': 1 }, claimedRewards: { '4-4_first': true },
    }))
  })
  await page.reload()
  const snapshot = () => page.evaluate(() => ({
    progress: JSON.parse(localStorage.getItem('bio-heroes-campaign')),
    wallet: JSON.parse(localStorage.getItem('bio-heroes-economy')),
  }))
  await button('继续探险').click()
  const before = await snapshot()
  assert.equal(before.progress.stageStars.stage_4_8, 1)
  assert.equal(before.progress.claimedRewards.stage_4_8_first, true)
  await page.getByRole('dialog').getByText(/可用自己的卡组/).waitFor()
  await button(/开始战斗/).click()
  const receipt = result.locator('[data-ocean-receipt]')
  const borrow = async () => {
    await page.getByRole('heading', { name: '选择出战卡组' }).waitFor()
    await dismissBadges()
    await button('借本关推荐卡组').click()
  }
  let coins = before.wallet.coins
  for (let n = 1; n <= 5; n++) {
    let cleared = false
    for (let attempt = 0; attempt < 12 && !cleared; attempt++) {
      await borrow()
      await page.locator('.ocean-note').filter({ hasText: '5-' + n }).waitFor()
      cleared = await fight(n === 5 ? 'giant_squid' : null, true, true)
      await receipt.waitFor()
      if (!cleared) {
        assert.equal((await snapshot()).wallet.coins, coins)
        await button(/再来一局/).click()
      }
    }
    assert(cleared, 'Could not clear 5-' + n)
    const state = await snapshot()
    const id = 'stage_5_' + n
    const stars = state.progress.stageStars[id]
    const base = 300 + n * 100
    const earned = base + (stars === 3 ? base / 2 : 0)
    coins += earned
    assert((await receipt.innerText()).includes('+' + earned))
    assert.equal(Boolean(state.progress.claimedRewards[id + '_three']), stars === 3)
    assert(stars >= 1 && stars <= 3)
    assert.equal(state.wallet.coins, coins)
    assert.equal(state.wallet.diamonds, before.wallet.diamonds + (n === 5 ? 20 : 0))
    assert.equal(state.progress.claimedRewards[id + '_first'], true)
    assert.deepEqual(state.progress.homeResume, { id, finished: true })
    assert.deepEqual(state.wallet.collection, before.wallet.collection)
    console.log('Official 5-' + n + ' cleared: ' + stars + ' stars, wallet ' + coins)
    if (n < 5) await button(/下一关/).click()
  }
  assert.match(await receipt.innerText(), /海洋深渊全章通关/)
  const final = await snapshot()
  assert.equal(final.progress.claimedRewards.ch5_complete, true)
  assert.equal(await button(/下一关/).count(), 0)
  assert.equal(final.wallet.battlesWon, (before.wallet.battlesWon || 0) + 5)
  assert(final.wallet.quizTotalAnswered > (before.wallet.quizTotalAnswered || 0))
  await page.reload()
  await button('选择关卡').click()
  await page.locator('[data-chapter-id="ch5"]').click()
  await page.locator('[data-stage-id="stage_5_5"]').waitFor()
  if (process.env.QA_ROUTE_IMAGE) {
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(() => Array.from(document.querySelectorAll('[data-stage-id^="stage_5_"]')).every(stop => Number(getComputedStyle(stop).opacity) >= 0.99))
    await page.screenshot({ path: process.env.QA_ROUTE_IMAGE, fullPage: true })
  }
  await page.locator('[data-stage-id="stage_5_1"]').click()
  await button(/开始战斗/).click()
  await button('用我的卡组').click()
  await button(/一键组卡|出战/).click()
  await page.locator('.opening-modal').waitFor()
  await button(/不换了/).click()
  if (classic) await button('🚪').click()
  else {
    await page.locator('.field-toolbar summary').click()
    await button(/退出/).click()
  }
  await button('确认退出').click()
  await page.locator('[data-chapter-id="ch5"]').waitFor()
  const replayed = await snapshot()
  assert.equal(replayed.wallet.coins, coins)
  assert.equal(replayed.wallet.diamonds, final.wallet.diamonds)
  assert.deepEqual(replayed.progress.stageStars, final.progress.stageStars)
  assert.equal(replayed.wallet.battlesTotal, final.wallet.battlesTotal + 1)
  assert.equal(replayed.wallet.battlesWon, final.wallet.battlesWon)
  await page.locator('[data-chapter-id="ch5"]').click()
  await page.locator('[data-stage-id="stage_5_2"]').click()
  await button(/开始战斗/).click()
  await dismissBadges()
  await button('沿用上次的卡组').click()
  await page.locator('.opening-modal').waitFor()
  console.log('Verified custom deck selection, mulligan, surrender and reuse for a different stage.')
  assert.deepEqual(errors, [])
}

try {
  if (process.env.QA_CAMPAIGN) await auditCampaign()
  else await auditPractice()
} catch (error) {
  console.error((await page.locator('body').innerText()).slice(-1800))
  throw error
} finally {
  await browser.close()
}
