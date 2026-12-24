import assert from 'node:assert/strict'
import events, { tickEnvironmentDebuffs } from '../src/data/events.js'
import { battleReducer, initialBattleState } from '../src/engine/battleReducer.js'
import { removeNegativeStatuses } from '../src/engine/statusEffects.js'
import { describeStatus } from '../src/utils/statusDescriptor.js'

const byId = id => events.find(event => event.id === id)
const habitat = byId('habitat_destruction')
const warming = byId('global_warming')
const storm = byId('storm')
const card = (atk, faction = 'body', currentHp = 1500) => ({
  name: '样本' + atk, atk, currentHp, maxHp: 1500, faction, statuses: [],
})

for (const [before, habitatAtk, warmAtk, stormAtk] of [
  [500, 500, 400, 450],
  [1000, 500, 800, 900],
  [1500, 1000, 1200, 1350],
  [3000, 2500, 2400, 2700],
  [425, 425, 340, 382],
  [777, 500, 622, 699],
]) {
  for (const [event, faction, after] of [
    [habitat, 'body', habitatAtk], [warming, 'nature', warmAtk], [storm, 'pathogen', stormAtk],
  ]) {
    const field = [null, card(before, faction), card(5000, faction, 0)]
    const snapshot = structuredClone(field)
    const preview = event.preview(field, [])
    const result = event.apply(field, [])
    assert.deepEqual(field, snapshot)
    assert.equal(result.playerField[1].atk, after)
    assert.deepEqual(result.changes, preview)
    assert.deepEqual(preview.map(c => [c.side, c.slot, c.before, c.after]),
      before === after ? [] : [['player', 1, before, after]])
    assert.deepEqual(result.affected, before === after ? [] : [field[1].name])
    let settled = result.playerField
    if (event === habitat) {
      assert.equal(tickEnvironmentDebuffs(settled)[1].atk, after)
    } else {
      for (let left = event.duration; left > 0; left--) {
        assert.equal(settled[1].atk, after)
        assert.equal(settled[1].statuses[0].turnsLeft, left)
        settled = tickEnvironmentDebuffs(settled)
      }
      assert.deepEqual(settled, snapshot)
      assert.equal(tickEnvironmentDebuffs(settled), settled)
    }
  }
}

// Highest current health, first slot on ties, independently for each side.
// A target already at 500 does not transfer the penalty to another card.
const player = [card(3000, 'body', 1000), card(500)]
const enemy = [null, card(1500), card(3000)]
const result = habitat.apply(player, enemy)
assert.deepEqual(result.playerField, player)
assert.deepEqual(result.enemyField.map(c => c?.atk), [undefined, 1000, 3000])
assert.deepEqual(result.changes.map(c => [c.side, c.slot]), [['enemy', 1]])
assert.deepEqual(warming.preview([card(1500)], [card(0, 'nature')]), [])
assert.deepEqual(storm.preview([card(1500, 'nature')], [card(0)]), [])
assert.equal(byId('gene_mutation').preview, undefined)
for (const id of ['spring', 'symbiosis']) {
  assert.deepEqual(byId(id).apply([card(500), card(1000, 'nature')], []).affected, [])
}

// Cleansing refunds only the real loss, exactly once, preserving later buffs.
const cleansed = warming.apply([card(500, 'nature')], []).playerField
cleansed[0].atk += 200
assert.deepEqual(removeNegativeStatuses(cleansed[0], 'all_negative'), ['event_debuff'])
assert.equal(tickEnvironmentDebuffs(cleansed)[0].atk, 700)

// FIELD_UPDATE reprojects auras. Even with multiple hunters, the visible
// numbers in the dialog must match both the applied attack and its expiry.
const update = (state, side, value) => battleReducer(state, { type: 'FIELD_UPDATE', side, value })
for (const count of [1, 2]) {
  const hunters = Array.from({ length: count }, () => ({
    ...card(1000, 'pathogen'), skills: [{ nameEn: 'Immune Collapse' }],
  }))
  const state = update(update(initialBattleState, 'enemy', hunters), 'player', [card(1003)])
  const before = state.player.field[0].atk
  for (const event of [storm, habitat]) {
    const effect = event.apply(state.player.field, hunters)
    const applied = update(state, 'player', effect.playerField)
    const after = applied.player.field[0].atk
    assert.equal(effect.changes[0].after, after)
    assert.equal(after, event === storm ? before - Math.round(before / 10) : 500)
    if (event === storm) {
      const target = applied.player.field[0]
      assert.ok(describeStatus(target.statuses[0], target).detail.includes(`-${before - after}`))
      const restored = update(applied, 'player', tickEnvironmentDebuffs)
      assert.deepEqual(restored.player.field, state.player.field)
      assert.equal(update(restored, 'enemy', []).player.field[0].atk, 1003)
    }
  }
}
console.log('PASS environment attack values, preview, immunity, expiry, cleanse and aura stacking')
