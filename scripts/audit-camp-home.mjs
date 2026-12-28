import { walkFirstBattleGuide } from './walk-first-battle-guide.mjs'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { STARTER_COLLECTION, STARTER_EVENT_CARDS } from '../src/data/starterPack.js'
import { computeStreakUpdate, localDateStr } from '../src/data/dailyChallenges.js'
import { starterDeck } from '../src/utils/starterDeck.js'
import { SAVE_KEYS } from '../src/utils/saveManager.js'
import { ALL_DEX_CARDS } from '../src/data/dexSets.js'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const url = new URL(process.env.QA_URL || 'http://127.0.0.1:4317')
const baseline = process.env.QA_BASELINE_DIST
const archiveProfile = process.env.QA_STORAGE_STATE
  ? JSON.parse(await readFile(process.env.QA_STORAGE_STATE, 'utf8')).origins[0].localStorage : []
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL })
const errors = []
const button = (page, name) => page.getByRole('button', { name }).first()
const finishPlaying = /^不再出牌\s*准备攻击$/
const unplayedReminder = page => page.getByRole('dialog', { name: '还有伙伴可以上场', exact: true })
const screen = (page, name) => page.locator('[data-game-screen="' + name + '"]')
async function open(width, height, records = [], keepInvitation = false) {
  const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block', reducedMotion: 'reduce',
    storageState: { cookies: [], origins: [{ origin: url.origin, localStorage: records }] } })
  const page = await context.newPage()
  page.setDefaultTimeout(9000)
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(url.href)
  await page.locator('.camp-page').waitFor()
  if (!keepInvitation && await page.locator('.camp-invitation').isVisible()) await button(page, '先逛逛营地').click()
  return page
}
const stored = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem('bio-heroes-' + k)), key)

async function checkHelp(page, topic, scope = page.locator('.game-topbar')) {
  const trigger = scope.locator('.game-help-trigger')
  if (['play', 'attack'].includes(topic)) {
    assert(await trigger.evaluate(el => el.getBoundingClientRect().top >= 0), 'Help stays in the battle viewport')
  }
  await trigger.click()
  const panel = page.locator('[data-guide="' + topic + '"]')
  await panel.waitFor()
  assert(await panel.evaluate(el => el.contains(document.activeElement) && el.scrollWidth <= el.clientWidth &&
    el.getBoundingClientRect().bottom <= innerHeight && document.getElementById('root').inert))
  if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, '帮助-' + topic + '.png') })
  await panel.locator('summary').first().click()
  assert(await panel.locator('details[open] p').isVisible())
  await panel.locator('.game-help-more').click()
  assert(await panel.locator('summary').count() >= 15)
  if (topic === 'opening' || topic === 'attack') await page.keyboard.press('Escape')
  else await panel.locator('header button').click()
  await panel.waitFor({ state: 'detached' })
  assert(await trigger.evaluate(el => el === document.activeElement && !document.getElementById('root').inert), topic + ' restores focus')
}

async function helpFlow() {
  const page = await open(320, 568, [], true)
  await checkHelp(page, 'title', page.locator('.camp-invitation'))
  await button(page, '先逛逛营地').click()
  await button(page, '怎么玩').click()
  await button(page, '跟蚂蚁练第一课').click()
  await walkFirstBattleGuide(page)
  const board = page.locator('[data-tutorial-board="1"]')
  await board.waitFor()
  const step = await board.getAttribute('data-tutorial-step')
  await checkHelp(page, 'tutorial')
  assert.equal(await board.getAttribute('data-tutorial-step'), step)
  await page.context().close()
  console.log('PASS help at invitation, camp, lesson and return to the same step')
}

async function newPlayer() {
  const page = await open(390, 844, [], true)
  await page.locator('.camp-invitation').waitFor()
  await button(page, '和蚂蚁一起出发').click()
  await walkFirstBattleGuide(page)
  const board = page.locator('[data-tutorial-board="1"]')
  await board.waitFor()
  let inspected = false
  while (await board.count()) {
    const action = board.locator('button[data-lesson-action]').first()
    if (!inspected && await board.getAttribute('data-tutorial-step') === 'play_card_1') {
      await board.locator('[data-hand-card]:has([data-lesson-action]) [data-card-info]').first().click()
      await button(page, '关闭卡牌详情').click()
      assert.equal(await board.getAttribute('data-tutorial-step'), 'play_card_1')
      inspected = true
    }
    const tab = action.locator('.lesson-action-tab')
    await (await tab.count() ? tab : action).click()
    await page.waitForTimeout(80)
  }
  assert(inspected)
  assert.deepEqual((await stored(page, 'campaign')).homeResume, { id: 'stage_1_1', finished: true })
  await page.reload()
  await button(page, '继续探险').click()
  await page.locator('[data-tutorial-board="2"]').waitFor()
  await page.reload()
  await button(page, '继续探险').click()
  assert.deepEqual((await stored(page, 'campaign')).homeResume, { id: 'stage_1_2', finished: false })
  console.log('PASS fresh tutorial, field detail, first clear and interrupted second lesson')
  await page.context().close()
}

