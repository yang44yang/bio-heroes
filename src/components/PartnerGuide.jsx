import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useDialogFocus } from '../hooks/useDialogFocus'
import { useLanguage } from '../i18n/LanguageContext'
import { partnerEffect, planPartnerPlay } from './partnerPlay.js'
import './partner-guide.css'

function RallyOptions({ plan, hand, selected, choice, onChoice }) {
  const { t, cardName } = useLanguage()
  const active = choice?.cardUid === selected.uid ? choice.targetUid : plan.ants[0].uid
  const multiple = plan.ants.length > 1
  const hint = !active ? 'battle.rallySolo' : plan.open === 1 ? 'battle.rallySpace'
    : multiple ? 'battle.rallyChoose' : 'battle.rallyHint'

  return <section className="rally-options" aria-labelledby="rally-instruction">
    <p id="rally-instruction" aria-live="polite">{t(hint)}</p>
    <div className="rally-buttons">
      <div className="rally-partners">
        {plan.ants.map(card => <button key={card.uid} type="button" aria-pressed={active === card.uid}
          onClick={() => onChoice({ cardUid: selected.uid, targetUid: card.uid })}>
          {active === card.uid && <span aria-hidden="true">✓ </span>}
          {multiple ? t('battle.rallyTarget', {
            n: hand.indexOf(card) + 1, name: cardName(card).split(/[·:]/)[0],
          }) : t('battle.rally')}
        </button>)}
      </div>
      <button type="button" aria-pressed={active === null}
        onClick={() => onChoice({ cardUid: selected.uid, targetUid: null })}>
        {active === null && <span aria-hidden="true">✓ </span>}
        {t('battle.rallySkip')}
      </button>
    </div>
  </section>
}

function PlateletPrompt({ plan, onChoose, onProceed, onCancel }) {
  const { t } = useLanguage()
  const dialog = useDialogFocus(true, onCancel)
  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 p-4">
      <section {...dialog} className="platelet-prompt" aria-labelledby="platelet-title" aria-describedby="platelet-hint">
        <h2 id="platelet-title">{t('battle.plateletConfirm')}</h2>
        <p id="platelet-hint">{t(plan.hint)}</p>
        <button type="button" onClick={onChoose}>
          {t(plan.antIndex >= 0 ? 'battle.plateletSwitch' : 'battle.plateletReturn')}
        </button>
        <button type="button" onClick={onProceed}>{t('battle.plateletProceed')}</button>
      </section>
    </div>, document.body)
}

export function usePartnerGuide({ battle, hand, selected, shieldLesson, choice, onChoice, onSelect, onPlace }) {
  const { t, cardName } = useLanguage()
  const [pending, setPending] = useState(null)
  const [effect, setEffect] = useState(null)
  const plan = battle.phase === 'main'
    ? planPartnerPlay(hand, battle.playerField, selected, battle.playerEnergy, shieldLesson)
    : { ants: [] }
  const warning = plan.warn && pending && pending.uid === selected.uid && pending.turn === battle.turn

  useEffect(() => {
    if (!effect) return
    const timer = setTimeout(() => setEffect(null), effect.kind === 'rally' ? 1500 : 2500)
    return () => clearTimeout(timer)
  }, [effect])

  function place(slot, confirmed = false) {
    if (!selected) return
    if (plan.warn && !confirmed) {
      setPending({ uid: selected.uid, turn: battle.turn, slot })
      return
    }
    setPending(null)
    const result = onPlace(slot)
    if (result?.ok) setEffect(partnerEffect(selected, result.skillEvents, battle.playerField))
  }

  function choosePartner() {
    setPending(null)
    onChoice(null)
    onSelect(plan.antIndex >= 0 ? plan.antIndex : null)
  }

  return {
    place,
    hint: plan.hint && t(plan.hint),
    target: effect?.target.uid,
    controls: plan.ants.length > 0 && <RallyOptions plan={plan} hand={hand} selected={selected}
      choice={choice} onChoice={onChoice}/>,
    prompt: warning && <PlateletPrompt plan={plan} onChoose={choosePartner}
      onCancel={() => setPending(null)} onProceed={() => place(pending.slot, true)}/>,
    feedback: effect && <p className="partner-feedback" data-partner-feedback={effect.kind} role="status">
      {t(effect.kind === 'rally' ? 'battle.rallyComplete' : 'battle.plateletSuccess', {
        name: cardName(effect.target).split(/[·:]/)[0], amount: effect.amount,
      })}
    </p>,
  }
}
