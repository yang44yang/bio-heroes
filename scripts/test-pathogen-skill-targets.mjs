import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import cards from '../src/data/cards.js'
import { MAX_FIELD_SLOTS } from '../src/data/deckRules.js'
import { triggerSkills } from '../src/engine/skillTriggers.js'

function unit(id, uid = id) {
  const card = cards.find(c => c.id === id)
  return { ...card, uid, currentHp: card.hp, maxHp: card.hp, statuses: [] }
}

const acid = unit('cavity_bacteria')
const red = unit('red_blood_cell')
const hit = defender => triggerSkills('onAttack', {
  target: defender ? 'card' : 'leader', attacker: acid, defender,
})
const [debuff] = hit(red)
assert.deepEqual([debuff.targetUid, debuff._side, debuff.stat, debuff.amount, debuff.turns],
  [red.uid, 'enemy', 'hp', -500, undefined])
for (const target of [unit('cheetah_sprinter'), unit('microscope_eye'), acid, null, { ...red, currentHp: 0 }]) {
  assert.deepEqual(hit(target), [])
}

const virus = unit('covid_invader')
const left = unit('red_blood_cell', 'left')
const right = unit('red_blood_cell', 'right')
const far = unit('red_blood_cell', 'far')
function spread(field, slot) {
  return triggerSkills('onKill', { attacker: virus, defender: field[slot], defSlot: slot, enemyField: field })
    .map(e => [e.targetSlot, e.targetUid, e.damage])
}
assert.deepEqual(spread([null, left, acid, right, null, far], 2), [[1, 'left', 1500], [3, 'right', 1500]])
assert.deepEqual(spread([acid, right, null, null, null, far], 0), [[1, 'right', 1500]])
assert.deepEqual(spread([left, null, acid, null, far, null], 2), [])
assert.deepEqual(spread([null, left, acid, { ...right, currentHp: 0 }], 2), [[1, 'left', 1500]])
assert.deepEqual(triggerSkills('onAttack', { attacker: virus, defender: acid, target: 'card' }), [])

const parent = unit('ecoli_thug')
const field = Array(MAX_FIELD_SLOTS).fill(red)
field[2] = parent
const withGap = field.with(1, null)
function endTurn(raw, roll) {
  const saved = Math.random
  try {
    Math.random = () => roll
    return triggerSkills('onTurnEnd', {
      friendlyField: raw.filter(c => c && c.currentHp > 0), friendlyFieldRaw: raw,
    })
  } finally {
    Math.random = saved
  }
}
const [spawn] = endTurn(withGap, 0.4999)
assert.deepEqual([spawn.type, spawn.slot, spawn.card.atk, spawn.card.currentHp, spawn.card.maxHp, spawn.card.skills],
  ['SUMMON_CARD', 1, 1000, 500, 500, []])
assert.deepEqual(withGap[1], null)
assert.deepEqual(endTurn(withGap, 0.5), [])
assert.deepEqual(endTurn(field, 0.25), [])
assert.deepEqual(endTurn(withGap.with(2, { ...parent, currentHp: 0 }), 0.25), [])

// 回归覆盖实际调用点。只测注册表会漏掉真实战斗上下文丢失槽位的故障。
const hook = readFileSync(new URL('../src/hooks/useBattle.js', import.meta.url), 'utf8')
const killContext = hook.match(/triggerSkills\('onKill', \{([\s\S]*?)\n\s*\}\)/)?.[1] ?? ''
assert.match(killContext, /\bdefSlot\b/)
assert.match(killContext, /enemyField:\s*battleStateRef\.current\[oppSide\]\.field,/)
assert.match(hook, /handlePostAttackSkills\(atkCard, defCard, atkDmg, defKilled, side, defSlot\)/)
console.log('酸蚀阵营、击杀相邻槽与回合末分裂通过')
