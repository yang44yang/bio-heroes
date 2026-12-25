import assert from 'node:assert/strict'
import cards from '../src/data/cards.js'
import events from '../src/data/eventCards.js'
import { STARTER_COLLECTION, STARTER_EVENT_CARDS } from '../src/data/starterPack.js'
import { DECK_SIZE, STARTING_HAND } from '../src/data/deckRules.js'
import { campaignData } from '../src/data/campaignData.js'
import { starterDeck } from '../src/utils/starterDeck.js'
import { cavityOpening } from '../src/data/campaignEnemies.js'
import { cardHasGuard } from '../src/utils/guardSkill.js'
import { cardArtId } from '../src/appearance/cardArt.js'
import { findDeckIssues } from '../src/utils/deckHealth.js'

const pool = new Map([...cards, ...events].map(c => [c.id, c]))
const owned = Object.freeze(Object.fromEntries([...STARTER_COLLECTION, ...STARTER_EVENT_CARDS].map(id => [id, 1])))
const stages = campaignData.chapters[1].stages
for (const [i, stage] of stages.slice(0, 5).entries()) {
  const team = starterDeck(stage.id, owned)
  assert.equal(team.main.length, DECK_SIZE)
  assert.equal(team.borrowed, false)
  assert.equal(findDeckIssues(team), null)
  assert(team.main.every(id => owned[id] && pool.has(id)))
  assert.equal(team.main.filter(id => id === 'ant_soldier').length, 3)
  assert.equal(team.main.includes('platelet_guardian'), i >= 1)
  assert.equal(team.main.includes('microscope_eye'), i >= 3)
  assert(team.openingIds.length <= STARTING_HAND)
  assert(team.openingIds.every(id => team.main.includes(id)))
  assert(team.openingIds.some(id => pool.get(id).cost === 1 && pool.get(id).type === 'character'))
  assert.equal(starterDeck(stage.id, { ant_soldier: 1 }).borrowed, true)
}

const first = starterDeck('stage_2_1', owned)
assert(first.openingIds.includes('ant_soldier'))
assert(starterDeck('stage_2_2', owned).openingIds.includes('platelet_guardian'))
assert(starterDeck('stage_2_4', owned).openingIds.includes('microscope_eye'))
const roster = first.main.map(id => pool.get(id))
assert.equal(roster.filter(c => c.atk === 500).length, 2)
assert.equal(roster.filter(c => c.cost <= 2 && c.atk >= 1500).length, 11)
const enemy = stages[0].enemyConfig
assert.deepEqual(enemy.openingIds, ['cavity_scout', 'cavity_guard'])
assert.deepEqual(cavityOpening.map(card => card.id), enemy.openingIds)
for (const [turn, card] of cavityOpening.entries()) {
  assert.equal(card.cost, turn + 1)
  assert.equal(cardHasGuard(card), turn === 1)
  assert.equal(cardArtId(card.id), 'cavity_bacteria')
  assert.equal(enemy.deck.filter(id => id === card.id).length, 1)
  assert.equal(pool.has(card.id), false, 'Training opponents are not collectible')
  assert(stages.slice(1).every(stage => !stage.enemyConfig.deck.includes(card.id)))
}
assert.deepEqual([pool.get('cavity_bacteria').atk, pool.get('cavity_bacteria').hp], [2000, 1500])
assert.deepEqual(starterDeck('free', owned).main, first.main)
assert.equal(starterDeck('free', owned).openingIds, undefined)
assert.equal(starterDeck('free', { ant_soldier: 1 }), null)
for (const id of [null, undefined, 'daily_2_1', 'stage_2_6', 'stage_3_1']) assert.equal(starterDeck(id, owned), null)
console.log('PASS starter teams, legal cards, attack mix, opening hands and old profiles')