async function firstCampaign() {
  const [width, height] = (process.env.QA_SIZE || '360x720').split('x').map(Number)
  const page = await open(width, height, [], true)
  const click = name => button(page, name).click()
  await click('和蚂蚁一起出发')
  await walkFirstBattleGuide(page)
  for (const id of [1, 2, 3]) {
    if (id > 1) {
      await click(/下一关/)
    }
    const board = page.locator('[data-tutorial-board="' + id + '"]')
    await board.waitFor()
    for (let i = 0; i < 32 && await board.count(); i++) {
      const step = await board.getAttribute('data-wait-for')
      if (step === 'end_turn') await board.getByRole('button', { name: /^到下一回合$/ }).waitFor()
      if (step === 'enter_attack') await board.getByRole('button', { name: /准备攻击$/ }).waitFor()
      const action = board.locator('button[data-lesson-action]').last()
      await action.click()
    }
    assert.equal(await board.count(), 0)
  }
  await button(page, /选修/).waitFor()
  assert.deepEqual((await stored(page, 'campaign')).homeResume, { id: 'stage_1_3', finished: true })
  if (process.env.QA_OUT) {
    await page.waitForTimeout(600)
    await page.screenshot({ path: join(process.env.QA_OUT, '基础课完成.png') })
  }
  await click(/去打蛀牙军团/)
  await page.getByRole('dialog', { name: '蛀牙军团' }).waitFor()
  const encounter = page.getByRole('dialog', { name: '蛀牙军团' })
  await checkHelp(page, 'encounter', encounter)
  if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, '首关.png') })
  assert.deepEqual((await stored(page, 'tutorial')).completedLevels, [1, 2, 3])
  assert(!await stored(page, 'tutorial-reward-claimed'))
  const hand = page.locator('[data-hand-card]')
  const unit = hand.filter({ has: page.locator('[data-card-id="ant_soldier"]') })
    .getByRole('button', { name: /^手牌 · .+ · 1$/ }).first()
  async function selectPartner(swap = false) {
    // Reproducible starter deck and opening hand, without editing the player's save.
    await page.evaluate(() => {
      let n = 42
      Math.random = () => (n = n * 16807 % 2147483647) / 2147483647
    })
    await click(/开始战斗/)
    const decks = await stored(page, 'decks')
    if (!decks) {
      const starter = page.locator('[data-help-topic=starter]')
      await starter.waitFor()
      if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, '首战选牌.png') })
      const start = starter.getByRole('button', { name: /用推荐的牌开始/ })
      assert(await start.evaluate(el => el.getBoundingClientRect().bottom <= innerHeight))
      await starter.locator('summary').click()
      assert.match(await starter.locator('details').innerText(), /25 张牌.*5 张.*1 张/)
      await checkHelp(page, 'starter')
      assert(await starter.locator('details[open]').count())
      await click('我想自己选牌')
      await checkHelp(page, 'edit')
      await click(/返回/)
      await start.waitFor()
      assert(!await stored(page, 'decks'))
    } else await checkHelp(page, 'borrow')
    await page.locator('[data-starter-deck="stage_2_1"]').click()
    const saved = await stored(page, 'decks')
    if (decks) assert.deepEqual(saved, decks, 'The borrowed team must not overwrite a saved deck')
    else assert.equal(saved[0].main.filter(id => id === 'ant_soldier').length, 3)
    await click(/跳过对话/)
    const opening = page.locator('.opening-modal')
    await opening.waitFor()
    assert.match(await opening.innerText(), /25 张牌里抽了 5 张.*1 点能量/)
    const affordable = opening.locator('.opening-cards [data-ready]')
    assert(await affordable.count())
    assert(await opening.getByRole('button', { name: /蚂蚁/ }).count())
    await button(page, /跳过对话/).waitFor({ state: 'detached' })
    const rows = await opening.locator('.opening-cards button').evaluateAll(cards =>
      new Set(cards.map(card => card.getBoundingClientRect().y)).size)
    assert.equal(rows, width <= 510 ? 2 : 1)
    assert(await opening.evaluate(el => el.scrollWidth <= el.clientWidth))
    if (process.env.QA_OUT) {
      await page.waitForTimeout(450)
      await page.screenshot({ path: join(process.env.QA_OUT, '开局换牌.png') })
    }
    for (const card of await affordable.all()) await card.click()
    await opening.locator('[data-warning]').waitFor()
    await checkHelp(page, 'opening', opening)
    assert.equal(await opening.locator('[aria-pressed=true]').count(), await affordable.count())
    await affordable.first().click()
    assert.equal(await opening.locator('[data-warning]').count(), 0)
    if (swap) {
      for (const card of (await affordable.all()).slice(1)) await card.click()
      const costly = opening.locator('.opening-cards button:not([data-ready])').first()
      assert.match(await costly.innerText(), /还差 [1-9] 点/)
      await costly.click()
      await click('换 1 张，抽 1 张')
    } else {
      await click(/不换了/)
    }
    assert.equal(await hand.count(), 5)
    await page.locator('[data-opening-help="1"]').waitFor()
    assert.equal(await page.locator('[data-bank-state=empty]').count(), 2)
    assert.equal(await page.locator('[data-resources=player] [data-bank-state] b').innerText(), '0')
    await button(page, /^让对方行动$/).waitFor()
    const firstCard = await hand.first().boundingBox()
    assert(firstCard.y >= 0 && firstCard.y + firstCard.height <= height + 1, 'The opening hand must be in view')
    if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, '第一回合.png') })
    await unit.click()
    await page.locator('[data-resources=player] .energy-preview').waitFor()
    await checkHelp(page, 'play')
    assert.equal(await unit.getAttribute('aria-pressed'), 'true')
    return hand.count()
  }
  const count = await selectPartner()
  const confirm = page.getByRole('dialog', { name: '还没打出这张牌' })
  for (const escape of [true, false]) {
    await click(/^让对方行动$/)
    await confirm.getByRole('button', { name: '先不出这张，让对方行动', exact: true }).waitFor()
    if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, '确认出牌.png') })
    if (escape) await page.keyboard.press('Escape')
    else await click('继续出牌')
    await confirm.waitFor({ state: 'detached' })
    assert.equal(await unit.getAttribute('aria-pressed'), 'true')
    assert.equal(await hand.count(), count)
  }
  await click('空 · 4')
  await page.locator('[data-side=player] > div:nth-child(4) [data-card-id]').first().waitFor()
  // A second Ant in hand can join for free.
  const placed = await page.locator('[data-side=player] [data-card-id="ant_soldier"]').count()
  assert.equal(await hand.count(), count - placed)
  assert.equal(await page.locator('[data-side=enemy] [data-card-id]').count(), 0)
  assert.equal(await confirm.count(), 0)
  await page.locator('.field-actions').getByText(/下回合就能出击/).waitFor()
  await click(/^让对方行动$/)
  const second = page.locator('[data-opening-help="2"]')
  await second.waitFor({ timeout: 16000 })
  assert.equal(await page.locator('[data-resources=player] [data-bank-state=empty] b').innerText(), '0')
  await page.locator('[data-side=enemy] [data-card-id="cavity_scout"]').first().waitFor()
  await button(page, finishPlaying).waitFor()
  const drawn = hand.and(page.locator('[data-opening-draw]'))
  assert.equal(await drawn.count(), 1)
  const drawBox = await drawn.boundingBox()
  assert(drawBox.x >= 0 && drawBox.x + drawBox.width <= width + 1, 'New card visible without horizontal scrolling')
  assert(drawBox.y >= 0 && drawBox.y + drawBox.height <= height + 1, 'New card in view')
  assert.equal(await hand.count(), count - placed + 1)
  assert((await second.innerText()).includes((await drawn.locator('[data-cq=name]').innerText()).trim()))
  assert.match(await second.innerText(), /手牌共 [45] 张，可用能量 2 点/)
  assert.doesNotMatch(await second.innerText(), /蓄能槽/)
  if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, '第二回合.png') })
  assert.match(await second.innerText(), /白细胞/)
  const row = side => page.locator('[data-field-area][data-side="' + side + '"]')
  const withId = id => ({ has: page.locator('[data-card-id="' + id + '"]') })
  const slot = (side, id) => row(side).locator(':scope > div').filter(withId(id)).first()
  const face = part => part.locator('[data-face-action]').first().click()
  await face(hand.filter(withId('white_blood_cell')))
  await click(finishPlaying)
  await confirm.getByRole('button', { name: '先不出这张，准备攻击', exact: true }).waitFor()
  await confirm.getByRole('button', { name: '继续出牌' }).click()
  await confirm.waitFor({ state: 'detached' })
  await face(row('player').locator(':scope > div:not(:has([data-card-id]))'))
  await click(/^准备攻击$/)
  const hint = page.locator('.field-actions [role=status]')
  assert.match(await hint.innerText(), /场上.*出击/)
  assert.equal(await slot('player', 'white_blood_cell').locator('[data-attack-marker]').count(), 0)
  const tapCaptain = () => page.locator('[data-leader-panel]').first().getByText('对方队长', { exact: true }).click()
  const tip = page.locator('[data-play-tip]')
  await tapCaptain()
  assert.match(await tip.innerText(), /先点场上.*出击/)
  await hand.first().click()
  assert.match(await tip.innerText(), /手牌.*出击/)
  await slot('player', 'white_blood_cell').click()
  assert.match(await tip.innerText(), /准备中/)
  if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, '准备中.png') })
  await face(slot('player', 'ant_soldier'))
  await face(slot('enemy', 'cavity_scout'))
  await click(/^A\. /)
  await click(/^继续 ▶/)
  await slot('enemy', 'cavity_scout').waitFor({ state: 'detached' })
  await click(/^让对方行动$/)
  const third = page.locator('[data-opening-help="3"]')
  await third.waitFor({ timeout: 20000 })
  assert.match(await third.innerText(), /蛀牙守卫.*白细胞/)
  const thirdBox = await third.boundingBox()
  assert(thirdBox.y >= 0 && thirdBox.y + thirdBox.height <= height + 1, 'Guard tip visible before entering attack')
  await click(finishPlaying)
  await unplayedReminder(page).getByRole('button', { name: '这回合不出牌，去攻击', exact: true }).click()
  const white = slot('player', 'white_blood_cell')
  await face(white)
  const guard = slot('enemy', 'cavity_guard')
  const preview = page.locator('.attack-forecasts').getByRole('button', { name: /蛀牙守卫/ }).locator('[data-attack-preview]')
  await preview.waitFor()
  assert.match(await hint.innerText(), /先点.*守护/)
  assert.match(await preview.innerText(), /打掉\s*1500\s*自己剩\s*1040\s*可击倒/)
  assert.equal(await page.locator('[data-leader-panel][data-attack-target]').count(), 0)
  await tapCaptain()
  assert.match(await tip.innerText(), /守护/)
  await checkHelp(page, 'attack')
  assert.equal(await white.locator('[data-attack-marker]').innerText(), '已选')
  if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, '守卫预估.png') })
  await face(guard)
  await row('enemy').locator('[data-slot-float]').filter({ hasText: /^-1500$/ }).first().waitFor()
  await white.getByLabel('攻击 3500', { exact: true }).waitFor()
  await white.getByLabel('生命 1040/2000', { exact: true }).waitFor()
  await guard.waitFor({ state: 'detached' })
  if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, '击倒守卫.png') })
  // 敌方空场时，直接点场上的蚂蚁和队长名字。交棒按钮不参与攻击。
  const ant = slot('player', 'ant_soldier')
  assert.match(await hint.innerText(), /先点场上.*出击.*再点.*对方队长/)
  assert.equal(await ant.locator('[data-attack-marker]').innerText(), '出击')
  await face(ant)
  assert.equal(await ant.locator('[data-attack-marker]').innerText(), '已选')
  assert.match(await hint.innerText(), /已选蚂蚁.*对方队长/)
  const captain = page.locator('[data-leader-panel]').first()
  await captain.getByRole('button', { name: '攻击队长' }).waitFor()
  const name = captain.getByText('对方队长', { exact: true })
  const box = await name.boundingBox()
  assert(box.y >= 0 && box.y + box.height <= height, 'Captain must be visible before the tap')
  assert(await name.evaluate(el => {
    const r = el.getBoundingClientRect()
    return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
  }), 'The toolbar must not cover the captain')
  const hp = captain.locator('progress')
  const before = Number(await hp.getAttribute('value'))
  if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, '已选蚂蚁.png') })
  await name.click()
  await captain.locator(`progress[value="${before - 1500}"]`).waitFor()
  await page.locator('.field-toolbar').getByText('第 3 回合').waitFor()
  assert.match(await hint.innerText(), /没有伙伴能出击.*让对方行动/)
  // Revisiting the first battle should allow an intentional pass, including in classic mode.
  await page.reload()
  await click('继续探险')
  await page.getByRole('dialog', { name: '蛀牙军团' }).waitFor()
  const held = await selectPartner(true)
  await click(/^经典$/)
  await click(/^让对方行动$/)
  await confirm.waitFor()
  await confirm.getByRole('button', { name: '先不出这张，让对方行动', exact: true }).click()
  await confirm.waitFor({ state: 'detached' })
  assert.equal(await hand.count(), held)
  assert.equal(await confirm.count(), 0)
  await button(page, /用掉存的能量.*\+1.*仅一次.*2 → 3/).waitFor({ timeout: 16000 })
  await page.context().close()
  console.log('PASS first three lessons, defeat the guard, tap Ant then captain for 1500 damage, deliberately pass in classic')
}

