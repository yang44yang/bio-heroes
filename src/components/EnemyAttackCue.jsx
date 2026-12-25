import React, { useLayoutEffect, useRef } from 'react'
import { useLanguage } from '../i18n/LanguageContext'
import { enemyActionText } from './enemyActionText.js'
import './enemy-attack.css'

export function EnemyAttackText({ step }) {
  const { lang, cardName } = useLanguage()
  if (step.kind) {
    const [title, detail] = enemyActionText(step, lang)
    return <><strong>{title}</strong>{detail && <span className="enemy-hp-change">{detail}</span>}</>
  }
  const en = lang === 'en'
  const shortName = card => cardName(card).replace(/^SP[·:]\s*/, '').split(/[·:]/)[0].trim()
  const actor = shortName(step.attacker)
  const target = step.defender ? shortName(step.defender) : (en ? 'your leader' : '我方队长')
  const aiming = step.phase === 'aim'
  const result = step.phase === 'result'
  if (aiming && step.confused) return <strong>
    {en ? `${actor} is confused and will hit an ally!` : `${actor}混乱了，要打自己的队友！`}
  </strong>

  const bonus = step.attackBonus && step.returnBonus ? (en ? 'Both boosted' : '双方克制')
    : step.attackBonus ? (en ? 'Attack bonus' : '攻击克制')
      : step.returnBonus && (en ? 'Counter bonus' : '反击克制')
  const hpChange = (name, amount, down) => (
    <span>{name} {amount < 0 ? `−${-amount}` : amount > 0 ? `+${amount}` : (en ? 'HP unchanged' : '生命不变')}
      {result && down && <b>{en ? ' KO' : ' 被击倒'}</b>}
    </span>
  )
  return <>
    <strong>
      {step.confused && (en ? 'Confused · ' : '混乱 · ')}
      {en ? `${actor} ${aiming ? 'targets' : 'attacks'} ${target}` : `${actor}${aiming ? '准备攻击' : '攻击'}${target}`}
      {result && bonus && ` · ${bonus}`}
    </strong>
    {!aiming && <span className="enemy-hp-change">
      {hpChange(target, step.targetChange, step.down)}
      {step.defender && !step.confused && hpChange(actor, step.actorChange, step.attackerDown)}
    </span>}
  </>
}

export default function EnemyAttackCue({ step, speedUp, fast }) {
  const { lang } = useLanguage()
  const bar = useRef(null)
  // The watercolor board can scroll. Bring both rows back from the hand
  // on the first attack, without moving the viewport between strikes.
  useLayoutEffect(() => {
    const board = bar.current.closest('[data-board-layout]')
    if (!board) return
    const rows = [...board.querySelectorAll('[data-field-area]')]
    if (rows.some(row => row.getBoundingClientRect().top < 0 || row.getBoundingClientRect().bottom > window.innerHeight)) {
      bar.current.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
  }, [])
  return (
    <button type="button" className="enemy-attack-cue" data-ai-step={step.phase}
      onClick={speedUp} disabled={fast} ref={bar}>
      <span aria-live="polite" aria-atomic="true"><EnemyAttackText step={step}/></span>
      <span className="enemy-attack-speed">{fast
        ? (lang === 'en' ? '3×' : '已加速')
        : (lang === 'en' ? 'Speed up' : '点按加速')}</span>
    </button>
  )
}
