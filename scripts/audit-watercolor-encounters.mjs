// Check the real production entry and a disposable unlocked save.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { campaignData } from '../src/data/campaignData.js'
import { THEMES } from '../src/data/dailyChallenges.js'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const url = process.argv[2] || 'http://127.0.0.1:4187/'
const battleAction = new URL(url).protocol === 'file:'
  ? /^((?:不再出牌\s*)?准备攻击|选伙伴出击|让对方行动|进入攻击(?: →)?|结束回合)$/
  : /^((?:不再出牌\s*)?准备攻击|让对方行动)$/
const output = process.env.QA_OUT
if (output) await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })
  page.setDefaultTimeout(7000)
  page.on('pageerror', e => errors.push(e.message))
  const stars = Object.fromEntries(campaignData.chapters.flatMap(ch => ch.stages.map(s => [s.id, 1])))
  await page.addInitScript(stars => {
    const prefix = location.protocol === 'file:' ? 'bio-heroes-full-preview/' : ''
    if (localStorage.getItem(prefix + 'encounter-fixture')) return
    localStorage.setItem(prefix + 'encounter-fixture', '1')
    localStorage.setItem(prefix + 'bio-heroes-tutorial', JSON.stringify({ completedLevels: [1, 2, 3], graduated: true }))
    localStorage.setItem(prefix + 'bio-heroes-campaign', JSON.stringify({ stageStars: stars, claimedRewards: {} }))
  }, stars)
  const button = name => page.getByRole('button', { name, exact: typeof name === 'string' }).first()
  const click = name => button(name).click()
  async function check(name, scope, screenshot = true) {
    await scope.locator('img').evaluateAll(images => Promise.all(images.map(im => im.decode())))
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, name)
    if (output && screenshot) {
      await page.waitForTimeout(850)
      await page.screenshot({ path: join(output, name + '.png') })
    }
  }
  await page.goto(url)
  await page.locator('.camp-page').waitFor()
  if (await button('先逛逛营地').isVisible()) await click('先逛逛营地')
  await click('选择关卡')
  const chapterSources = new Set()
  let stages = 0
  for (const ch of campaignData.chapters) {
    await page.locator('[data-chapter-id="' + ch.id + '"]').click()
    const intro = page.locator('.chapter-intro')
    chapterSources.add(await intro.locator('img').getAttribute('src'))
    await check(ch.id, intro)
    for (const stage of ch.stages) {
      await page.locator('[data-stage-id="' + stage.id + '"]').click()
      const sheet = page.getByRole('dialog', { name: new RegExp(stage.name) })
      await sheet.waitFor()
      assert.equal(await sheet.locator('img.stage-panorama').count(), 1)
      if (stage.enemyConfig) assert(await sheet.locator('[data-portrait]').count() > 0)
      await check(stage.id, sheet, stage.type === 'boss' || stage.id === 'stage_2_1')
      await sheet.getByRole('button', { name: '返回', exact: true }).click()
      await sheet.waitFor({ state: 'detached' })
      stages++
    }
  }
  assert.equal(chapterSources.size, campaignData.chapters.length)
  const lastChapter = campaignData.chapters.at(-1)
  await page.locator('[data-stage-id="' + lastChapter.stages.at(-1).id + '"]').click()
  await page.getByRole('dialog').getByRole('button').last().click()
  await click(/返回/)
  await page.getByRole('dialog').getByRole('button', { name: '返回', exact: true }).click()
  assert.equal(await page.locator('[data-chapter-id][aria-pressed=true]').getAttribute('data-chapter-id'), lastChapter.id)
  await click(/返回/)
  const seen = new Set()
  for (let day = 1; day <= THEMES.length; day++) {
    await page.clock.setFixedTime(new Date(2026, 10, day, 12))
    await click(/每日挑战/)
    const topic = page.locator('.daily-feature')
    await topic.waitFor()
    const id = await topic.locator('img').getAttribute('data-daily-art')
    const theme = THEMES.find(theme => theme.cardId === id)
    assert(theme)
    assert.equal(await topic.locator('h2').innerText(), theme.name)
    seen.add(id)
    await check('daily-' + theme.id, topic, day === 1)
    if (day === 1) {
      await click(/开始挑战/)
      await click(/返回/)
      await topic.waitFor()
      assert.equal(await topic.locator('img').getAttribute('data-daily-art'), id)
    }
    await click(/返回/)
  }
  assert.equal(seen.size, THEMES.length)
  let launches = 0
  for (const chapter of campaignData.chapters) {
    for (const stage of chapter.stages.filter(stage => stage.enemyConfig)) {
      const choices = stage.conundrum?.choices.length || 1
      for (let index = 0; index < choices; index++) {
        await page.goto(url)
        await click('选择关卡')
        await page.locator('[data-chapter-id="' + chapter.id + '"]').click()
        await page.locator('[data-stage-id="' + stage.id + '"]').click()
        await page.getByRole('dialog').getByRole('button').last().click()
        if (chapter.id === 'ch5') await click('用我的卡组')
        await click(/用推荐的牌开始|一键组卡|出战/)
        if (stage.conundrum) {
          const sheet = page.locator('.encounter-scrim [role=dialog]')
          await sheet.getByRole('button').nth(index).click()
          await sheet.getByText(stage.conundrum.choices[index].consequence, { exact: true }).waitFor()
          await sheet.getByRole('button', { name: /开始战斗/ }).click()
        }
        if (stage.dialogue?.before?.length) {
          const dialogue = page.locator('[data-dialogue-speaker]')
          await dialogue.waitFor()
          assert.equal(await page.locator('.opening-modal').count(), 0)
          await dialogue.getByRole('button', { name: /跳过对话/ }).click()
        }
        const opening = page.locator('.opening-modal')
        await opening.waitFor()
        assert(await opening.locator('[data-catalog-face=mini]').count() > 0)
        await click(/不换了/)
        await page.locator('.field-actions').getByRole('button', { name: battleAction }).waitFor()
        launches++
      }
    }
  }
  assert.deepEqual(errors, [])
  console.log('PASS', chapterSources.size, 'chapters,', stages, 'stage sheets,', seen.size,
    'daily themes, both return paths and', launches, 'campaign battle entries including every dilemma choice')
} finally {
  await browser.close()
}
