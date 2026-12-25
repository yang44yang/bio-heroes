import assert from 'node:assert/strict'
import cards from '../src/data/cards.js'
import { skillRegistry } from '../src/engine/skillRegistry.js'
import { partnerEffect, planPartnerPlay } from '../src/components/partnerPlay.js'
import { starterDeck } from '../src/utils/starterDeck.js'

function card(id, uid) {
  const data = cards.find(item => item.id === id)
  return { ...data, uid, currentHp: data.hp }
}

const empty = Array(6).fill(null)
const hand = starterDeck('stage_2_2').openingIds.map((id, i) => card(id, 'start-' + i))
const ant = hand.find(c => c.id === 'ant_soldier')
const platelet = hand.find(c => c.id === 'platelet_guardian')
const field = [ant, ...empty.slice(1)]
const first = planPartnerPlay(hand, empty, platelet, 1, true)
assert.equal(first.warn, true)
assert.equal(first.hint, 'battle.plateletFirst')
assert.equal(hand[first.antIndex], ant)
assert.equal(planPartnerPlay([platelet], empty, platelet, 1, true).hint, 'battle.plateletEmpty')
assert.equal(planPartnerPlay(hand, empty, platelet, 1, false).hint, undefined)
assert.equal(planPartnerPlay([platelet], field, null, 0, true).hint, 'battle.plateletLater')
assert.equal(planPartnerPlay([platelet], field, null, 2, true).hint, 'battle.plateletReady')

// Use the real skills. Only the actual target gets feedback, even with two identical names.
const shield = friendlyField => skillRegistry['Clotting Shield'].execute({ card: platelet, friendlyField })
assert.equal(partnerEffect(platelet, shield(empty), empty), null)
assert.equal(partnerEffect(platelet, undefined, field), null)
assert.deepEqual(partnerEffect(platelet, shield(field), field), { kind: 'shield', target: ant, amount: 1500 })
const other = { ...ant, uid: 'other', atk: ant.atk + 500 }
const both = [ant, other, ...empty.slice(2)]
assert.equal(partnerEffect(platelet, shield(both), both).target, other)
assert.equal(partnerEffect(platelet, shield(both), field), null)

const third = { ...ant, uid: 'third' }
const ants = [ant, other, third]
const rally = (rallyUid, friendlyFieldRaw = field) => skillRegistry['Pheromone Rally'].execute({
  card: ant, playerHand: ants, friendlyFieldRaw, rallyUid,
})
assert.deepEqual(planPartnerPlay(ants, empty, ant, 1, false).ants, [other, third])
assert.deepEqual(planPartnerPlay([ant, platelet], empty, ant, 1, false).ants, [])
assert.equal(rally()[0]._removeFromHand, other.uid)
const picked = rally(third.uid)
assert.equal(picked[0]._removeFromHand, third.uid)
assert.deepEqual(partnerEffect(ant, picked, field), { kind: 'rally', target: picked[0].card })
assert.equal(partnerEffect(ant, rally(null), field), null)
assert.equal(partnerEffect(ant, rally('absent'), field), null)
assert.equal(partnerEffect(ant, rally(other.uid, Array(6).fill(ant)), field), null)
console.log('✓ Platelet guidance and target feedback, optional and multi-card Ant rally')
