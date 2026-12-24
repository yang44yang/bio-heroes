import { useAppearance } from '../appearance/Appearance'
import { useLanguage } from '../i18n/LanguageContext'
import { bindCardHold } from './cardHold'

export default function BattleCardInfo({ card, onInspect }) {
  const { theme } = useAppearance()
  const { t, cardName, rankName } = useLanguage()
  const rank = card.type === 'sp' ? 'SP' : card.rarity
  const paper = theme.battleLayout?.rarityTags

  return <button key={card.uid || card.id} ref={bindCardHold} type="button" data-card-info aria-haspopup="dialog"
    aria-label={[t('common.details'), cardName(card), rankName(rank)].filter(Boolean).join(' · ')}
    className={paper ? 'battle-paper-tag' : undefined} data-rarity-tag={paper ? rank : undefined}
    onClick={event => { event.stopPropagation(); onInspect(card) }}>
    <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 20 20" fill="currentColor">
      <circle cx="10" cy="5" r="1.5"/>
      <path d="M8 9h2v6m-2 0h4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  </button>
}
