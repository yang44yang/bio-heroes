// Death skills choose from the board left by the preceding skill. Capture a
// casualty immediately, since a later summon can occupy its slot in this batch.
import { battleReducer } from './battleReducer.js'
import { SIDES, opp } from './sides.js'

export function settleFieldDeaths(initial, processed, dispatch, onDeath, onEnemyDeath) {
  let state = initial
  const batches = []
  function collect() {
    for (const side of SIDES) {
      const cards = state[side].field.filter(c => c && c.currentHp <= 0 && !processed.has(c.uid))
      if (!cards.length) continue
      for (const card of cards) processed.add(card.uid)
      batches.push({ side, cards })
    }
  }
  function send(action) {
    state = battleReducer(state, action)
    dispatch(action)
    if (action.type === 'FIELD_UPDATE') collect()
  }
  const fieldSetter = side => value => send({ type: 'FIELD_UPDATE', side, value })
  collect()
  for (const { side, cards } of batches) {
    for (const card of cards) {
      const discardPile = [...state[side].discard, ...cards.filter(c => c.uid !== card.uid)]
      onDeath({ card, side, discardPile, state: () => state, send,
        friendlySetter: fieldSetter(side), enemySetter: fieldSetter(opp(side)) })
    }
    send({ type: 'DISCARD_ADD', side, cards })
    const deadUids = new Set(cards.map(c => c.uid))
    fieldSetter(side)(field => field.map(c => deadUids.has(c?.uid) ? null : c))
    if (side === 'enemy' && onEnemyDeath) {
      for (const card of cards) onEnemyDeath(card, state.enemy.field, fieldSetter(side))
    }
  }
}
