import React from 'react'
import { createPortal } from 'react-dom'
import { useLanguage } from '../i18n/LanguageContext'
import { useDialogFocus } from '../hooks/useDialogFocus'
import { FACTIONS } from '../data/deckRules'
import { deckChange } from '../utils/deckDraw'
import CardPortrait from '../appearance/CardPortrait'
import './draw-deck.css'

function Choice({ card, label, action, disabled }) {
  const { cardName, t } = useLanguage()
  const name = cardName(card).replace(/^SP[:·]\s*/, '').split(/[·:]/)[0]
  return <button type="button" data-choice={card.id} disabled={disabled} onClick={action}
    aria-label={cardName(card) + ' · ' + label}>
    <CardPortrait card={card}><span aria-hidden="true">{FACTIONS[card.faction]?.icon || '⭐'}</span></CardPortrait>
    <span><strong>{name}</strong><small>
      {card.type === 'sp' ? t('deck.spCards') : t('deck.energyCost', { n: card.cost })} · {label}
    </small></span>
  </button>
}

export function DrawnCards({ cards, deck, onPick, onFill, message }) {
  const { t } = useLanguage()
  return <section className="draw-choices" aria-labelledby="draw-choices-title">
    <h3 id="draw-choices-title">{t('deck.recentDraw')}</h3>
    <p>{t(cards.length > 2 ? 'deck.drawGuideMore' : 'deck.drawGuide')}</p>
    <div className="draw-strip">
      {cards.map(card => {
        const { kind, max } = deckChange(deck, card)
        const label = kind === 'limit' ? t('deck.copyLimit', { n: max })
          : t(kind === 'choose' ? 'deck.swap' : 'deck.putIn')
        return <Choice key={card.id} card={card} label={label} disabled={kind === 'limit'} action={() => onPick(card)} />
      })}
    </div>
    {message && <p role="status">{message}</p>}
    {onFill && <button type="button" className="draw-action" onClick={onFill}>{t('deck.fillRemaining')}</button>}
  </section>
}

export function ReplaceCard({ card, choices, resolve, onPick, onCancel }) {
  const { t, cardName } = useLanguage()
  const dialog = useDialogFocus(true, onCancel)
  const isSp = card.type === 'sp'
  const name = cardName(card)
  return createPortal(<div className="draw-overlay" onClick={onCancel}>
    <section {...dialog} className="draw-replace" aria-labelledby="draw-replace-title"
      aria-describedby="draw-replace-description" onClick={e => e.stopPropagation()}>
      <h3 id="draw-replace-title">{t('deck.replaceWith', { name })}</h3>
      <p id="draw-replace-description">{t(isSp ? 'deck.spFull' : 'deck.mainFull', { n: choices.length })}</p>
      <div className="draw-options">
        {[...new Set(choices)].map(id => {
          const outgoing = resolve(id, isSp)
          if (!outgoing || id === card.id) return null
          const n = choices.filter(other => other === id).length
          return <Choice key={id} card={outgoing} label={t('deck.takeOne', { n })}
            action={() => onPick(card, choices.indexOf(id))} />
        })}
      </div>
      <button type="button" className="draw-cancel" onClick={onCancel}>{t('deck.cancelSwap')}</button>
    </section>
  </div>, document.body)
}
