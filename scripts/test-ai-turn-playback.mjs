import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { createTurnClock, playEnemyAttack } from '../src/hooks/aiTurnPlayback.js'

// Drive each timeout deterministically, including simultaneous taps and exit.
const timers = new Map()
mock.method(globalThis, 'setTimeout', (callback, ms) => {
  timers.set(callback, ms)
  return callback
})
mock.method(globalThis, 'clearTimeout', callback => timers.delete(callback))
async function tick(expectedMs) {
  assert.equal(timers.size, 1)
  const [[callback, ms]] = timers
  assert.equal(ms, expectedMs)
  timers.delete(callback)
  callback()
  await Promise.resolve()
}

const attacker = { name: '蛀牙菌', currentHp: 1500 }
const defender = { name: '胃', currentHp: 2000 }
const hit = {
  atkActualDmg: 3000, defActualDmg: 2400, atkHpChange: -1500, defHpChange: -2000, atkKilled: true, defKilled: true,
  atkFactionBonus: true, defFactionBonus: true,
}
function begin(outcome = hit, aim = {}) {
  const state = { active: true, attacks: 0, frames: [], sounds: [] }
  const clock = createTurnClock(() => state.active)
  state.clock = clock
  state.done = playEnemyAttack({
    clock,
    aim: { from: 2, to: 4, attacker, defender, ...aim },
    attack: () => { state.attacks++; return outcome },
    show: frame => state.frames.push(frame),
    playSound: sound => state.sounds.push(sound),
  })
  return state
}

{
  const s = begin()
  assert.equal(s.frames[0].phase, 'aim')
  assert.equal(s.attacks, 0)
  await tick(500)
  assert.equal(s.frames[1].phase, 'hit')
  assert.equal(s.attacks, 1)
  assert.equal(s.frames[1].targetChange, -2000)
  assert.equal(s.frames[1].actorChange, -1500)
  await tick(450)
  const result = s.frames[2]
  assert.ok(result.phase === 'result' && result.down && result.attackerDown)
  assert.ok(result.attackBonus && result.returnBonus)
  assert.deepEqual(s.sounds, ['attack', 'cardKill'])
  await tick(850)
  assert.equal(await s.done, hit)
  assert.equal(s.attacks, 1)
}
{
  const s = begin({ atkActualDmg: 300, defActualDmg: 0, atkHpChange: 200, defHpChange: 0 })
  s.clock.speedUp()
  s.clock.speedUp()
  await tick(0)
  assert.equal(s.frames[1].targetChange, 0)
  assert.equal(s.frames[1].actorChange, 200, 'healing more than return damage shows a net gain')
  s.clock.speedUp()
  await tick(150)
  await tick(284)
  await s.done
  assert.equal(s.attacks, 1)
  assert.equal(timers.size, 0)
}
for (const phase of ['aim', 'hit', 'result']) {
  const s = begin()
  if (phase !== 'aim') await tick(500)
  if (phase === 'result') await tick(450)
  s.clock.speedUp()
  s.clock.cancel()
  s.clock.cancel()
  await assert.rejects(s.done, err => err === s.clock.stopped)
  assert.equal(s.frames.at(-1).phase, phase)
  assert.equal(s.attacks, phase === 'aim' ? 0 : 1)
  assert.equal(timers.size, 0)
}
{
  const s = begin()
  s.clock.pause(true) // exit confirmation
  assert.equal(timers.size, 0)
  assert.equal(s.attacks, 0)
  s.clock.pause(false)
  await tick(500)
  s.clock.pause(true)
  assert.equal(timers.size, 0)
  s.clock.pause(false)
  await tick(450)
  await tick(850)
  await s.done
  assert.equal(s.attacks, 1)
}
{
  const s = begin()
  s.clock.pause(true)
  s.clock.cancel()
  await assert.rejects(s.done, err => err === s.clock.stopped)
  assert.equal(timers.size, 0)
  assert.equal(s.attacks, 0)
}
{
  const s = begin()
  s.active = false // e.g. an unrelated effect ended the battle
  await tick(500)
  await assert.rejects(s.done, err => err === s.clock.stopped)
  assert.equal(s.attacks, 0)
}
{
  const s = begin({ leaderHit: true, defActualDmg: 250, gameOver: true },
    { defender: null, to: -1, leaderHp: 250 })
  await tick(500)
  assert.ok((await s.done).gameOver)
  assert.equal(s.frames.at(-1).phase, 'result')
  assert.ok(s.frames.at(-1).down)
  assert.equal(s.frames.at(-1).targetChange, -250)
  assert.deepEqual(s.sounds, ['leaderHit'])
  assert.equal(timers.size, 0)
}
{
  const ally = { name: '蚂蚁', currentHp: 1000 }
  const s = begin({ confusedHit: true, targetSlot: 0, defHpChange: -1000, friendlyKilled: true },
    { confused: true, allies: [ally] })
  await tick(500)
  assert.equal(s.frames[1].defender, ally)
  assert.equal(s.frames[1].to, 0)
  assert.equal(s.frames[1].targetChange, -1000)
  await tick(450)
  await tick(850)
  await s.done
}
{
  const s = begin(null)
  await tick(500)
  await s.done
  assert.equal(s.frames.at(-1), null)
  assert.equal(timers.size, 0)
}
mock.restoreAll()
