import { useLayoutEffect, useRef } from 'react'

export function useDialogFocus(open, onEscape) {
  const panel = useRef(null)
  useLayoutEffect(() => {
    if (!open || !panel.current) return
    const opener = document.activeElement
    panel.current.focus({ preventScroll: true })
    return () => { if (opener?.isConnected) opener.focus({ preventScroll: true }) }
  }, [open])

  function onKeyDown(event) {
    if (event.key === 'Escape' && onEscape) {
      event.stopPropagation()
      onEscape()
    }
    if (event.key !== 'Tab') return
    const stops = [...panel.current.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),summary,[tabindex="0"]')]
      .filter(el => el.getClientRects().length)
    const first = stops[0], last = stops.at(-1)
    if (event.shiftKey && [panel.current, first].includes(document.activeElement)) {
      event.preventDefault()
      last?.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first?.focus()
    }
  }

  return { ref: panel, tabIndex: -1, role: 'dialog', 'aria-modal': true, onKeyDown }
}