// Use the real campaign entry with a saved deck that deliberately contains no Ant.
async function starterTeams() {
  const collection = Object.fromEntries([...STARTER_COLLECTION, ...STARTER_EVENT_CARDS].map(id => [id, 1]))
  const main = STARTER_COLLECTION.slice(1, 10).flatMap(id => [id, id, id]).slice(0, 25)
  const personal = { name: '我的伙伴', main, sp: [] }
  const drafts = [null, { main: ['bee_worker'], sp: [] }]
  // 0 repeats 2-1 with an old collection that cannot supply the recommended team.
  for (const n of [1, 2, 3, 4, 5, 0]) {
    const id = 'stage_2_' + (n || 1)
    const stageStars = Object.fromEntries(Array.from({ length: Math.max(0, n - 1) }, (_, i) => ['stage_2_' + (i + 1), 3]))
    const page = await open(320, 568, Object.entries({
      tutorial: { completedLevels: [1, 2, 3] },
      campaign: { stageStars, claimedRewards: {}, homeResume: { id, finished: false } },
      economy: { collection: n === 0 ? { bee_worker: 1 } : collection },
      decks: n === 0 ? [] : [personal],
      'deck-drafts': drafts,
    }).map(([key, data]) => ({ name: 'bio-heroes-' + key, value: JSON.stringify(data) })))
    const before = await stored(page, 'economy')
    await button(page, '继续探险').click()
    await button(page, /开始战斗/).click()
    const team = page.locator('[data-starter-deck="' + id + '"]')
    await team.waitFor()
    assert.match(await team.innerText(), /只用这一场/)
    if (n === 2 && process.env.QA_OUT) {
      await page.waitForTimeout(400)
      await page.screenshot({ path: join(process.env.QA_OUT, '推荐队.png') })
    }
    if (n === 1) await page.getByRole('button', { name: /^(⚔️ )?出战$/ }).click()
    else await team.click()
    await button(page, /跳过对话/).click()
    const opening = page.locator('.opening-modal')
    await opening.waitFor()
    const has = async name => (await opening.getByRole('button', { name }).count()) > 0
    assert.equal(await has(/蚂蚁/), n !== 1, 'Personal decks must keep their own cards')
    if (n === 1) assert.doesNotMatch(await opening.locator('.opening-tip').innerText(), /蚂蚁/)
    if (n === 2) {
      assert(await has(/血小板/))
      assert.match(await opening.locator('.opening-tip').innerText(), /先放蚂蚁.*下回合再放血小板/)
      const ant = opening.getByRole('button', { name: /蚂蚁/ }).first()
      await ant.click()
      assert.doesNotMatch(await opening.locator('.opening-tip').innerText(), /先放蚂蚁/)
      await ant.click()
    }
    if (n === 4) assert(await has(/显微镜/))
    await button(page, /不换了/).click()
    await button(page, /^让对方行动$/).waitFor()
    assert.equal(await page.locator('[data-bank-state=empty]').count(), 2)
    assert.deepEqual(await stored(page, 'decks'), n === 0 ? [] : [personal])
    assert.deepEqual(await stored(page, 'deck-drafts'), drafts)
    assert.deepEqual((await stored(page, 'economy')).collection, before.collection)
    await page.context().close()
  }
  console.log('PASS stages 2-1 to 2-5, personal deck, borrowed teams, drafts and legacy collection')
}

