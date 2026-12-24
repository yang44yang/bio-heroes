import React, { useId, useLayoutEffect, useRef, useState } from 'react'

// One mask for both boards. A hole never blocks taps, including details and the exit.
// Use local coordinates so the mask scrolls with the lesson. Overlapping holes stay clear.
export default function LessonSpotlight() {
  const id = useId()
  const svg = useRef(null)
  const previous = useRef()
  const [holes, setHoles] = useState([])
  useLayoutEffect(() => {
    const board = svg.current.parentElement
    const targets = new Set()
    for (const node of board.querySelectorAll(
      '[data-tut-lit], [data-observe], [data-focus-lesson], [data-lesson-action], [data-ant-spot], .ant-reminder, .lesson-coach, .lesson-heading'
    )) {
      const target = node.matches('.ant-reminder') ? node : node.closest('[data-slot], [data-hand-card]') || node
      targets.add(target)
      const tab = target.querySelector('.lesson-action-tab, .ant-turn-badge')
      if (tab) targets.add(tab)
    }
    function measure() {
      const origin = svg.current.getBoundingClientRect()
      const next = Array.from(targets, target => {
        const r = target.getBoundingClientRect()
        const pad = target.hasAttribute('data-ant-spot') ? 5 : 3
        return [r.left - origin.left - pad, r.top - origin.top - pad, r.width + 2 * pad, r.height + 2 * pad].map(Math.round)
      })
      const signature = JSON.stringify(next)
      if (previous.current !== signature) {
        previous.current = signature
        setHoles(next)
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
  </svg>
}
