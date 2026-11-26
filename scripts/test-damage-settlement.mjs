import assert from 'node:assert/strict'
import { applyCardDamage, damageTargetSlot } from '../src/utils/damage.js'
import { settleCombatHit } from '../src/engine/combat.js'
import { processStatuses } from '../src/engine/statusEffects.js'
import { getStageRule } from '../src/engine/stageRules.js'
import { getBossMechanic } from '../src/engine/bossMechanics.js'
import environments from '../src/data/events.js'

const shield = amount => ({ type: 'shield', amount })
const save = { type: 'herd_immunity', uses: 1 }
const unit = (statuses = []) => ({ uid: 'unit', faction: 'nature', currentHp: 500, statuses })
const cells = [null, {uid:'other'}, null, unit()]
assert.equal(damageTargetSlot(cells, {targetUid:'unit',targetSlot:1}), 3)
assert.equal(damageTargetSlot(cells, {targetUid:'gone',targetSlot:1}), -1)
assert.equal(damageTargetSlot(cells, {targetSlot:3}), 3)

const protectedCard = unit([shield(500), shield(2000), save])
const original = structuredClone(protectedCard)
const blocked = settleCombatHit(protectedCard, 2500)
assert.deepEqual([blocked.card.currentHp, blocked.absorbed, blocked.saved], [500,2500,false])
const saved = settleCombatHit(blocked.card, 500)
assert.deepEqual([saved.card.currentHp,saved.actualDamage,saved.saved], [1,499,true])
assert.equal(settleCombatHit(saved.card, 1).card.currentHp, 0)
assert.deepEqual(protectedCard, original)
const pierced = settleCombatHit(protectedCard, 5000, true)
assert.deepEqual([pierced.card.currentHp,pierced.card.statuses], [1,[shield(500),shield(2000)]])
assert.equal(applyCardDamage(unit([save]), 0).statuses.length, 1)
assert.equal(applyCardDamage({...unit([save]),currentHp:0}, 500).currentHp, 0)

// Multiple poison ticks in one phase must see the remaining charge regardless of status order.
const poison = {type:'poison',turnsLeft:1,damage:500}
for (const statuses of [[save,poison,poison], [poison,poison,save]]) {
  const card = unit(statuses)
  const ticks = processStatuses(card)
  assert.deepEqual(ticks.map(t => t.lethal), [false,true])
  assert.deepEqual([card.currentHp,card.statuses], [0,[]])
}

const wildfire = environments.find(e => e.id === 'wildfire')
for (const protectedUnit of [false,true]) {
  const testUnit = () => unit(protectedUnit ? [save] : [])
  const finalHp = protectedUnit ? 1 : 0
  assert.equal(wildfire.apply([testUnit()],[]).playerField[0].currentHp, finalHp)
  assert.equal(wildfire.apply([{...testUnit(),faction:'body'}],[]).playerField[0].currentHp, 500)
  for (const rule of [getStageRule('mosquito_swarm'), getBossMechanic('whale_boss')]) {
    let field = [null, testUnit()]
    const run = turn => rule.onTurnStart({turn,playerField:field,setPlayerField:update => { field = update(field) },addLog() {}})
    run(2)
    assert.equal(field[1].currentHp, 500)
    run(3)
    assert.deepEqual([field[1].currentHp,field[1].statuses], [finalHp,[]])
  }
}