async function invitation() {
  const page = await open(390, 844, [], true)
  const cover = page.locator('.camp-invitation')
  await cover.waitFor()
  await page.waitForFunction(() => [...document.querySelectorAll('.invite-art img')].every(img => img.naturalWidth > 0))
  if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, '探险邀请函·手机.png') })
  async function fits() {
    assert(await page.evaluate(() => {
      const doc = document.documentElement
      return doc.scrollHeight <= innerHeight && doc.scrollWidth <= innerWidth &&
        [...document.querySelectorAll('.camp-invitation button, .invite-art img')].every(el => {
          const rect = el.getBoundingClientRect()
          return rect.width > 0 && rect.top >= 0 && rect.bottom <= innerHeight && rect.left >= 0 && rect.right <= innerWidth
        })
    }))
  }
  for (const [width, height] of [[320, 568], [375, 667], [390, 844], [667, 375], [1024, 768]]) {
    await page.setViewportSize({ width, height })
    await fits()
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await button(page, '先逛逛营地').click()
  for (const hub of ['.camp-collection', '.camp-decks', '.camp-battle']) {
    const box = await page.locator(hub).boundingBox()
    assert(box.x >= 0 && box.x + box.width <= 391 && box.y + box.height <= 844)
  }
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, '手机首页.png') })
  assert.equal(await page.evaluate(() => document.activeElement.className), 'camp-primary')
  await page.reload()
  await page.locator('.camp-gear').click()
  await button(page, '游戏介绍').click()
  await cover.waitFor()
  await button(page, '返回营地').click()
  assert(await page.locator('.camp-gear').evaluate(el => el === document.activeElement))
  await page.context().close()
  const profile = [{ name: 'bio-heroes-lang', value: 'en' }, { name: 'bio-heroes-settings', value: '{"appearance":"classic"}' }]
  const english = await open(320, 568, profile, true)
  await button(english, 'Set off with Ant').waitFor()
  await checkHelp(english, 'title', english.locator('.camp-invitation'))
  assert.equal(await english.locator('html').getAttribute('data-ui-theme'), 'classic')
  assert(await english.evaluate(() => document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth))
  await button(english, 'Set off with Ant').click()
  await walkFirstBattleGuide(english)
  await english.locator('[data-ant-hand][role=button]').click()
  await button(english, 'Empty · 5').click()
  assert.equal(await button(english, /^Prepare to attack$/).count(), 0)
  await button(english, /^Next turn$/).click()
  await button(english, /^Prepare to attack$/).waitFor()
  await english.context().close()
  const veteran = await open(390, 844, [{ name: 'bio-heroes-campaign', value: '{"stageStars":{"stage_4_8":1},"claimedRewards":{}}' }], true)
  await button(veteran, '和蚂蚁一起出发').waitFor()
  await button(veteran, '先逛逛营地').click()
  await veteran.reload()
  await button(veteran, '继续探险').waitFor()
  assert.equal(await veteran.locator('.camp-invitation').count(), 0)
  const progress = await stored(veteran, 'campaign')
  await veteran.locator('.camp-gear').click()
  await button(veteran, '游戏介绍').click()
  await button(veteran, '继续探险').click()
  await veteran.getByRole('dialog', { name: '珊瑚礁避风港' }).waitFor()
  assert.deepEqual(await stored(veteran, 'campaign'), progress)
  await veteran.context().close()
  console.log('PASS first-visit invitation, one-screen artwork, skip, menu replay, focus, classic English and returning campaign')
}

async function returningInvitation() {
  const veteran = [
    { name: 'bio-heroes-intro-seen', value: 'true' },
    { name: 'bio-heroes-tutorial', value: '{"completedLevels":[1,2,3,4,5],"graduated":true}' },
    { name: 'bio-heroes-tutorial-reward-claimed', value: 'true' },
    { name: 'bio-heroes-campaign', value: JSON.stringify({ stageStars: { stage_4_8: 2 },
      claimedRewards: { stage_4_8_first: true }, homeResume: { id: 'stage_5_1', finished: false } }) },
    { name: 'bio-heroes-economy', value: JSON.stringify({ saveVersion: 4, coins: 1730, diamonds: 12,
      collection: { ant_soldier: 2 }, isNewPlayer: false }) },
  ]
  const page = await open(390, 844, veteran, true)
  const start = button(page, '和蚂蚁一起出发')
  await start.waitFor()
  await page.reload()
  await start.waitFor()
  const snapshot = () => page.evaluate(keys =>
    Object.fromEntries(keys.filter(key => key !== 'bio-heroes-intro-seen').map(key => [key, localStorage.getItem(key)])), SAVE_KEYS)
  const before = await snapshot()
  await start.click()
  await walkFirstBattleGuide(page)
  const board = page.locator('[data-tutorial-board="1"]')
  await board.waitFor()
  while (await board.count()) {
    const action = board.locator('button[data-lesson-action]').first()
    const tab = action.locator('.lesson-action-tab')
    await (await tab.count() ? tab : action).click()
    await page.waitForTimeout(80)
  }
  await button(page, /下一关/).waitFor()
  await page.reload()
  await button(page, '继续探险').waitFor()
  assert.deepEqual(await snapshot(), before, 'Replay preserves the bookmark, graduation reward and player inventory')
  await button(page, '继续探险').click()
  await page.getByRole('dialog', { name: '珊瑚礁避风港' }).waitFor()
  await page.context().close()

  const skipped = veteran.map(record => record.name === 'bio-heroes-intro-seen' ? { ...record, value: 'skipped' } : record)
  const legacy = await open(1024, 768, skipped, true)
  await legacy.goto(new URL('?home=legacy', url).href)
  await button(legacy, /开始教学/).click()
  await legacy.locator('[data-tutorial-step="meet_captains"]').waitFor()
  await legacy.reload()
  await button(legacy, /闯关战役/).click()
  await screen(legacy, 'campaign').waitFor()
  await legacy.goto(url.href)
  await button(legacy, '继续探险').waitFor()
  assert.equal(await legacy.locator('.camp-invitation').count(), 0)
  await legacy.context().close()
  console.log('PASS graduated and previously skipped players see lesson one once, keeping their campaign and wallet')
}

