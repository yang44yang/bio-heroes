import assert from 'node:assert/strict'
import { oceanChapter } from '../src/data/oceanExpedition.js'
import { getMaxStars, loadCampaignProgress, saveCampaignProgress, isStageUnlocked } from '../src/data/campaignData.js'
import { getHomeJourney } from '../src/data/homeJourney.js'
import { settleCampaignResult, recoverCampaignResult } from '../src/data/oceanCampaignRewards.js'

let saved = new Map()
globalThis.localStorage = {
  getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value),
}
const stages = oceanChapter.stages
const { resolveMain, resolveSp } = await import('../src/data/deckResolve.js')
const expected = [[36000, 25, 5, 1], [40000, 26, 5, 1], [44000, 28, 6, 1], [48000, 30, 6, 2], [54000, 32, 7, 2]]
for (const [i, { encounter, trial }] of stages.entries()) {
  const { enemyDeck, enemySp, deck, loanSp, opening, reserve } = encounter
  const enemies = resolveMain(enemyDeck)
  assert.equal(enemies.length, enemyDeck.length)
  assert.deepEqual([encounter.leaderHP, enemies.length, enemies.filter(c => c.type === 'event').length, resolveSp(enemySp).length], expected[i])
  assert.equal(resolveMain(deck).length, 25)
  assert.equal(resolveSp(loanSp).length, 2)
  assert(deck.every(id => deck.filter(other => other === id).length <= 3))
  assert(opening.enemyOpeningIds.every(id => enemyDeck.includes(id)))
  assert.equal(opening.enemyEnergy, 2)
  assert.equal(trial.deck.length, 10)
  assert(trial.leaderHP < encounter.leaderHP)
  if (reserve) assert(enemyDeck.includes(reserve))
}
const stage = stages[0]
assert.equal(getMaxStars(), 102)
assert(!isStageUnlocked(stage.id, loadCampaignProgress()))
saveCampaignProgress({ ...loadCampaignProgress(), stageStars: { stage_4_8: 1 } })
assert.equal(getHomeJourney(loadCampaignProgress(), { completedLevels: [] }).stage.id, stage.id)
let wallet = { coins: 200, diamonds: 15, collection: { jellyfish_stealth: 1 } }
const write = next => { wallet = structuredClone(next) }
const play = (stage, attempt, hp, won = true) => settleCampaignResult(stage,
  { won, leaderHPPercent: hp, turnsPlayed: 3, quizCorrect: 1, quizTotal: 2 }, attempt, wallet, write)
for (const [index, current] of stages.entries()) {
  assert(isStageUnlocked(current.id, loadCampaignProgress()))
  if (stages[index + 1]) assert(!isStageUnlocked(stages[index + 1].id, loadCampaignProgress()))
  const replay = play(current, current.id + '-loss', 0, false)
  assert.equal(replay.receipt.stars, 0)
  assert.equal(replay.receipt.coins, 0)
  const first = play(current, current.id + '-one', 40)
  assert.equal(first.receipt.coins, current.rewards.firstClear.coins)
  assert.equal(first.receipt.stars, 1)
  assert.equal(first.receipt.chapterComplete, index === 4)
  const before = structuredClone(wallet)
  play(current, current.id + '-one', 40)
  assert.deepEqual(wallet, before)
  assert.equal(play(current, current.id + '-two', 65).receipt.stars, 2)
  assert.equal(play(current, current.id + '-three', 90).receipt.coins, current.rewards.threeStars.coins)
  assert.equal(play(current, current.id + '-repeat', 90).receipt.coins, 0)
  play(current, current.id + '-lower', 40)
  assert.equal(loadCampaignProgress().stageStars[current.id], 3)
}
assert.equal(wallet.coins, 4700)
assert.equal(wallet.diamonds, 35)
assert.deepEqual(wallet.collection, { jellyfish_stealth: 1 })
assert(loadCampaignProgress().claimedRewards.ch5_complete)
assert.equal(wallet.battlesTotal, 30)
assert.equal(wallet.quizTotalAnswered, 60)
assert.equal(wallet.battlesWon, 25)

// Lose power after either the wallet receipt or the campaign flags reach storage.
for (const failure of ['progress', 'cleanup']) {
  saved = new Map()
  wallet = { coins: 40, diamonds: 5 }
  const initial = { ...loadCampaignProgress(), stageStars: { stage_4_8: 1 } }
  saveCampaignProgress(initial)
  const set = localStorage.setItem
  let writes = 0
  if (failure === 'progress') localStorage.setItem = () => { throw new Error('interrupted') }
  assert.throws(() => settleCampaignResult(stage, { won: true, leaderHPPercent: 100, turnsPlayed: 2 }, 'interrupted', wallet, next => {
    if (++writes === 2 && failure === 'cleanup') throw new Error('interrupted')
    write(next)
  }), /interrupted/)
  localStorage.setItem = set
  recoverCampaignResult(wallet, write)
  assert.equal(wallet.coins, 640)
  assert.equal(loadCampaignProgress().stageStars[stage.id], 3)
  assert.equal(wallet.battlesTotal, 1)
  assert.equal(play(stage, 'interrupted', 100).receipt.coins, 600)
  assert.equal(wallet.coins, 640)
}
for (const [startingStars, milestone, amount] of [[29,30,500], [44,45,1000]]) {
  saved = new Map()
  const { campaignData } = await import('../src/data/campaignData.js')
  const previous = campaignData.chapters.slice(0,4).flatMap(ch => ch.stages)
  const stageStars = {}
  for (let n = 0; n < startingStars; ++n) stageStars[previous[Math.floor(n / 3)].id] = n % 3 + 1
  saveCampaignProgress({ ...loadCampaignProgress(), stageStars, claimedRewards: { star_milestone_30: milestone === 45 } })
  wallet = { coins: 0, diamonds: 0 }
  assert.equal(play(stage, 'threshold', 40).receipt.coins, 400 + amount)
  assert(loadCampaignProgress().claimedRewards['star_milestone_' + milestone])
  assert.equal(play(stage, 'threshold-again', 40).receipt.coins, 0)
}
console.log('Ocean campaign unlocks, stars, rewards, replays, milestones and interrupted writes passed.')
