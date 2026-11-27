#!/usr/bin/env node
import assert from 'node:assert/strict'
import { claimGraduationReward, hasClaimedGraduationReward } from '../src/data/tutorialData.js'

const claimedKey = 'bio-heroes-tutorial-reward-claimed'
const store = new Map()
globalThis.localStorage = {
  getItem: key => store.get(key) ?? null,
  setItem: (key, value) => store.set(key, String(value)),
}

const credits = []
const creditCoins = amount => {
  assert.equal(store.get(claimedKey), '1', 'Persist the claim before issuing coins')
  credits.push(amount)
}
assert.equal(hasClaimedGraduationReward(), false)
for (let i = 0; i < 5; i++) claimGraduationReward(creditCoins)
assert.deepEqual(credits, [500, 900])
assert.equal(hasClaimedGraduationReward(), true)

// Existing saves use this same key, independently of tutorial completion.
store.clear()
store.set(claimedKey, '1')
claimGraduationReward(() => assert.fail('Already claimed reward paid out again'))
console.log('✅ test-tutorial-reward: first claim, repeated claims and existing saves')