async function collectionAndDecks() {
  const page = await open(1024, 768)
  const scene = await page.locator('.camp-scene').boundingBox()
  assert((await page.locator('.camp-collection').boundingBox()).x > scene.x + scene.width)
  if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, '横屏首页.png') })
  await page.locator('.camp-collection').click()
  await screen(page, 'collection').locator('[data-card-id]').first().waitFor()
  await checkHelp(page, 'collection')
  await button(page, /返回/).click()
  await page.locator('.camp-decks').click()
  await checkHelp(page, 'manage')
  await button(page, /新建/).click()
  await screen(page, 'deckBuilder').locator('[data-card-id]').first().waitFor()
  await page.reload()
  await button(page, /每日挑战/).click()
  await screen(page, 'daily').waitFor()
  await checkHelp(page, 'daily')
  await page.reload()
  await button(page, /抽卡/).click()
  await checkHelp(page, 'gacha')
  const index = ALL_DEX_CARDS.filter(c => c.type !== 'sp' && c.rarity === 'R')
  const id = 'norovirus_storm'
  await button(page, /单抽/).evaluate(async (btn, roll) => {
    const random = Math.random
    const rolls = [.95, roll]
    Math.random = () => rolls.shift() ?? random()
    try {
      btn.click()
      // 抽卡在跨标签页的写锁内执行，需等模拟抽取结束后再恢复随机数。
      await navigator.locks?.request('bio-heroes-economy', () => {})
    } finally { Math.random = random }
  }, (index.findIndex(c => c.id === id) + .5) / index.length)
  const reveal = page.locator('[data-showcase-card="' + id + '"]')
  await reveal.waitFor()
  await reveal.locator('button').last().click()
  await button(page, /返回/).click()
  await page.locator('.camp-cards button').first().click()
  const detail = page.getByRole('dialog')
  await detail.waitFor()
  assert.match(await detail.innerText(), /诺如/)
  assert.equal((await stored(page, 'economy')).recentCardIds[0], id)
  await page.keyboard.press('Escape')
  await button(page, /返回/).click()
  await page.locator('.camp-battle').click()
  await button(page, /和电脑玩/).click()
  await button(page, /一键组卡/).click()
  await screen(page, 'battle').waitFor()
  await button(page, /不换了/).click()
  await button(page, /^让对方行动$/).waitFor()
  console.log('PASS tablet layout, collection, editor, daily, actual draw, recent card and solo battle')
  await page.context().close()
}

async function recommendedDecks() {
  for (const [width, height, appearance] of [[320, 568, 'watercolor'], [390, 844, 'classic']]) {
    const page = await open(width, height, [{ name: 'bio-heroes-settings', value: JSON.stringify({ appearance }) }])
    const click = name => button(page, name).click()
    await page.locator('.camp-decks').click()
    await click(/新建/)
    const editor = page.locator('.deck-editor')
    await editor.waitFor()
    const options = editor.locator('[data-recommend]')
    assert.equal(await options.count(), 2, 'New deck offers both recommendations before the filters')
    assert.match(await editor.innerText(), /不知道怎么选牌？\s*直接点「推荐一」/)
    assert(await options.evaluateAll(buttons => buttons.every(el => {
      const box = el.getBoundingClientRect()
      return box.top >= 0 && box.bottom <= innerHeight && box.height >= 56 && parseFloat(getComputedStyle(el).fontSize) >= 16
    })))
    if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, '选牌-' + appearance + '.png') })
    const suggested = options.first()
    const initialY = (await suggested.boundingBox()).y
    await suggested.click()
    assert.equal(await suggested.getAttribute('aria-pressed'), 'true')
    await editor.getByRole('status').filter({ hasText: /已选好 25 张/ }).waitFor()
    assert(Math.abs((await suggested.boundingBox()).y - initialY) < 2, 'Another tap in the same place must not change teams')
    const save = button(page, /保存这套牌/)
    assert(await save.evaluate(el => el.getBoundingClientRect().bottom <= innerHeight))
    assert(!await stored(page, 'decks'))
    assert((await stored(page, 'deck-drafts'))[0].main.includes('ant_soldier'))
    await options.last().click()
    assert.equal(await options.last().getAttribute('aria-pressed'), 'true')
    await save.click()
    await page.getByText(/已保存「卡组 1」/).waitFor()
    const saved = await stored(page, 'decks')
    assert(saved[0].main.includes('skin_barrier') && saved[0].main.length === 25)
    assert.equal(await screen(page, 'battle').count(), 0, 'Saving at camp must stay at camp')
    await click(/编辑/)
    page.once('dialog', dialog => dialog.dismiss())
    await suggested.click()
    assert.deepEqual(await stored(page, 'decks'), saved)
    assert(!(await stored(page, 'deck-drafts'))?.[0])
    await page.context().close()
  }
  // In a battle, choosing a team is a preview until the player confirms.
  const page = await open(320, 568)
  await page.locator('.camp-battle').click()
  await button(page, /和电脑玩/).click()
  const quick = button(page, /一键组卡/)
  assert.match(await quick.innerText(), /用推荐的牌开始/)
  await button(page, /新建/).click()
  await button(page, /推荐一/).click()
  await button(page, /保存并出战/).click()
  await page.locator('.opening-modal').waitFor()
  assert((await stored(page, 'decks'))[0].main.includes('ant_soldier'))
  assert(!(await stored(page, 'deck-drafts'))?.[0])
  await page.context().close()

  const daily = await open(320, 568)
  await daily.locator('.camp-daily').click()
  await button(daily, /开始挑战/).click()
  await button(daily, /用推荐的牌开始/).click()
  await button(daily, /接受挑战/).click()
  await button(daily, /开始战斗/).click()
  await daily.locator('.opening-modal').waitFor()
  await daily.context().close()
  console.log('PASS recommended decks, confirmation, camp save, battle start and daily shortcut')
}

async function resumeAfterDaily() {
  const today = localDateStr(new Date())
  const daily = computeStreakUpdate({}, today).next
  daily.history = [{ date: today, streak: daily.currentStreak }]
  const page = await open(320, 568, [
    { name: 'bio-heroes-daily', value: JSON.stringify(daily) },
    { name: 'bio-heroes-tutorial', value: JSON.stringify({ completedLevels: [1, 2, 3] }) },
    { name: 'bio-heroes-campaign', value: JSON.stringify({ stageStars: {}, claimedRewards: {},
      homeResume: { id: 'stage_1_3', finished: true } }) },
  ])
  await page.reload()
  const scene = page.locator('.camp-scene')
  assert.match(await scene.innerText(), /蛀牙军团[\s\S]*前三课已完成/)
  await page.locator('.camp-daily').click()
  const goBack = button(page, '回营地继续玩')
  await goBack.waitFor()
  assert.match(await screen(page, 'daily').innerText(), /今天\s*已完成/)
  assert.equal(await button(page, /开始挑战/).count(), 0)
  await goBack.scrollIntoViewIfNeeded()
  if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, '每日挑战已完成.png') })
  await goBack.click()
  assert.deepEqual(await stored(page, 'daily'), daily)
  await button(page, '继续探险').click()
  await page.getByRole('dialog', { name: '蛀牙军团' }).waitFor()
  await page.context().close()
  console.log('PASS return after three lessons and after daily completion, keep rewards and resume 2-1')
}

