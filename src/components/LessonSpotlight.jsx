import React, { useId, useLayoutEffect, useRef, useState } from 'react'

// One mask for both boards. A hole never blocks taps, including details and the exit.
// Use local coordinates so the mask scrolls with the lesson. Overlapping holes stay clear.
export default function LessonSpotlight({ exchange }) {
  const id = useId()
  const svg = useRef(null)
  const previous = useRef()
  const [{ holes, line }, setGeometry] = useState({ holes: [], line: null })
  useLayoutEffect(() => {
    const board = svg.current.parentElement
    const targets = new Set()
    for (const node of board.querySelectorAll(
      '[data-tut-lit], [data-observe], [data-focus-lesson], [data-lesson-action], [data-ant-spot], .ant-reminder, .lesson-coach, .lesson-heading'
    )) {
      const target = node.matches('.ant-reminder') ? node : node.closest('[data-slot], [data-hand-card]') || node
      targets.add(target)
      const tab = target.querySelector('.lesson-action-tab, .ant-turn-badge, .lesson-card-state')
      if (tab) targets.add(tab)
    }
    // Slots stay mounted even when a unit was defeated by this hit.
    const [enemy, player] = exchange ? board.querySelectorAll('[data-field-area]') : []
    const from = player?.children[exchange?.replyTo]
    const to = enemy?.children[exchange?.slot]
    if (from && to) {
      targets.add(from)
      targets.add(to)
    }
    function measure() {
      const origin = svg.current.getBoundingClientRect()
      const next = Array.from(targets, target => {
        const r = target.getBoundingClientRect()
        const pad = target.hasAttribute('data-ant-spot') ? 5 : 3
        return [r.left - origin.left - pad, r.top - origin.top - pad, r.width + 2 * pad, r.height + 2 * pad].map(Math.round)
      })
      const line = from && to ? strikeLine(from.getBoundingClientRect(), to.getBoundingClientRect(), origin) : null
      const signature = JSON.stringify([next, line])
      if (previous.current !== signature) {
        previous.current = signature
        setGeometry({ holes: next, line })
      }
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(board)
    targets.forEach(el => observer.observe(el))
    return () => observer.disconnect()
  })
  return <svg className="lesson-spotlight" aria-hidden="true" ref={svg} width="100%" height="100%">
    <defs><mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
      <rect width="100%" height="100%" fill="white"/>
      {holes.map(([x, y, width, height], i) => <rect key={i} x={x} y={y} width={width} height={height} rx="7" fill="black"/>)}
    </mask></defs>
    <rect width="100%" height="100%" fill="#101f18" fillOpacity=".52" mask={'url(#' + id + ')'}/>
    {exchange && line && <g key={exchange.id} className="lesson-exchange" stroke="#fff8df" strokeWidth="2" strokeLinejoin="round"
      transform={`translate(${line.x} ${line.y}) rotate(${line.angle})`} style={{ '--travel': `${Math.max(0, line.length - 26)}px` }}>
      <g fill="#28704f"><path d="M0 -10h12v-5l10 8-10 8v-5H0Z"/></g>
      <g fill="#b3462e" transform={`translate(${line.length} 0) rotate(180)`}><path d="M0 -10h12v-5l10 8-10 8v-5H0Z"/></g>
    </g>}
  </svg>
}

// The two arrows travel between the actual cards, even on opposite ends of the board.
function strikeLine(a, b, origin) {
  const x = a.left + a.width / 2
  const y = a.top + a.height * .32
  const dx = b.left + b.width / 2 - x
  const dy = b.bottom - b.height * .32 - y
  return { x: x - origin.left, y: y - origin.top, length: Math.hypot(dx, dy), angle: Math.atan2(dy, dx) * 180 / Math.PI }
}
