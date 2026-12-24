// Choosing a target must never use a die roll, consume a first strike or mutate a shield.
import assert from 'node:assert/strict'
import { previewAttack } from '../src/engine/attack.js'
import { skillRegistry } from '../src/engine/skillRegistry.js'

const unit = (uid, skill, props) => ({
  uid, name: uid, atk: 2000, currentHp: 1200, maxHp: 3000, faction: 'body',
  skills: skill ? [{ nameEn: skill }] : [], statuses: [], ...props,
})
const scene = (attack, defend) => ({
  playerField: [unit('ally'), null, unit('self', attack), null, null, null],
  enemyField: [null, unit('enemy', defend), unit('other'), null, null, null],
  enemyLeaderHp: 30000, enemyLeaderShield: 0,
})
let rolls = 0
let exercised = 0
const random = Math.random
const warn = console.warn
const warnings = []
try {
  // triggerSkills catches exceptions. Count calls even if the handler swallows an error.
  Math.random = () => { rolls++; return 0.1 }
  console.warn = (...args) => warnings.push(args.join(' '))
  for (const [key, skill] of Object.entries(skillRegistry)) {
    const timings = [skill.timing].flat()
    if (!timings.some(t => ['onAttack', 'onHit', 'onKill'].includes(t))) continue
    const sceneState = timings.includes('onHit') ? scene(null, key) : scene(key)
    sceneState.playerField[2].statuses = [{ type: 'shield', amount: 600 }]
    sceneState.enemyField[1].statuses = [{ type: 'shield', amount: 300 }]
    const before = structuredClone(sceneState)
    for (const slot of [1, -1, 1]) previewAttack(sceneState, 2, slot)
    assert.deepEqual(sceneState, before, key)
    assert.equal(rolls, 0, key)
    exercised++
  }
  assert(exercised > 30)
  const dodger = previewAttack(scene('Silent Dive', 'Pseudopod Morph'), 2, 1)
  assert.deepEqual(dodger.risks, ['dodge'])
  assert.equal(dodger.lethal, false)
  for (const [skill, warning] of [['Synaptic Relay','relay'], ['Behavior Override','confuse'], ['Mind Control','convert']]) {
    assert.deepEqual(previewAttack(scene(skill), 2, 1).risks, [warning])
  }
  const confused = scene()
  confused.playerField[2].statuses.push({ type: 'confused' })
  assert.deepEqual(previewAttack(confused, 2, 1), { redirected: true })
  const guarded = scene(null, 'Guard')
  assert.equal(previewAttack(guarded, 2, -1), null)
  assert.equal(previewAttack(guarded, 2, 2), null)
  guarded.playerField[2].skills = [{ nameEn: 'Precision Excision' }]
  assert.equal(previewAttack(guarded, 2, 2).lethal, true)
  guarded.scientistMode = { active: true }
  assert.equal(previewAttack(guarded, 2, -1).loss, 2400)
  assert.deepEqual(warnings, [])
  assert.equal(rolls, 0)
} finally {
  Math.random = random
  console.warn = warn
}
console.log('PASS attack preview across', exercised, 'skills without RNG or changes')