async function manualDeck() {
  const page = await open(320, 568, Object.entries({
    tutorial: { completedLevels: [1, 2, 3] },
    campaign: { stageStars: {}, claimedRewards: {}, homeResume: { id: 'stage_2_1', finished: false } },
    economy: { collection: Object.fromEntries([...STARTER_COLLECTION, ...STARTER_EVENT_CARDS].map(id => [id, 1])) },
  }).map(([key, value]) => ({ name: 'bio-heroes-' + key, value: JSON.stringify(value) })))
  const other = await page.context().newPage()
  other.setDefaultTimeout(9000)
  await other.goto(url.href)
  for (const tab of [page, other]) {
    await button(tab, '继续探险').click()
    await button(tab, /开始战斗/).click()
    await button(tab, '用推荐的牌开始').waitFor()
  }
  await button(page, '我想自己选牌').click()
  await button(page, /加入卡组：蜜蜂/).click()
  const draft = (await stored(page, 'deck-drafts'))[0]
  assert.deepEqual(draft.main, ['bee_worker'])
  page.once('dialog', dialog => dialog.dismiss())
  await button(page, /推荐二/).click()
  assert.deepEqual((await stored(page, 'deck-drafts'))[0], draft)
  await button(page, '用已有卡补齐主卡组').click()
  await button(page, /保存$/).click()
  await page.getByText(/已保存「卡组 1」/).waitFor()
  const decks = await stored(page, 'decks')
  assert.equal(decks[0].main.length, 25)
  assert.equal(decks[0].main[0], 'bee_worker')
  assert(!(await stored(page, 'deck-drafts'))?.[0])
  const [prompt] = await Promise.all([
    other.waitForEvent('dialog').then(async dialog => {
      await dialog.dismiss()
      return dialog.message()
    }),
    button(other, '用推荐的牌开始').click(),
  ])
  assert.match(prompt, /另一页/)
  await button(other, /^(⚔️ )?出战$/).waitFor()
  assert.deepEqual(await stored(other, 'decks'), decks, 'Starting from an older page must not replace the manual deck')
  await button(page, /^(⚔️ )?出战$/).click()
  await button(page, /跳过对话/).click()
  await page.locator('.opening-modal').waitFor()
  await page.context().close()
  console.log('PASS manual deck, fill and save, preserve another tab’s changes, enter battle')
}

async function openFirstStage() {
  const [width, height] = (process.env.QA_SIZE || '390x844').split('x').map(Number)
  const page = await open(width, height, Object.entries({
    tutorial: { completedLevels: [1, 2, 3] },
    campaign: { stageStars: {}, claimedRewards: {}, homeResume: { id: 'stage_2_1', finished: false } },
    economy: { collection: Object.fromEntries([...STARTER_COLLECTION, ...STARTER_EVENT_CARDS].map(id => [id, 1])) },
  }).map(([key, value]) => ({ name: 'bio-heroes-' + key, value: JSON.stringify(value) })))
  const click = name => button(page, name).click()
  await click('继续探险')
  await click(/开始战斗/)
  await page.locator('[data-starter-deck="stage_2_1"]').click()
  await click(/跳过对话/)
  await click(/不换了/)
  return page
}

// Follow both choices on turn two, with a ready Ant and a playable White Blood Cell.
async function playBeforeAttack() {
  for (const goBack of [true, false]) {
    const page = await openFirstStage()
    const click = name => button(page, name).click()
    const hand = page.locator('[data-hand-card]')
    const field = page.locator('[data-field-area][data-side=player]')
    const action = page.locator('.field-actions button')
    const energy = page.locator('[data-resources=player] .turn-energy b')
    const spaces = field.locator('[data-placement-ready=true]')
    const pick = id => hand.filter({ has: page.locator('[data-card-id="' + id + '"]') }).locator('[data-face-action]').first()
    await pick('ant_soldier').click()
    await click('空 · 4')
    await field.locator('[data-card-id=ant_soldier]').first().waitFor()
    await click(/^让对方行动$/)
    await page.locator('[data-opening-help="2"]').waitFor({ timeout: 16000 })
    const count = await hand.count()
    const playThenAttack = page.locator('.field-actions').getByRole('button', { name: finishPlaying })
    assert(await playThenAttack.evaluate(el => el.hasAttribute('data-optional') && el.getBoundingClientRect().bottom <= innerHeight + 1))
    assert.equal(await spaces.count(), 0)
    await playThenAttack.click()
    const reminder = unplayedReminder(page)
    await reminder.waitFor()
    assert.equal(await page.locator('[data-hand-area]').getAttribute('data-battle-phase'), 'main')
    assert.equal(await energy.innerText(), '2')
    assert.equal(await hand.count(), count)
    if (goBack) {
      if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, '还有伙伴可以上场.png') })
      await reminder.getByRole('button', { name: '回去选牌' }).click()
      await reminder.waitFor({ state: 'detached' })
      const white = pick('white_blood_cell')
      await white.click()
      assert.equal(await energy.innerText(), '2')
      assert.equal(await field.locator('[data-card-id=white_blood_cell]').count(), 0)
      assert.equal(await spaces.count(), await field.getByRole('button', { name: /^空 · / }).count())
      assert(await spaces.count() > 0)
      assert.equal(await spaces.locator('[data-card-id]').count(), 0)
      if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, '白细胞等待上场.png') })
      await playThenAttack.click()
      const selected = page.getByRole('dialog', { name: '还没打出这张牌' })
      await selected.getByRole('button', { name: '继续出牌' }).click()
      await selected.waitFor({ state: 'detached' })
      assert.equal(await white.getAttribute('aria-pressed'), 'true')
      await spaces.first().locator('[data-face-action]').click()
      await field.locator('[data-card-id=white_blood_cell]').waitFor()
      assert.equal(await spaces.count(), 0)
      assert.equal(await energy.innerText(), '0')
      assert.equal(await hand.count(), count - 1)
      assert.equal(await action.getAttribute('data-optional'), null)
      await click(/^准备攻击$/)
    } else {
      await reminder.getByRole('button', { name: '这回合不出牌，去攻击', exact: true }).click()
      assert.equal(await energy.innerText(), '2')
      assert.equal(await hand.count(), count)
      assert.equal(await field.locator('[data-card-id=white_blood_cell]').count(), 0)
    }
    await page.locator('[data-hand-area][data-battle-phase=battle]').waitFor()
    await field.locator('[data-attack-marker]').first().waitFor()
    assert.equal(await reminder.count(), 0)
    assert.equal(await page.locator('.field-toolbar strong').innerText(), '第 2 回合')
    await page.context().close()
  }
  console.log('PASS 2-1 play reminder, return to hand, select, place, attack or intentionally skip')
}

