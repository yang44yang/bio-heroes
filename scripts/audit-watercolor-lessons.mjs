// Walk each lesson by clicking only the actions visibly marked on the board.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { TUTORIAL_LEVELS } from '../src/data/tutorialData.js'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const url = process.argv[2] || new URL('../outputs/ui-review/生物英雄传·全游戏试玩.html', import.meta.url).href
const [width, height] = (process.env.QA_SIZE || '390x844').split('x').map(Number)
const output = process.env.QA_OUT
if (output) await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL })
try {
  const page = await browser.newPage({ hasTouch: true, viewport: { width, height }, reducedMotion: process.env.QA_MOTION || 'reduce' })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(5000)
  const button = name => page.getByRole('button', { name })
  const board = page.locator('[data-tutorial-board]')
  const guided = board.locator('button[data-lesson-action]')
  // A label-only click misses an invisible details hitbox over the picture.
  async function tapPicture(action, inspectFirst) {
    const slot = action.locator('..')
    const picture = slot.locator('[data-cq=icon]')
    await picture.scrollIntoViewIfNeeded()
    const { x, y, width, height } = await picture.boundingBox()
    const cx = x + width / 2, cy = y + height / 2
    const info = slot.locator('[data-card-info]')
    const box = await info.boundingBox()
    assert(box.width <= 24 && box.height <= 24 && box.x > cx, 'Only the visible icon opens details on tap')
    if (inspectFirst) {
      const before = await board.locator('[data-attacker]').count()
      const session = await page.context().newCDPSession(page)
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy }] })
      await page.getByRole('dialog').waitFor()
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await session.detach()
      assert.match(await page.getByRole('dialog').innerText(), /普通.*稀有.*人体系.*病原系.*技能/)
      await button('关闭卡牌详情').click()
      assert.equal(await board.locator('[data-attacker]').count(), before, 'Long press kept target selection')
      await info.press('Enter')
      await button('关闭卡牌详情').click()
      assert.equal(await board.locator('[data-attacker]').count(), before)
    }
    const rect = await picture.boundingBox()
    await page.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2)
    assert.equal(await page.getByRole('dialog').count(), 0, 'Touching the picture must not open details')
  }
  await page.goto(url)
  await button('和蚂蚁一起出发').click()
  for (const level of TUTORIAL_LEVELS) {
    if (level.id > 3) await button('开始！').click()
    await board.waitFor()
    const seen = new Set()
    for (let n = 0; n < 60 && await board.count(); n++) {
      const step = await board.getAttribute('data-tutorial-step')
      const wait = await board.getAttribute('data-wait-for')
      seen.add(step)
      assert.equal(await board.getAttribute('data-tutorial-board'), String(level.id))
      assert(await guided.count(), 'No guided action: ' + step)
      assert.equal(await board.locator('[data-lesson-action]:disabled, [data-lesson-action][data-card-info]').count(), 0)

      assert(await board.locator('.lesson-spotlight mask rect[fill=black]').count() > 1)
      const slots = board.locator('[data-slot]')
      const widths = await slots.evaluateAll(items => items.map(item => item.getBoundingClientRect().width))
      assert.equal(widths.length, 12)
      assert(Math.max(...widths) - Math.min(...widths) < 1, 'Equal slots before and after placing')
      assert.equal(await slots.locator('.lesson-position').count(), 0)
      const selected = await board.locator('[data-attacker=true]').count() > 0
      if (level.id <= 3) assert.equal(await board.locator('[data-bank-state]').count(), 0)
      if (step === 'your_attack' && selected) {
        const dummy = board.locator('[data-ant-spot="target"]')
        await dummy.locator('img').first().waitFor()
        assert.match(await dummy.innerText(), /训练假人[\s\S]*300[\s\S]*1000/)
        const frame = await dummy.evaluate(el => {
          const after = getComputedStyle(el, '::after')
          return [after.backgroundColor, after.borderTopWidth, getComputedStyle(el, '::before').content]
        })
        assert.deepEqual(frame, ['rgba(0, 0, 0, 0)', '2px', '"▼"'], 'The gold outline must not hide the dummy')
      }
      if (step === 'ant_ready') assert.match(await board.locator('#lesson-instruction').innerText(), /1 变成 2/)
      if (step === 'rest_after_dummy') {
        assert.match(await board.locator('#lesson-instruction').innerText(), /还手.*1000 − 300 = 700.*每位伙伴每回合/)
      }
      if (step === 'attack_enemies' && selected && process.env.QA_EXPENSIVE) {
        assert.match(await board.locator('#lesson-instruction').innerText(), /人体系.*病原系.*20%/)
      }
      if (step === 'victory_2' && process.env.QA_EXPENSIVE) {
        assert.match(await board.locator('#lesson-instruction').innerText(), /吞噬攻击.*3000 \+ 500 = 3500/)
        assert.match(await board.locator('[data-side=player] [data-card-id=white_blood_cell]').innerText(), /3500/)
      }
      if (wait === 'acknowledge' || wait === 'enter_attack' || wait === 'end_turn') {
        const optional = step === 'enemy_turn_2' ? await board.locator('[data-hand-card]').count() : 0
        assert.equal(await guided.count(), 1 + optional)
        assert.equal(await board.locator('.lesson-coach [data-lesson-action]').count(), 1)
      }
      if (wait === 'enter_attack' || wait === 'end_turn') {
        const finish = ['end_turn_3b_enter', 'end_and_attack_enter'].includes(step)
        const label = wait === 'end_turn' ? '到下一回合' : finish ? '结束出牌' : '准备攻击'
        const phase = board.locator('.lesson-coach [data-lesson-action]')
        const more = step === 'enemy_turn_2' && await board.locator('[data-hand-card]').count() > 0
        assert.equal(await phase.innerText(), more ? '不再出牌\n准备攻击' : label, step)
        assert.equal(await phase.evaluate(el => el.hasAttribute('data-optional')), more, step)
        const hint = await board.locator('#lesson-instruction').innerText()
        if (step !== 'rest_after_dummy') assert(hint.includes(label), step + ' should name its action')
        if (step === 'enemy_turn_2' && await board.locator('.turn-energy b').innerText() === '3') {
          assert.match(hint, /先点手牌.*准备攻击.*不能再出牌/)
          assert.equal(await phase.evaluate(el => getComputedStyle(el).animationName), 'none')
          await button('经典').click()
          const classicPhase = page.getByRole('button', { name: /^不再出牌\s+准备攻击$/ })
          await classicPhase.waitFor()
          assert.equal(await classicPhase.getAttribute('data-tut-lit'), null)
          await button('浅色水彩').click()
          await phase.waitFor()
        }
      }
      if (['explain_turn', 'energy_to_attack', 'guard_to_attack', 'end_turn_3a'].includes(step)) {
        assert.equal(wait, 'end_turn')
        assert.equal(await board.getByRole('button', { name: /准备攻击/ }).count(), 0)
        if (level.id <= 3) assert.match(await board.locator('#lesson-instruction').innerText(), /准备中.*下回合.*出击/)
      }
      if (step === 'attack_enemies' && !selected) assert.match(await board.locator('#lesson-instruction').innerText(), /上回合.*出击/)
      if (step === 'guard_down') assert.match(await board.locator('#lesson-instruction').innerText(), /点「继续」/)
      if (step === 'must_attack_guard') {
        assert.match(await board.locator('#lesson-instruction').innerText(), selected ? /守卫兵.*「打守护」/ : /「出击」的伙伴/)
      }
      if (wait === 'direct_attack' && selected) {
        assert.match(await board.locator('#lesson-instruction').innerText(), /「攻击队长」/)
        assert.equal(await guided.innerText(), '攻击队长')
      }
      if (step === 'end_turn_sp_enter') {
        assert.equal(wait, 'enter_attack')
        assert.match(await board.locator('#lesson-instruction').innerText(), /迅击/)
      }
      if (step === 'direct_sp') assert.match(await board.locator('.lesson-heading').innerText(), /第 1 回合/)
      if (wait !== 'acknowledge') {
        assert(await guided.evaluateAll(buttons => buttons.some(button => {
          const tab = button.querySelector('.lesson-action-tab') || button
          return tab.getBoundingClientRect().top >= 0 && button.getBoundingClientRect().bottom <= innerHeight + 1
        })), 'Next action is outside the viewport: ' + step)
      }
      if (step === 'try_expensive' && wait !== 'place_card') {
        const focus = await board.evaluate(root => {
          const mask = root.querySelector('.lesson-spotlight')
          const origin = mask.getBoundingClientRect()
          const holes = [...mask.querySelectorAll('mask rect[fill=black]')].map(rect => rect.getBBox())
          function lit(el) {
            const r = el.getBoundingClientRect()
            const x = r.left - origin.left + r.width / 2, y = r.top - origin.top + r.height / 2
            return holes.some(h => x >= h.x && x <= h.x + h.width && y >= h.y && y <= h.y + h.height)
          }
          const energy = root.querySelector('.turn-energy')
          const costs = [...root.querySelectorAll('[data-hand-card] [data-cq=cost]')]
          return {
            energy: lit(energy), enemy: lit(root.querySelector('[data-side=enemy] [data-slot]')),
            prices: costs.filter(c => lit(c) && getComputedStyle(c).backgroundColor === getComputedStyle(energy).backgroundColor).length,
          }
        })
        assert.deepEqual(focus, { energy: true, enemy: false, prices: 3 })
      }
      if (step === 'event_effect') assert.match(await board.locator('[data-observe]').innerText(), /自然系标记 ×1/)
      if (wait !== 'place_card' && ['play_second', 'energy_to_attack'].includes(step)) {
        const left = step === 'play_second' ? '1' : '0'
        assert.equal(await board.locator('.turn-energy b').innerText(), left)
        assert((await board.locator('#lesson-instruction').innerText()).includes(left))
      }
      if (level.id === 4) {
        assert.doesNotMatch(await board.innerText(), /Power Bank|BOOM/i)
        if (step === 'intro_pb') {
          await board.getByRole('heading', { name: '用蓄能槽攒能量' }).waitFor()
          await board.getByRole('button', { name: /详情 · 一号沙袋/ }).click()
          const dialog = page.getByRole('dialog', { name: '一号沙袋' })
          const close = dialog.getByRole('button', { name: '关闭卡牌详情' })
          const offset = await close.evaluate(button => {
            const circle = button.getBoundingClientRect()
            const cross = button.querySelector('svg path').getBoundingClientRect()
            return Math.max(Math.abs((circle.left + circle.right - cross.left - cross.right) / 2),
              Math.abs((circle.top + circle.bottom - cross.top - cross.bottom) / 2))
          })
          assert(offset < 0.6, 'The close mark must be centered in its circle')
          await close.click()
          assert.equal(await board.getAttribute('data-tutorial-step'), step)
        }
      }
      if (step === 'break_pb') assert.match(await guided.innerText(), /用掉存的能量 \+4/)
      if (step === 'sp_entrance') {
        assert.equal(await board.locator('[data-observe] [data-card-id=sp_trex]').count(), 1)
        assert.equal(await board.locator('[data-side=enemy] [data-card-id]').count(), 0)
      }
      if (['attack', 'clear_field', 'direct_attack'].includes(wait)) {
        const target = selected ? (wait === 'direct_attack' ? '.lesson-leader' : '[data-side=enemy]') : '[data-side=player]'
        assert.equal(await board.locator(target + ' [data-lesson-action]').count(), await guided.count(), step)
        if (selected && step === 'must_attack_guard') {
          assert.equal(await guided.count(), 1)
          assert.match(await guided.getAttribute('aria-label'), /守卫/)
          const defender = board.locator('[data-guard-target] [data-battle-face="field"]')
          assert(await defender.locator('[data-defense="guard"] .shield-surface').isVisible())
          assert.equal(await defender.locator('[data-shield-value]').count(), 0)
        }
      }
      if (wait === 'place_card') {
        const slots = board.locator('[data-side=player] button.lesson-slot')
        assert.equal(await slots.count(), await guided.count())
        assert.equal(await board.locator('.lesson-coach button').count(), 0)
        assert.equal(await slots.first().innerText(), '＋')
        assert(await slots.first().evaluate(el => parseFloat(getComputedStyle(el).fontSize) >= 26))
        assert.match(await board.locator('.energy-preview').innerText(), /花.*剩/)
        assert.equal(await board.locator('[data-hand-card] [aria-pressed=true]').count(), 1)
        assert.match(await board.locator('#lesson-instruction').innerText(), /「＋」/)
        if (step === 'play_card_1') {
          const energy = board.locator('.turn-energy b')
          assert.equal(await energy.innerText(), '1')
          await board.locator('[data-hand-card] [aria-pressed=true]').click()
          assert.equal(await slots.count(), 0)
          assert.equal(await energy.innerText(), '1')
          await guided.first().click()
          assert.equal(await slots.count(), 6)
        }
      }
      if (wait !== 'place_card' && (step === 'play_creature_2' || step === 'play_event')) {
        assert.equal(await guided.count(), 1)
        assert.match(await guided.getAttribute('aria-label'), step === 'play_event' ? /食物链/ : /蜜蜂/)
      }
      if (step === 'play_card_1' && wait !== 'place_card') {
        const ant = board.locator('[data-hand-card]:has([data-lesson-action])')
        await ant.locator('[data-card-info]').click()
        await page.getByRole('dialog').waitFor()
        await button('关闭卡牌详情').click()
        assert.equal(await board.getAttribute('data-tutorial-step'), step)
      }
      if (step === 'direct_attack_3' && !selected) {
        assert.equal(await guided.count(), 1, 'The attacker who defeated the guard must rest')
        assert.equal(await board.locator('[data-side=enemy] [data-card-id]').count(), 2)
      }
      if (step === 'explain_turn') {
        assert.equal(await board.locator('.turn-energy b').innerText(), '0')
        assert.equal(await board.locator('[data-slot="5"] [data-card-id="ant_soldier"]').count(), 1)
        await button('经典').click()
        await button('准备中的蚂蚁').click()
        await page.getByRole('status').filter({ hasText: '下次轮到你' }).waitFor()
        await button('浅色水彩').click()
        assert.equal(await board.getAttribute('data-tutorial-step'), step)
        assert.equal(await board.locator('[data-side=enemy] [data-lesson-action]').count(), 0)
      }
      if (step === 'your_attack' && !selected) await board.getByText('可以出击', { exact: true }).waitFor()
      if (output && ['meet_captains', 'play_card_1', 'try_expensive', 'play_second', 'energy_to_attack', 'rest_after_dummy', 'enemy_turn_2', 'attack_enemies', 'victory_2', 'must_attack_guard', 'break_pb', 'summon_sp'].includes(step)) {
        await board.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())))
        await page.screenshot({ path: join(output, step + (selected ? '-target' : wait === 'place_card' ? '-place' : '') + '.png') })
      }
      if (step === 'must_attack_guard' && selected && process.env.QA_EXPENSIVE) {
        await button('经典').click()
        const guard = page.getByRole('button', { name: '守卫兵', exact: true })
        await guard.waitFor()
        const [guardBox, hint] = await Promise.all([guard.boundingBox(), page.locator('[data-lesson-hint]').boundingBox()])
        assert(hint.y >= guardBox.y + guardBox.height || hint.y + hint.height <= guardBox.y, 'The hint must leave the guard visible')
        await guard.click()
        await button('浅色水彩').click()
        await board.waitFor()
        continue
      }
      let action = wait === 'place_card' && level.id === 1 ? guided.last() : guided.first()
      if (step === 'enemy_turn_2' && wait !== 'place_card' && process.env.QA_PLAY_MORE && await board.locator('[data-hand-card]').count()) {
        action = board.locator('[data-hand-card] [data-lesson-action]').first()
      }
      if (step === 'try_expensive' && wait !== 'place_card' && process.env.QA_EXPENSIVE) action = guided.filter({ hasText: /出牌/ }).last()
      if (step === 'attack_enemies' || (step === 'try_expensive' && wait === 'play_card')) {
        await tapPicture(action, step === 'attack_enemies')
        await page.waitForTimeout(60)
        continue
      }
      // The floating label is part of the real button. A clipped or intercepted label fails this click.
      const tab = action.locator('.lesson-action-tab')
      await (await tab.count() ? tab : action).click()
      await page.waitForTimeout(50)
    }
    const expected = level.steps.filter(s => !(process.env.QA_EXPENSIVE && s.id === 'play_second'))
    assert.deepEqual([...seen], expected.map(s => s.id))
    await page.getByRole('heading', { name: `第 ${level.id} 课完成！` }).waitFor()
    await button(level.id === 5 ? '查看毕业奖励' : level.id === 3 ? /选修/ : /下一关/).click()
    console.log('Lesson', level.id, seen.size, 'steps')
  }
  await page.getByRole('heading', { name: '恭喜毕业！' }).waitFor()
  const rewards = page.getByRole('region', { name: '毕业奖励' })
  assert.deepEqual(await rewards.locator('dd').allTextContents(), ['500 金币', '900 金币'])
  const tickets = rewards.locator('.graduation-ticket')
  assert.equal(await tickets.count(), 2)
  for (const ticket of await tickets.all()) {
    await ticket.locator('img').evaluate(image => image.decode())
    const amountSize = await ticket.locator('dd b').evaluate(amount => parseFloat(getComputedStyle(amount).fontSize))
    assert(amountSize >= 30, 'Each ticket amount must remain easy to read on a phone')
  }
  const [upper, lower] = await Promise.all((await tickets.all()).map(ticket => ticket.boundingBox()))
  assert(lower.y >= upper.y + upper.height - 1, 'Both rewards should have their own row')
  const finish = button('领取奖励并返回首页')
  const rewardsBox = await rewards.boundingBox()
  const finishBox = await finish.boundingBox()
  assert(finishBox.y >= rewardsBox.y + rewardsBox.height, 'The exit action should be on its own row')
  assert(finishBox.height >= 44 && finishBox.x + finishBox.width <= width)
  if (output) await page.screenshot({ path: join(output, 'graduation.png') })
  await button('经典').click()
  await finish.waitFor()
  await button('浅色水彩').click()
  const balance = () => page.evaluate(() => {
    const save = localStorage.getItem('bio-heroes-full-preview/bio-heroes-economy') ?? localStorage.getItem('bio-heroes-economy')
    return JSON.parse(save).coins
  })
  const coinsBefore = await balance()
  await finish.click()
  await page.locator('[data-game-screen="title"]').waitFor()
  assert.equal(await balance(), coinsBefore + 1400)
  // Reopen a saved game through the campaign and replay the final lesson.
  await page.reload()
  await button('选择关卡').click()
  await page.locator('[data-chapter-id]').first().click()
  await page.locator('[data-stage-id="stage_1_5"]').click()
  await button('开始教学').click()
  await button('开始！').click()
  await board.waitFor()
  for (let n = 0; n < 60 && await board.count(); n++) {
    await guided.first().click()
  }
  await button('查看毕业奖励').click()
  await rewards.getByText('已领取').waitFor()
  await button('返回战役').click()
  await page.locator('[data-game-screen="campaign"]').waitFor()
  assert.equal(await balance(), coinsBefore + 1400)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
