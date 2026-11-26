// Exercise the production sweep: sparse slots, simultaneous casualties, chains,
// summons reusing a dead slot and re-running the sweep on a restored board.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initialBattleState, battleReducer } from '../src/engine/battleReducer.js'
import { settleFieldDeaths } from '../src/engine/deathSweep.js'
import { triggerSkills } from '../src/engine/skillTriggers.js'
import { SIDES, opp } from '../src/engine/sides.js'
import cards from '../src/data/cards.js'

function card(id, uid, hp = 0) {
  const model = cards.find(c => c.id === id)
  return { ...model, uid, statuses:[], currentHp:hp, maxHp:model.hp }
}
for (const side of SIDES) {
  const foe = opp(side)
  let board = structuredClone(initialBattleState)
  board[side].field[1] = card('stem_cell_morph','stem')
  board[side].field[3] = card('red_blood_cell','red')
  board[side].field[5] = card('common_cold_virus','virus')
  board[foe].field[2] = card('moss_pioneer','moss',100)
  const processed = new Set(), triggered = [], stage = []
  const send = action => { board = battleReducer(board,action) }
  function resolve({card: source, side: owner, state, discardPile, friendlySetter, enemySetter}) {
    triggered.push(source.uid)
    const friendlyField = state()[owner].field
    const events = triggerSkills('onDeath', { card:source, friendlyField, enemyField:state()[opp(owner)].field, discardPile })
    if (source.uid === 'stem') {
      assert.deepEqual(discardPile.map(c=>c.uid),['red','virus'])
      assert.equal(events[0].card.id,'red_blood_cell')
      assert.equal(events[0].slot,0)
      const summoned = events[0].card
      friendlySetter(field => field.map((c,i)=>i===1?summoned:c))
    }
    if (source.uid === 'virus') {
      assert.equal(events[0].targetUid,'moss')
      assert.equal(events[0].targetSlot,2)
      enemySetter(field => field.map(c=>c?.uid==='moss'?{...c,currentHp:0}:c))
      enemySetter(field => field.map((c,i)=>i===2?card('red_blood_cell','new',2500):c))
    }
  }
  const sweep = () => settleFieldDeaths(board,processed,send,resolve,c=>stage.push(c.uid))
  sweep()
  sweep()
  assert.deepEqual(triggered,['stem','red','virus','moss'])
  assert.deepEqual(stage,side==='player'?['moss']:['stem','red','virus'])
  assert.deepEqual(board[side].discard.map(c=>c.uid),['stem','red','virus'])
  assert.deepEqual(board[foe].discard.map(c=>c.uid),['moss'])
  assert.equal(board[side].field[1].id,'red_blood_cell')
  assert.equal(board[foe].field[2].uid,'new')
}

const hook = readFileSync(new URL('../src/hooks/useBattle.js',import.meta.url),'utf8')
assert.match(hook,/useEffect\(\(\) => \{\s*settleFieldDeaths\(battleStateRef\.current, processedDeathsRef\.current/)
assert.match(hook,/\}, \[playerField, enemyField\]\)/)
assert.equal((hook.match(/triggerSkills\('onDeath'/g)||[]).length,1)
assert.match(hook,/triggerSkills\('onKill'/)
console.log('死亡路由双侧复测通过')
