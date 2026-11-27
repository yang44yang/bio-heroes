import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { rollGoldCards } from '../src/hooks/useGacha.js'

// A rarity roll is followed by a card index. Hard pity skips the rarity roll.
function draw(count, pity, rolls) {
  const random = mock.method(Math, 'random', () => {
    assert(rolls.length, 'Unexpected extra roll')
    return rolls.shift()
  })
  try {
    const result = rollGoldCards(count, pity)
    assert.equal(rolls.length, 0)
    return { slots: result.pulled.map(card => card._gachaSlot), pity: result.newPityCounter }
  } finally {
    random.mock.restore()
  }
}

const nineR = Array(9).fill('R')
const firstNineRolls = () => Array(18).fill(0.99)
for (const [roll, lastSlot, counter] of [[0.99, 'SR', 10], [0.15, 'SR', 10], [0.05, 'SSR', 0], [0.01, 'SP', 0]]) {
  assert.deepEqual(draw(10, 0, [...firstNineRolls(), roll, 0]), { slots: [...nineR, lastSlot], pity: counter })
}
assert.deepEqual(draw(10, 40, [...firstNineRolls(), 0]), { slots: [...nineR, 'SSR'], pity: 0 })
assert.deepEqual(draw(10, 49, [0, ...firstNineRolls()]), { slots: ['SSR', ...nineR], pity: 9 })
assert.deepEqual(draw(1, 50, [0]), { slots: ['SSR'], pity: 0 }) // Save left overdue by the old ten-pull.
assert.deepEqual(draw(1, 0, [0.99, 0]), { slots: ['R'], pity: 1 })
console.log('Passed gold single/ten-pull floors, natural SSR/SP, hard pity and overdue saves.')