// Exercise the real 2-1 energy meter and release control, without editing battle state.
async function bankBurst() {
  const page = await openFirstStage()
  const click = name => button(page, name).click()
  const meter = page.locator('[data-resources=player]')
  const energy = meter.locator('.turn-energy b')
  const bank = meter.locator('[data-bank-state] b')
  assert.equal(await bank.innerText(), '0')
  for (const [turn, saved] of [[2, 1], [3, 3], [4, 6], [5, 10]]) {
    await click(/^让对方行动$/)
    if (turn === 2) {
      await unplayedReminder(page).getByRole('button', { name: '这回合不出牌，让对方行动', exact: true }).click()
    }
    await meter.getByRole('button', { name: new RegExp('用掉存的能量.*仅一次.*' + turn + ' → ' + (turn + saved)) })
      .waitFor({ timeout: 30000 })
    assert.equal(await bank.innerText(), String(saved))
    assert.equal(await energy.innerText(), String(turn))
    assert(await meter.evaluate(el => el.scrollWidth <= el.clientWidth))
  }
  if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, '蓄能10.png') })
  await click(/用掉存的能量/)
  await meter.locator('[data-bank-state=broken]').waitFor()
  assert.equal(await energy.innerText(), '15')
  assert.equal(await meter.locator('.turn-energy .bank-gain').innerText(), '+10')
  assert.equal(await meter.getByRole('button').count(), 0)
  if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, '释放15.png') })
  await meter.locator('.bank-gain').waitFor({ state: 'detached' })
  assert.equal(await energy.innerText(), '15')
  await page.context().close()
  console.log('PASS 2-1 bank 0 → 1 → 3 → 6 → 10, one release from 5 to 15')
}

async function starsAndBank() {
  const collection = Object.fromEntries([...STARTER_COLLECTION, ...STARTER_EVENT_CARDS, 'sp_world_tree'].map(id => [id, 1]))
  const team = { name: '世界树队', main: starterDeck('free', collection).main, sp: ['sp_world_tree'] }
  const stageStars = { stage_2_1: 3, stage_2_2: 2, stage_2_3: 1 }
  for (const appearance of ['watercolor', 'classic']) {
    const page = await open(390, 844, Object.entries({
      settings: { appearance }, tutorial: { completedLevels: [1, 2, 3] },
      campaign: { _idMigrationVersion: 2, stageStars, claimedRewards: {} },
      economy: { collection }, decks: [team],
    }).map(([key, value]) => ({ name: 'bio-heroes-' + key, value: JSON.stringify(value) })))
    const click = name => button(page, name).click()
    const stage = n => page.locator('[data-stage-id="stage_2_' + n + '"]')
    const shot = async name => {
      if (process.env.QA_OUT) await page.screenshot({ path: join(process.env.QA_OUT, appearance + '-' + name + '.png') })
    }
    await click('选择关卡')
    await page.locator('[data-chapter-id="ch2"]').click()
    await stage(4).waitFor()
    await page.waitForTimeout(500)
    await shot('stars')
    const checkStars = async (part, score) => {
      const stars = part.locator('[data-stage-stars]')
      assert.equal(await stars.count(), 1)
      assert.equal(await stars.getAttribute('data-stage-stars'), String(score))
      assert.deepEqual(await stars.locator('path').evaluateAll(paths => paths.map(path => getComputedStyle(path).fill)),
        [1, 2, 3].map(i => i <= score ? 'rgb(255, 199, 51)' : 'none'))
    }
    for (let n = 1; n <= 4; n++) await checkStars(stage(n), 4 - n)
    assert.equal(await stage(5).locator('[data-stage-stars]').count(), 0)
    await stage(3).click()
    const sheet = page.getByRole('dialog', { name: '流感风暴' })
    await sheet.waitFor()
    await checkStars(sheet, 1)
    await click(/开始战斗/)
    if (appearance === 'watercolor') await page.locator('[data-starter-deck="stage_2_3"]').click()
    else await click(/^(⚔️ )?出战$/)
    await click(/跳过对话/)
    await click(/不换了/)
    const opening = page.locator('[data-bank-help="1"]')
    const rule = appearance === 'watercolor' ? /这局只能取一次/ : /世界树上场/
    assert.match(await opening.innerText(), rule)
    await click(/^让对方行动$/)
    const advice = page.locator('[data-bank-help="2"]')
    await advice.waitFor({ timeout: 16000 })
    await shot('bank')
    const text = await advice.innerText()
    assert.match(text, /存了 1 点/)
    assert.match(text, rule)
    assert.match(text, /多攒点再用/)
    const release = button(page, /用掉存的能量/)
    assert.match(await release.getAttribute('title'), rule)
    assert.match(await release.innerText(), appearance === 'watercolor' ? /仅一次.*2 → 3/ : /能量 2 → 3/)
    await release.click()
    await page.getByText('已用完', { exact: true }).first().waitFor()
    assert.equal(await page.locator('[data-bank-help]').count(), 0)
    const saved = (await stored(page, 'campaign')).stageStars
    for (const id of Object.keys(stageStars)) assert.equal(saved[id], stageStars[id])
    await page.context().close()
  }
  console.log('PASS 0–3 stars, locked stage, best score and one-use bank with and without World Tree')
}

// Full deck, another slot with a draft, and a ten-pull in the same phone viewport.
async function drawToDeck() {
  const collection = Object.fromEntries([...STARTER_COLLECTION, ...STARTER_EVENT_CARDS].map(id => [id, 1]))
  const team = { name: '我的伙伴', main: starterDeck('free', collection).main, sp: [], savedAt: 10 }
  const drafts = [{ main: ['bee_worker'], sp: [] }]
  const page = await open(390, 844, Object.entries({
    economy: { collection, coins: 3975 }, decks: [null, team], 'deck-drafts': drafts,
  }).map(([key, data]) => ({ name: 'bio-heroes-' + key, value: JSON.stringify(data) })))
  await page.locator('.camp-draw').click()
  await button(page, /十连抽/).evaluate(async btn => {
    const random = Math.random
    let i = 0
    Math.random = () => i++ % 2 === 0 ? .95 : (i * .082) % 1
    try {
      btn.click()
      await navigator.locks?.request('bio-heroes-economy', () => {})
    } finally { Math.random = random }
  })
  const quiz = button(page, /^A\./)
  const skip = button(page, /跳过全部/)
  await quiz.or(skip).first().waitFor({ timeout: 20000 })
  if (await quiz.isVisible()) {
    await quiz.click()
    await button(page, /继续抽卡/).click()
  }
  await skip.click()
  const summary = page.locator('.draw-summary')
  const reward = page.locator('.reward-panel button').last()
  for (let i = 0; i < 10 && !await summary.isVisible(); i++) {
    await summary.or(reward).first().waitFor()
    if (await reward.isVisible()) await reward.click()
  }
  await summary.waitFor()
  const draw = summary.locator('[data-pull-result]')
  const edit = summary.locator('.draw-action')
  assert.equal(await draw.count(), 10)
  for (const item of [draw.first(), draw.last(), edit]) {
    const box = await item.boundingBox()
    assert(box.y >= 0 && box.y + box.height <= 844, 'Draw results and editor link visible together')
  }
  const wallet = await stored(page, 'economy')
  await edit.click()
  const editor = page.locator('.deck-editor')
  assert.equal(await editor.locator('h2').innerText(), team.name)
  assert.equal(await page.evaluate(() => scrollY), 0)
  const pick = editor.locator('.draw-strip [data-choice]:enabled').first()
  const id = await pick.getAttribute('data-choice')
  assert(!team.main.includes(id))
  await pick.click()
  const dialog = page.locator('.draw-replace')
  await dialog.locator('.draw-cancel').click()
  assert.deepEqual(await stored(page, 'deck-drafts'), drafts)
  await pick.click()
  await dialog.locator('[data-choice]').first().click()
  assert.deepEqual((await stored(page, 'decks'))[1], team)
  assert((await stored(page, 'deck-drafts'))[1].main.includes(id))
  await button(page, /保存/).click()
  await page.locator('.draw-notice').waitFor()
  const saved = (await stored(page, 'decks'))[1]
  assert(saved.main.includes(id) && saved.main.length === 25)
  assert.deepEqual((await stored(page, 'deck-drafts'))[0], drafts[0])
  await button(page, /返回抽卡结果/).click()
  await summary.waitFor()
  assert.equal(await draw.count(), 10)
  assert.deepEqual(await stored(page, 'economy'), wallet)
  await page.context().close()
  console.log('PASS ten-pull, direct editor, cancel, swap, save and return to the same results')
}

