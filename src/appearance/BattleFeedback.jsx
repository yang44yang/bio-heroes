import React, { useCallback, useEffect, useRef, useState } from 'react'
import { boardCues, captureBoard, cueLabels, visibleCues } from './battleCues'
import './watercolor/feedback.css'

export function useBattleFeedback(battle, enabled) {
  const [visible, setVisible] = useState([])
  const serial = useRef(0)
  const timers = useRef(new Set())
  const previous = useRef(null)
  const show = useCallback((batch) => {
    if (!enabled || !batch.length) return
    const id = ++serial.current
    const newCues = visibleCues(batch).map((c, index) => ({ ...c, id, renderKey: id + '-' + index }))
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
    {active.map(cue => <span key={cue.renderKey ?? cue.id+'-'+cue.name} data-cue={cue.name} data-faction={cue.shieldFaction}>
      {cue.shieldFaction ? <span className="field-shield-art shield-motion">
        <span className="shield-piece"><span className="shield-surface"/></span>
        <span className="shield-piece"><span className="shield-surface"/></span>
      </span> : <i/>}
      <b>{cueLabels[cue.name][lang === 'en' ? 1 : 0]}</b>
    </span>)}
  </div>
}
