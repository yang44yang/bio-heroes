import assert from 'node:assert/strict'
import { DECK_SIZE, MAX_SAME_CARD, SP_DECK_SIZE, MAX_SAME_SP } from '../src/data/deckRules.js'
import cards from '../src/data/cards.js'
import events from '../src/data/eventCards.js'
import spCards from '../src/data/spCards.js'
import { STARTER_COLLECTION, STARTER_EVENT_CARDS } from '../src/data/starterPack.js'
import { starterDeck } from '../src/utils/starterDeck.js'
import { findDeckIssues } from '../src/utils/deckHealth.js'
import { deckChange, drawChoices, editingSlot, fillMainDeck } from '../src/utils/deckDraw.js'

const owned = Object.freeze(Object.fromEntries([...STARTER_COLLECTION, ...STARTER_EVENT_CARDS].map(id => [id, 1])))
const pool = [...cards, ...events]
const main = Object.freeze(starterDeck('free', owned).main)
const sp = Object.freeze(spCards.slice(0, SP_DECK_SIZE).map(c => c.id))
const saved = Object.freeze({ main, sp, savedAt: 100 })
const draft = Object.freeze({ main: main.slice(0, 21), sp })
const slots = [saved, null, { ...saved, savedAt: 200 }]
assert.equal(editingSlot(slots, [draft], 0), 0)
assert.equal(editingSlot(slots, [], null), 2)
assert.equal(editingSlot([null, null], [null, draft]), 1)
assert.equal(editingSlot([null, null], []), 0)

const standard = cards.find(c => c.id === 'platelet_guardian')
const event = events.find(c => c.id === 'event_immune_response')
const awakening = spCards[SP_DECK_SIZE]
const fresh = { ...event, isNew: true }
const results = Object.freeze([standard, fresh, { ...event, isNew: false }, awakening])
assert.deepEqual(drawChoices(results, owned), [fresh, standard])
assert.deepEqual(drawChoices([standard], owned), [standard], 'R-only draws also lead to the editor')
assert.deepEqual(drawChoices(results, { [awakening.id]: 1 }), [awakening])

for (const card of [standard, event, awakening]) {
  const ids = card.type === 'sp' ? sp : main
  const before = [...ids]
  assert.equal(deckChange(saved, card).kind, 'choose')
  assert.equal(deckChange(saved, card, ids.length).kind, 'choose')
  const next = deckChange(saved, card, 0)
  assert.equal(next.kind, 'swap')
  assert.equal(next.removed, before[0])
  assert.deepEqual(next.ids, [card.id, ...before.slice(1)])
  assert.deepEqual(ids, before)
  const updated = { ...saved, [card.type === 'sp' ? 'sp' : 'main']: next.ids }
  assert.equal(deckChange(updated, card, 0).kind, 'choose', 'Do not exchange a card with itself')
}
assert.equal(deckChange(saved, cards.find(c => c.id === 'ant_soldier')).max, MAX_SAME_CARD)
assert.equal(deckChange({ main, sp: Array(MAX_SAME_SP).fill(awakening.id) }, awakening).max, MAX_SAME_SP)
assert.deepEqual(deckChange({ main, sp: [] }, awakening).ids, [awakening.id])
const addition = deckChange(draft, standard)
assert.equal(addition.kind, 'add')
const filled = fillMainDeck(addition.ids, pool, owned)
assert.equal(filled.length, DECK_SIZE)
assert.deepEqual(filled.slice(0, addition.ids.length), addition.ids)
assert.equal(findDeckIssues({ main: filled, sp }), null)
assert.deepEqual(fillMainDeck([], pool, owned), main)
assert.deepEqual(fillMainDeck([], pool, { [standard.id]: 1 }), Array(MAX_SAME_CARD).fill(standard.id))
console.log('PASS draw to deck, slots, drafts, duplicates, main and SP replacement, owned-only fill')
