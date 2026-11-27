import assert from 'node:assert/strict'
import cards from '../src/data/cards.js'
import { oceanStops } from '../src/data/oceanExpedition.js'
import { campaignData } from '../src/data/campaignData.js'
import { deepPressureLoss, getStageRule } from '../src/engine/stageRules.js'

const byId = new Map(cards.map(card => [card.id, card]))
const playable = oceanStops.filter(stop => stop.trial)
assert.deepEqual(oceanStops.map(stop => stop.number), ['5-1', '5-2', '5-3', '5-4', '5-5'])
assert.deepEqual(playable.map(stop => stop.number), ['5-1', '5-3'])
const scored = new Set(campaignData.chapters.flatMap(ch => ch.stages.map(stage => stage.id)))
for (const stop of oceanStops) {
  assert(byId.has(stop.portrait))
  assert(!scored.has(stop.id), 'The preview must not change official campaign completion')
}
for (const { trial } of playable) {
  for (const id of [...trial.deck, ...trial.enemyDeck]) assert(byId.has(id), id)
  const pairCost = trial.deck.slice(0, 2).reduce((sum, id) => sum + byId.get(id).cost, 0)
  assert(pairCost <= trial.opening.energy, 'Both teaching cards must be playable together on turn one')
}
const [reef, dive] = playable.map(stop => stop.trial)
assert.deepEqual(reef.deck.slice(0, 2), ['clownfish_anemone', 'hermit_crab'])
assert(reef.opening.allyHp > 0 && reef.opening.allyHp < byId.get(reef.opening.ally).hp)
assert(byId.has(reef.bossPreplaced))

// Use the same hook as a real new turn. The forecast must match it, and a surviving
// bee must not lose another 500 attack every time a new turn starts.
const rule = getStageRule(dive.stageRule)
let field = dive.deck.map(id => {
  const c = byId.get(id)
  return { ...c, currentHp: c.hp, statuses: [] }
})
const forecast = field.map(c => c.atk - deepPressureLoss(c))
assert.deepEqual(forecast.slice(0, 2), [2000, 1500])
for (const turn of [2, 3]) {
  rule.onTurnStart({ turn, playerField: field, setPlayerField: update => { field = update(field) }, addLog() {} })
  assert.deepEqual(field.map(c => c.atk), forecast)
}
console.log('Five route stops, loan decks and pressure forecasts verified.')
