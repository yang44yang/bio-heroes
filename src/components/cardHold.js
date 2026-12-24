// React 19 ref callback. The face and ⓘ are sibling controls in a single slot.
// Capture only the click that would play a card after a long press or drag.
export function bindCardHold(button) {
  const slot = button.parentElement
  const listeners = new AbortController()
  const { signal } = listeners
  let press = null
  let suppressClick = false

  function finish(cancelClick) {
    if (!press) return
    clearTimeout(press.timer)
    press = null
    suppressClick = cancelClick
  }

  slot.addEventListener('pointerdown', event => {
    if (press) return finish(true)
    suppressClick = false
    if (event.button !== 0 || !event.isPrimary || button.contains(event.target)) return
    const { pointerId, clientX, clientY } = event
    const timer = setTimeout(() => {
      finish(true)
      button.click()
    }, 500)
    press = { pointerId, clientX, clientY, timer }
  }, { signal })
  slot.addEventListener('pointermove', event => {
    if (press?.pointerId !== event.pointerId) return
    if (Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) > 9) finish(true)
  }, { signal })
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
    slot.addEventListener(type, event => {
      if (press?.pointerId === event.pointerId) finish(type !== 'pointerup')
    }, { signal })
  }
  slot.addEventListener('contextmenu', event => {
    if (press || suppressClick) event.preventDefault()
  }, { signal })
  // Touch browsers may aim the synthetic click at the newly opened backdrop
  // instead of the original slot. Cancel that click at the end of the touch.
  slot.addEventListener('touchend', event => {
    if (suppressClick && event.cancelable) event.preventDefault()
  }, { signal, passive: false })
  slot.addEventListener('click', event => {
    // Keyboard activation and the explicit button.click() above have detail 0.
    if (!suppressClick || event.detail === 0) return
    event.stopPropagation()
    event.preventDefault()
  }, { signal, capture: true })

  return () => {
    finish(false)
    listeners.abort()
  }
}
