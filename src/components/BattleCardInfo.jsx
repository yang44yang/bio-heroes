import { useAppearance } from '../appearance/Appearance'
import { useLanguage } from '../i18n/LanguageContext'

export default function BattleCardInfo({ card, onInspect, hand = false }) {
  const { theme } = useAppearance()
  const { t, cardName, rankName } = useLanguage()
  const rank = card.type === 'sp' ? 'SP' : card.rarity
  const paper = theme.battleLayout?.rarityTags
  const position = hand ? '-top-1 -right-1' : 'top-0.5 right-0.5'

  return <button type="button" data-card-info aria-haspopup="dialog"
    aria-label={paper ? [t('common.details'), cardName(card), rankName(rank)].filter(Boolean).join(' · ') : t('common.details')}
    className={paper ? 'battle-paper-tag' : `absolute ${position} z-30 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-cyan-600/90 hover:bg-cyan-500 text-white text-[10px] sm:text-xs font-bold flex items-center justify-center shadow-lg border border-cyan-300/60`}
    onClick={event => { event.stopPropagation(); onInspect(card) }}>
    {paper ? <span data-rarity-tag={rank || ''}>{rankName(rank) || 'ⓘ'}</span> : 'ⓘ'}
  </button>
}