async function deckRarityTabs() {
  const collection = { bee_worker: 1, sp_trex: 1 }
  const page = await open(390, 844, [{ name: 'bio-heroes-economy', value: JSON.stringify({ collection }) }])
  await page.locator('.camp-decks').click()
  await button(page, /新建/).click()
  const rank = page.locator('select:has(option[value="SSR"])')
  await rank.selectOption({ label: '普通' })
  await button(page, /^觉醒卡\(/).click()
  await button(page, /加入卡组：霸王龙/).click()
  assert.equal(await rank.count(), 0)
  await button(page, /^主卡\(/).click()
  assert.equal(await rank.inputValue(), 'R')
  await button(page, /加入卡组：蜜蜂/).click()
  await page.context().close()
  console.log('PASS main-deck rarity filter, awakening tab and returning to the previous filter')
}

async function returningPlayer() {
  const player = new Map(archiveProfile.map(item => [item.name, item.value]))
  player.set('bio-heroes-intro-seen', 'skipped')
  // Prior to the campaign ID migration the second boss was stored as 2-4.
  player.set('bio-heroes-campaign', JSON.stringify({ stageStars: { '2-4': 1 }, claimedRewards: { '2-4_first': true } }))
  const page = await open(390, 844, [...player].map(([name, value]) => ({ name, value })))
  const wallet = await stored(page, 'economy')
  if (player.has('bio-heroes-economy')) assert.deepEqual(wallet, JSON.parse(player.get('bio-heroes-economy')))
  await button(page, '继续探险').click()
  await page.getByRole('dialog', { name: '电鳗风暴' }).waitFor()
  await button(page, /开始战斗/).click()
  await button(page, /一键组卡/).click()
  await screen(page, 'battle').waitFor()
  await page.reload()
  await button(page, '继续探险').click()
  await page.getByRole('dialog', { name: '电鳗风暴' }).waitFor()
  const campaign = await stored(page, 'campaign')
  assert.equal(campaign.stageStars.stage_2_8, 1)
  assert.equal(campaign.claimedRewards.stage_2_8_first, true)
  assert.deepEqual(campaign.homeResume, { id: 'stage_3_1', finished: false })
  await page.reload()
  await page.locator('.camp-gear').click()
  await button(page, '经典').click()
  assert.equal(await page.locator('html').getAttribute('data-ui-theme'), 'classic')
  await button(page, '切换到旧版首页').click()
  await page.locator('.home-menu').waitFor()
  await page.reload()
  await page.locator('.home-menu').waitFor()
  await button(page, /更多/).click()
  await button(page, '切换到探险营地').click()
  await page.locator('.camp-scene').getByText('电鳗风暴').waitFor()
  await page.goto(new URL('?home=legacy', url).href)
  await page.locator('.home-menu').waitFor()
  await page.goto(url.href)
  await page.locator('.camp-page').waitFor()
  if (baseline) {
    const oldSite = async route => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname)
      await route.fulfill({ path: join(baseline, path === '/' ? 'index.html' : path) })
    }
    const pattern = url.origin + '/**'
    const snapshot = () => page.evaluate(keys => keys.map(key => localStorage.getItem(key)), SAVE_KEYS)
    const before = await snapshot()
    await page.route(pattern, oldSite)
    // Both pre-camp archives and newer builds support this entry point.
    await page.goto(new URL('?home=legacy', url).href)
    await page.locator('.home-menu').waitFor()
    await button(page, /闯关战役/).click()
    await screen(page, 'campaign').waitFor()
    assert.deepEqual(await stored(page, 'campaign'), campaign)
    assert.deepEqual(await stored(page, 'economy'), wallet)
    assert.deepEqual(await snapshot(), before, 'Archived build can read all current save keys')
    await page.unroute(pattern, oldSite)
    await page.goto(url.href)
    await page.locator('.camp-page').waitFor()
    await button(page, '继续探险').click()
    await page.getByRole('dialog', { name: '电鳗风暴' }).waitFor()
  }
  console.log('PASS historical save, chapter migration, campaign start, reload, classic layout and rollback' + (baseline ? ' using archived site' : ' switches'))
  await page.context().close()
}

async function familyBattle() {
  const host = await open(1024, 768)
  const guest = await open(390, 844)
  for (const page of [host, guest]) {
    await page.locator('.camp-battle').click()
    await button(page, /和家人玩/).click()
    await screen(page, 'pvp').waitFor()
    await checkHelp(page, 'pvp')
  }
  if (process.env.QA_REPORT) {
    await button(guest, '反馈问题').click()
    assert.match(await guest.locator('.feedback-info').innerText(), /联机大厅/)
    await button(guest, '关闭反馈').click()
  }
  await button(host, /创建房间/).click()
  const code = host.locator('.text-5xl').filter({ hasText: /[A-Z0-9]{4}/ })
  await code.waitFor()
  const codeBeforeStart = (await code.textContent()).trim()
  await guest.getByPlaceholder('房间码').fill(codeBeforeStart)
  await button(guest, '加入').click()
  for (const page of [host, guest]) await button(page, /队$/).click()
  await button(host, /开始对战/).click()
  for (const page of [host, guest]) await button(page, /不换了/).click()
  if (process.env.QA_REPORT) {
    await guest.locator('summary[aria-label="战斗菜单"]').click()
    await button(guest, '反馈问题').click()
    const form = guest.locator('.feedback-dialog')
    assert.match(await form.innerText(), /联机对局还在继续/)
    assert(!(await form.innerText()).includes(codeBeforeStart))
  }
  await button(host, /^结束出牌$/).click()
  await button(host, /^让对方行动$/).click()
  if (process.env.QA_REPORT) await button(guest, '关闭反馈').click()
  await button(guest, /^结束出牌$/).waitFor()
  console.log('PASS two independent family players joined a real room and exchanged turns')
  await Promise.all([host.context().close(), guest.context().close()])
}

try {
  for (const run of [invitation, helpFlow, returningInvitation, newPlayer, firstCampaign, starterTeams, recommendedDecks, manualDeck, resumeAfterDaily, playBeforeAttack, bankBurst, starsAndBank, collectionAndDecks, drawToDeck, deckRarityTabs, returningPlayer, familyBattle]) {
    if (!process.env.QA_CASE || run.name === process.env.QA_CASE) await run()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
