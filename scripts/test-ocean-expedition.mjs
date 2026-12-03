import assert from 'node:assert/strict'
import cards from '../src/data/cards.js'
import { expeditionVictoryNote } from '../src/data/oceanObservations.js'
import { oceanStops } from '../src/data/oceanExpedition.js'
import { campaignData } from '../src/data/campaignData.js'
import { deepPressureLoss, getStageRule } from '../src/engine/stageRules.js'
import { canPlayWithMarkers } from '../src/utils/factionMarkers.js'
import { attackTargetBlocker } from '../src/utils/guardSkill.js'
import { triggerSkills } from '../src/engine/skillTriggers.js'
import { processStatuses, afterDefendingTurn } from '../src/engine/statusEffects.js'

const byId = new Map(cards.map(card => [card.id, card]))
const playable = oceanStops.filter(stop => stop.trial)
assert.deepEqual(oceanStops.map(stop => stop.number), ['5-1', '5-2', '5-3', '5-4', '5-5'])
assert.equal(playable.length, oceanStops.length)
const scored = new Set(campaignData.chapters.flatMap(ch => ch.stages.map(stage => stage.id)))
for (const stop of oceanStops) {
  assert(byId.has(stop.portrait))
  assert(scored.has(stop.id), 'Both entries use the same expedition stage ID')
}
for (const { trial } of playable) {
  const { ally, enemySupport, discard = [] } = trial.opening
  for (const id of [...trial.deck, ...trial.enemyDeck, ...discard, ally, enemySupport, trial.bossPreplaced].filter(Boolean)) assert(byId.has(id), id)
  for (const id of trial.deck.slice(0, 2)) assert(canPlayWithMarkers(byId.get(id), discard.map(cardId => byId.get(cardId))))
  const pairCost = trial.deck.slice(0, 2).reduce((sum, id) => sum + byId.get(id).cost, 0)
  assert(pairCost <= trial.opening.energy, 'Both teaching cards must be playable together on turn one')
}
const [reef, lantern, dive, vents, abyss] = playable.map(stop => stop.trial)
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
function unit(id, hp = byId.get(id).hp) {
  return { ...byId.get(id), uid: id, currentHp: hp, maxHp: byId.get(id).hp, statuses: [] }
}
// The more depleted bar can belong to the ally with MORE remaining HP.
const jelly = unit('jellyfish_stealth', 2000)
const octopus = unit('octopus_genius', 2500)
const clownfish = unit('clownfish_anemone')
const shrimp = unit('cleaner_shrimp')
for (const [source, timing, type, amount] of [[clownfish, 'onPlay', 'APPLY_SHIELD', 2000], [shrimp, 'onTurnEnd', 'HEAL', 1000]]) {
  const events = triggerSkills(timing, { card: source, friendlyField: [jelly, octopus, source] })
  assert(events.some(e => e.type === type && e.targetUid === octopus.uid && e.amount === amount))
}
const fullField = [unit('hermit_crab'), unit('jellyfish_stealth'), clownfish]
assert.equal(triggerSkills('onPlay', { card: clownfish, friendlyField: fullField })[0].targetUid, fullField[0].uid)
const diveField = [jelly, null]
const applyPressure = () => rule.onTurnStart({ playerField: diveField, recordPressure: true,
  setPlayerField(update) { diveField.splice(0, diveField.length, ...update(diveField)) }, addLog() {} })
applyPressure()
assert.deepEqual(diveField[0].pressureReading, { before: 2000, after: 2000 })
diveField[1] = unit('bee_worker')
assert.equal(diveField[1].pressureReading, undefined)
applyPressure()
assert.deepEqual(diveField[1].pressureReading, { before: 2000, after: 1500 })
applyPressure()
assert.equal(diveField[1].atk, 1500)

const attacker = unit(lantern.opening.ally)
const enemies = [unit(lantern.bossPreplaced), unit(lantern.opening.enemySupport)]
assert.deepEqual([0, 1, -1].map(slot => attackTargetBlocker(enemies, attacker, slot)), [null, 'guard', 'guard'])
enemies[0] = null
assert.deepEqual([1, -1].map(slot => attackTargetBlocker(enemies, attacker, slot)), [null, null])

for (const trial of [vents, abyss]) {
  assert(!canPlayWithMarkers(byId.get(trial.deck[0]), trial.opening.discard.slice(1).map(id => byId.get(id))))
}
const worm = unit(vents.deck[0])
const patient = unit(vents.opening.ally, vents.opening.allyHp)
const other = unit('red_blood_cell', 500)
const heals = triggerSkills('onTurnEnd', { friendlyField: [worm, patient, other] })
assert.deepEqual(heals.map(e => [e.targetUid, e.amount]), [[patient.uid, 1000]])
patient.currentHp = patient.maxHp
assert.deepEqual(triggerSkills('onTurnEnd', { friendlyField: [worm, patient] }), [])

const whale = unit(abyss.deck[0])
const squid = unit(abyss.bossPreplaced)
const encounter = triggerSkills('onPlay', { card: whale, friendlyField: [whale], enemyField: [squid] })
const diveStatus = encounter.find(e => e.targetUid === whale.uid && e.status?.type === 'stealth').status
assert.equal(diveStatus.turnsLeft, 1)
whale.statuses = [diveStatus]
assert.deepEqual(processStatuses(whale), [])
assert.equal(attackTargetBlocker([whale], squid, 0), 'stealth')
assert.equal(attackTargetBlocker([afterDefendingTurn(whale)], squid, 0), null)
assert(encounter.some(e => e.type === 'AOE_DAMAGE' && e.targetSlot === 0 && e.damage === 2500))
const recap = (index, skillEvents, enemyField = []) => {
  const { id, trial } = playable[index]
  return expeditionVictoryNote({ ...trial, stageId: id }, { skillEvents, enemyField }, 'zh')
}
assert.match(recap(3, heals), /管虫给章鱼补了 1,000 生命/)
assert.match(recap(3, heals.map(e => ({ ...e, sourceSide: 'enemy' }))), /下次试试/)
assert.match(recap(3, []), /下次试试/)
assert.match(recap(4, encounter, [squid]), /回声找到了大王乌贼.*乌贼还在场上.*下次/)
assert.match(recap(4, encounter), /回声找到了大王乌贼.*先退场/)
assert.match(recap(4, [], [squid]), /下次试试让抹香鲸出场/)
console.log('All five expedition encounters and their loan-deck conditions verified.')
