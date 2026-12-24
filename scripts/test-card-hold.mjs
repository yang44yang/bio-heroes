import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { bindCardHold } from '../src/components/cardHold.js'

const slot = new EventTarget()
const send = (type, extra) => slot.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), {
  pointerId: 7, isPrimary: true, button: 0, clientX: 10, clientY: 20, detail: 1, ...extra,
}))
let inspections = 0
let overIcon = false
const button = {
  parentElement: slot,
  contains: () => overIcon,
  click() {
    assert.ok(send('click', { detail: 0 }))
    inspections++
  },
}

// Drive the hold timer directly so the checks don't depend on machine speed.
const timers = new Set()
mock.method(globalThis, 'setTimeout', (callback, delay) => {
  assert.equal(delay, 500)
  timers.add(callback)
  return callback
})
mock.method(globalThis, 'clearTimeout', callback => timers.delete(callback))
const cleanup = bindCardHold(button)

send('pointerdown')
send('pointerup')
assert.ok(send('touchend'), 'short touch can generate a click')
assert.equal(timers.size, 0)
assert.ok(send('click'), 'short tap must reach the play or attack action')

send('pointerdown')
send('pointermove', { clientX: 14 })
assert.equal(timers.size, 1)
for (const timer of timers) timer()
assert.equal(inspections, 1)
send('pointerup')
assert.ok(!send('touchend'), 'release must not retarget the click to the new backdrop')
assert.ok(!send('click'), 'release after a hold must not also attack')
assert.ok(send('click', { detail: 0 }), 'keyboard remains available')

overIcon = true
send('pointerdown')
assert.equal(timers.size, 0)
send('pointerup')
assert.ok(send('click'), 'the visible button remains independently clickable')
overIcon = false

for (const type of ['pointermove', 'pointerleave', 'pointercancel']) {
  send('pointerdown')
  send(type, { clientX: 22 })
  assert.equal(timers.size, 0, type)
  send('pointerup')
  assert.ok(!send('click'), type)
}

send('pointerdown')
assert.equal(timers.size, 1)
cleanup()
send('pointerdown')
assert.equal(timers.size, 0, 'removed or replaced cards cannot open stale details')
assert.equal(inspections, 1)
mock.restoreAll()
