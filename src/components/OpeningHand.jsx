import React from 'react'
import { motion } from 'framer-motion'
import { useLanguage } from '../i18n/LanguageContext'
import { useDialogFocus } from '../hooks/useDialogFocus'
import { canPlayWithMarkers } from '../utils/factionMarkers'
import BattleCard from './Card'
import HelpButton from './HelpButton'
import './opening-hand.css'

export default function OpeningHand({ hand, deckCount, energy, discard, selected, stageId, onToggle, onSkip, onConfirm }) {
  const { t, cardName } = useLanguage()
  const dialog = useDialogFocus(true)
  const options = hand.map(card => {
    const gap = card.cost - energy
    const unlocked = card.type === 'event' || canPlayWithMarkers(card, discard)
    const label = !unlocked ? t('mulligan.locked') : gap > 0 ? t('battle.shortBy', { n: gap }) : t('mulligan.ready')
    return { card, label, ready: unlocked && gap <= 0, swap: selected.has(card.uid) }
  })
  const partners = options.filter(({ card, ready }) => ready && card.type !== 'event')
  const warning = partners.length > 0 && partners.every(option => option.swap)
  const hasAnt = !selected.size && partners.some(({ card }) => card.id === 'ant_soldier')
  let tip = !partners.length ? 'mulligan.look' : warning ? 'mulligan.warn' : 'mulligan.keep'
  if (hasAnt && stageId === 'stage_2_1') tip = 'mulligan.keepAnt'
  if (hasAnt && stageId === 'stage_2_2' && partners.some(({ card }) => card.id === 'platelet_guardian')) tip = 'mulligan.keepPair'
  return <motion.div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/85"
    initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
    <motion.div {...dialog} aria-labelledby="opening-title" aria-describedby="opening-desc"
      className="opening-modal bg-gray-900 rounded-2xl border border-gray-700 text-center"
      initial={{ y: 12 }} animate={{ y: 0 }}>
      <div className="opening-heading">
        <h2 id="opening-title" className="text-xl font-bold text-yellow-400">{t('mulligan.title')}</h2>
        <HelpButton topic="opening" />
      </div>
      <p id="opening-desc">{t('mulligan.desc', { deck: deckCount, hand: hand.length, energy })}</p>
      <p className="opening-tip" role="status" data-warning={warning || undefined}>{t(tip, { action: t('mulligan.skip') })}</p>
      <div className="opening-cards">
        {options.map(({ card, ready, label, swap }) =>
          <button key={card.uid} type="button" aria-label={[cardName(card), t('battle.energyPreviewCost', { cost: card.cost }), label].join(' · ')}
            aria-pressed={swap} data-ready={ready || undefined} onClick={() => onToggle(card.uid)}>
            <div data-cq-card="true" className="relative aspect-[5/7] rounded-lg">
              <BattleCard catalogFace="mini" card={card} hp={card.hp} maxHp={card.hp} isPlayer isActive={false} />
            </div>
            <span>{swap ? t('mulligan.swapping') : label}</span>
          </button>)}
      </div>
      <p>{t('mulligan.redraw')}</p>
      <div className="opening-actions">
        <button type="button" onClick={onSkip}>{t('mulligan.skip')}</button>
        <button type="button" disabled={!selected.size} onClick={onConfirm}>
          {selected.size ? t('mulligan.confirm', { n: selected.size }) : t('mulligan.pick')}
        </button>
      </div>
    </motion.div>
  </motion.div>
}
