import assert from 'node:assert/strict'
import { applyFieldAura, scaleBattleStats, withoutFieldAura } from '../src/engine/fieldAuras.js'
import { processStatuses } from '../src/engine/statusEffects.js'
import { damageAfterArmor } from '../src/utils/damage.js'
import { captureBoard, boardCues } from '../src/appearance/battleCues.js'

const hunters = (card, count) => applyFieldAura(card, { hunters: count, masks: 0 })
const stats = card => [card.atk, card.currentHp, card.maxHp]
const base = { faction: 'body', atk: 2000, currentHp: 8000, maxHp: 10000 }
const one = hunters(base, 1)
const injured = hunters({ ...one, currentHp: one.currentHp - 2000 }, 1)
const two = hunters(injured, 2)
assert.deepEqual(stats(two), [1280, 3520, 6400])
assert.deepEqual(stats(hunters(two, 1)), stats(injured))
assert.equal(hunters(injured, 1), injured)
assert.deepEqual(stats(withoutFieldAura(two)), [2000, 6000, 10000])
assert.equal(withoutFieldAura({ ...two, currentHp: 0 }).currentHp, 0)

// After damage under two hunters, Core of Life halves the visible wound and each
// layer's recoverable HP. A permanent penalty must never heal a wounded unit.
const deeplyWounded = hunters({ ...two, currentHp: 21 }, 2)
const halved = scaleBattleStats(deeplyWounded, 0.5)
assert.deepEqual(stats(halved), [640, 10, 3200])
assert.deepEqual(stats(hunters(halved, 1)), [800, 450, 4000])
assert.deepEqual(stats(withoutFieldAura(halved)), [1000, 1250, 5000])

const healed = hunters({ ...injured, currentHp: 4800 }, 1)
assert.equal(withoutFieldAura(healed).currentHp, 6400)
const fullyHealed = hunters({ ...two, currentHp: two.maxHp }, 2)
assert.equal(withoutFieldAura(fullyHealed).currentHp, base.maxHp)
const grown = hunters({ ...injured, currentHp: 5400, maxHp: 9000 }, 1)
assert.deepEqual(stats(grown), [1600, 5200, 8800])
assert.deepEqual(stats(withoutFieldAura(grown)), [2000, 7000, 11000])
const odd = { ...base, atk: 3, currentHp: 1, maxHp: 11 }
assert.deepEqual(stats(hunters(odd, 2)), [1, 1, 6])
assert.deepEqual(withoutFieldAura(hunters(odd, 2)), odd)

// A temporary boost can expire while a mask has already pushed the displayed ATK to zero.
const masked = applyFieldAura({ ...base, faction: 'pathogen', atk: 499,
  statuses: [{ type: 'atk_boost', amount: 200, turnsLeft: 1 }] }, { masks: 1, hunters: 0 })
assert.equal(masked.atk, 0)
processStatuses(masked)
assert.equal(applyFieldAura(masked, { masks: 1, hunters: 0 }).atk, 0)
assert.equal(withoutFieldAura(masked).atk, 299)
assert.equal(damageAfterArmor({ skills: [{ nameEn: 'Calcified Armor' }] }, 1001), 700)
assert.equal(damageAfterArmor({}, 1001), 1001)

// A wire snapshot omits private offsets. An aura stat change still displays
// as weakening/restoration, even when the target already has zero ATK.
const board = (unit, source) => captureBoard({ playerField: [{ ...unit, atk: 0, uid: 'target' }],
  enemyField: [source], playerLeaderHp: 30000, enemyLeaderHp: 30000 })
const original = board(base, null)
const publicView = board({ ...one, fieldAura: undefined }, { uid: 'hunter', currentHp: 4000, skills: [{ nameEn: 'Immune Collapse' }] })
assert.deepEqual(boardCues(original, publicView, []).map(c => c.name), ['weaken'])
assert.deepEqual(boardCues(publicView, original, []).map(c => c.name), ['buff'])
