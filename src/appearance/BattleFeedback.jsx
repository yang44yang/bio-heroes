import React, { useCallback, useEffect, useRef, useState } from 'react'
import { boardCues, captureBoard, cueLabels } from './battleCues'
import './watercolor/feedback.css'

export function useBattleFeedback(battle, enabled) {
  const [visible, setVisible] = useState([])
  const serial = useRef(0)
  const timers = useRef(new Set())
  const previous = useRef(null)
  const show = useCallback((batch) => {
    if (!enabled || !batch.length) return
    const id = ++serial.current
    const newCues = batch.filter(c => Object.hasOwn(cueLabels, c.name)).map(c => ({ ...c, id }))
    setVisible(old => [...old, ...newCues])
    const timer = setTimeout(() => {
      timers.current.delete(timer)
      setVisible(old => old.filter(c => c.id !== id))
    }, 950)
    timers.current.add(timer)
  }, [enabled])
  useEffect(() => () => { for (const t of timers.current) clearTimeout(t) }, [])
  const events = battle.skillEvents
  useEffect(() => {
    const board = captureBoard(battle)
    const old = previous.current
    previous.current = { board, seen: events?.length || 0, turn: battle.turn }
    if (!old || battle.phase === 'mulligan' || battle.turn < old.turn || battle.remoteFeedback) return
    const fresh = events?.slice(old.seen > events.length ? 0 : old.seen) || []
    const cues = boardCues(old.board, board, fresh)
    show(cues)
    battle.publishFeedback?.(cues)
  }, [battle.playerField, battle.enemyField, battle.playerLeaderHp, battle.enemyLeaderHp, battle.playerLeaderShield, battle.enemyLeaderShield, battle.turn, battle.phase, events, show])
  return { visible, show }
}

export function SlotFeedback({ cues, side, slot, lang }) {
  const active = cues.filter(c => c.side === side && c.slot === slot)
  if (!active.length) return null
  return <div aria-hidden="true" className="slot-feedback">
    {active.map((cue, i) => <span key={cue.id+'-'+cue.name+'-'+i} data-cue={cue.name}>
      <i/><b>{cueLabels[cue.name][lang === 'en' ? 1 : 0]}</b>
    </span>)}
  </div>
}
