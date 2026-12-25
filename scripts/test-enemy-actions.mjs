// Mount the real hook and use the committed board to check every event cue.
import assert from 'node:assert/strict'
import React from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { useBattle } from '../src/hooks/useBattle.js'
import { initialBattleState } from '../src/engine/battleReducer.js'
import { eventStep, poisonSteps } from '../src/hooks/enemyActions.js'
import { enemyActionText } from '../src/components/enemyActionText.js'
import cards from '../src/data/cards.js'
import events from '../src/data/eventCards.js'
import spCards from '../src/data/spCards.js'

const document = { nodeType: 9, addEventListener() {} }
globalThis.window = document.defaultView = { document, HTMLIFrameElement: class {} }
const root = createRoot({ nodeType: 1, tagName: 'DIV', ownerDocument: document, addEventListener() {} })
let battle
function Probe({ remoteEnemy }) {
  battle = useBattle({ remoteEnemy })
  return null
}
const unit = (id, uid, hp, statuses = []) => {
  const card = cards.find(c => c.id === id)
  return { ...card, uid, skills: [], maxHp: card.hp, currentHp: hp ?? card.hp, statuses }
}
function setup({ empty = false, remoteEnemy = false, poison = false, enemySpDeck = [] } = {}) {
  flushSync(() => root.render(React.createElement(Probe, { key: String(remoteEnemy), remoteEnemy })))
  const state = structuredClone(initialBattleState)
  state.turn = enemySpDeck.length ? 6 : 1
  state.activeSide = 'enemy'
  state.player.phase = 'ended'
  Object.assign(state.enemy, { phase: 'main', energy: 8 })
  if (!empty) {
    const layer = { type: 'poison', damage: 500, turnsLeft: 2 }
    state.player.field[0] = unit('ant_soldier', 'one')
    state.player.field[3] = unit('ant_soldier', 'two', 300, poison ? [layer, layer] : [])
    state.enemy.field[0] = unit('cavity_bacteria', 'bug', 1200)
    state.enemy.field[1] = unit('red_blood_cell', 'red')
    state.enemy.field[2] = unit('ant_soldier', 'ant', 1000, poison ? [layer] : [])
    state.enemy.discard = [unit('ant_soldier', 'discard-a'), unit('red_blood_cell', 'discard-b')]
  }
  flushSync(() => battle.hydrateEngine({ battleState: state, enemySpDeck }))
}

const infection = events.find(c => c.effectTarget === 'one_enemy_poison')
const random = Math.random
let rolls = 0
try {
  Math.random = () => { rolls++; return 0.99 }
  for (const empty of [false, true]) for (const card of events) {
    setup({ empty })
    const before = battle.battleState
    const hand = []
    const opts = {
      drawCards: n => { if (!empty && n) hand.push('secret card'); return hand },
      addToHand: c => hand.push(c),
    }
    let result
    flushSync(() => { result = battle.playEventCard(card, opts, 'enemy') })
    assert(result.ok, card.id)
    const usedRolls = rolls
    const step = eventStep(card, result.effect, before, battle.battleState, hand.length)
    const [title, text] = enemyActionText(step, 'zh')
    assert(title.includes(card.name), card.id)
    assert(text)
    for (const lang of ['zh', 'en']) {
      assert.doesNotMatch(enemyActionText(step, lang).join(' '), /undefined|NaN|secret card/)
    }
    assert.equal(rolls, usedRolls, 'feedback must not roll a second target')
    if (card === infection) {
      assert.deepEqual(step.slots, empty ? [] : [3])
      if (empty) assert.match(text, /没有合适的目标/)
      else {
        assert.equal(step.target.uid, 'two')
        assert.equal(battle.playerField[3].statuses[0].damage, 500)
        assert.match(text, /蚂蚁中毒.*500.*2/)
      }
    }
    if (empty) continue
    if (card.effectTarget === 'one_ally_heal') assert.equal(step.heal, 300, 'healing is capped')
    if (card.effectTarget === 'all_enemy_damage') assert.deepEqual([step.loss, step.down], [1300, 2])
    if (card.effectType === 'draw') assert.equal(step.drawn, 1)
    if (card.effectTarget === 'one_ally_pathogen_mutate') {
      assert.deepEqual([step.atk, step.hp], [battle.enemyField[0].atk, battle.enemyField[0].currentHp])
    }
  }
  setup({ enemySpDeck: [{ ...spCards.find(c => c.id === 'sp_trex'), uid: 'dino' }] })
  let burst
  flushSync(() => { burst = battle.playEventCard(events.find(c => c.id === 'event_food_chain_burst'), {}, 'enemy') })
  const summon = burst.effect.summon
  assert.equal(summon.slot, 3)
  assert.equal(summon.card.uid, battle.enemyField[3].uid)
  setup({ poison: true })
  flushSync(() => battle.startPlayerTurn())
  const foeTicks = poisonSteps(battle.skillEvents, 'enemy', 1)
  assert.deepEqual(foeTicks.map(t => [t.target.uid, t.loss, t.hp, t.down]), [['ant', 500, 500, false]])
  assert.equal(poisonSteps(battle.skillEvents, 'player', 1).length, 0)
  flushSync(() => battle.endMainPhase())
  flushSync(() => battle.endBattlePhase())
  const ourTicks = poisonSteps(battle.skillEvents, 'player', 2)
  assert.deepEqual(ourTicks.map(t => [t.target.uid, t.loss, t.hp, t.down]), [['two', 300, 0, true]])
  assert.match(enemyActionText(ourTicks[0], 'zh')[1], /300.*倒下/)
  assert.equal(battle.skillEvents.filter(e => e.type === 'POISON_TICK' && e.lethal).length, 1)
  setup({ remoteEnemy: true })
  let peerResult
  flushSync(() => { peerResult = battle.playEventCard(infection, {}, 'enemy') })
  assert.deepEqual(Object.keys(peerResult).sort(), ['ok', 'spCandidates'])
} finally {
  Math.random = random
  root.unmount()
}
