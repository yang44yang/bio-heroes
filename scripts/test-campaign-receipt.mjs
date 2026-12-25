import assert from 'node:assert/strict'
import { campaignData, loadCampaignProgress, saveCampaignProgress } from '../src/data/campaignData.js'
import { followingCampaignStage } from '../src/data/homeJourney.js'
import { settleCampaignResult } from '../src/data/oceanCampaignRewards.js'

const saved = new Map()
globalThis.localStorage = {
  getItem: key => saved.get(key) ?? null,
  setItem: (key, value) => saved.set(key, value),
}
const chapter = campaignData.chapters[1]
const stage = chapter.stages[0]
let wallet = { coins: 0, diamonds: 0 }
const write = value => { wallet = structuredClone(value) }
function play(id, life, target = stage) {
  const result = { won: life > 0, leaderHPPercent: life, turnsPlayed: 6, quizCorrect: 1, quizTotal: 2 }
  return settleCampaignResult(target, result, id, wallet, write)
}

const next = id => followingCampaignStage(id, loadCampaignProgress())
assert.equal(next(stage.id), null)
assert.equal(next('daily_2026-01-01'), null)
const failed = play('loss', 0)
assert.equal(failed.receipt.stars, 0)
assert.equal(next(stage.id), null)
const first = play('first', 40)
assert.equal(first.receipt.stars, 1)
assert.deepEqual(first.awards, [{ kind: 'first', coins: 300 }])
assert.equal(next(stage.id).stage.id, 'stage_2_2')
const improved = play('better', 100)
assert.equal(improved.receipt.stars, 3)
assert.deepEqual(improved.awards, [{ kind: 'three', coins: 150 }])
assert.equal(wallet.coins, 450)
assert.ok(!('awards' in wallet.lastOceanBattle.receipt))
const beforeRetry = structuredClone(wallet)
assert.deepEqual(play('better', 100).receipt, improved.receipt)
assert.deepEqual(wallet, beforeRetry)
const again = play('replay', 40)
assert.equal(again.receipt.stars, 1)
assert.equal(again.receipt.coins, 0)
assert.equal(loadCampaignProgress().stageStars[stage.id], 3)
assert.deepEqual(again.awards, [])
assert.equal(wallet.coins, 450)

// The next button follows stage order even on replays, never wraps to a tutorial.
play('second', 100, chapter.stages[1])
assert.equal(next(stage.id).stage.id, 'stage_2_2')
const boss = chapter.stages.at(-1)
const win = play('boss', 100, boss)
assert.equal(next(boss.id).stage.id, 'stage_3_1')
assert.deepEqual(win.awards.map(a => a.kind), ['first', 'three', 'chapter'])
assert.equal(win.receipt.coins, 1400)
assert.equal(win.receipt.diamonds, 10)
assert.equal(win.awards.reduce((sum, a) => sum + a.coins, 0), win.receipt.coins)
const final = campaignData.chapters.at(-1).stages.at(-1)
saveCampaignProgress({ ...loadCampaignProgress(), stageStars: { [final.id]: 3 } })
assert.equal(next(final.id), null)

saved.clear()
wallet = { coins: 0, diamonds: 0 }
const perfect = play('perfect', 100)
assert.deepEqual(perfect.awards.map(a => a.kind), ['first', 'three'])
assert.equal(perfect.receipt.coins, 450)
assert.equal(play('perfect-again', 100).receipt.coins, 0)
assert.equal(wallet.coins, 450)
