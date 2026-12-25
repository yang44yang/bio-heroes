import React from 'react'
import { useLanguage } from '../i18n/LanguageContext'
import { ENERGY_CAP } from '../data/deckRules'
import './turn-energy.css'

// Selection is a preview. Only the actual board state changes the counter.
export default function TurnEnergy({ energy, capacity = energy, cost, bankGain = 0, enemy = false, ...attrs }) {
  const { t } = useLanguage()
  const ticks = Math.max(energy, Math.min(capacity, ENERGY_CAP))
  return <span {...attrs} className="turn-energy" data-bank-gain={bankGain || undefined}>
    <i aria-hidden="true">⚡</i>{t(enemy ? 'battle.enemyEnergy' : 'battle.energy')}
    <b key={energy} aria-live="polite">{energy}</b>
    {bankGain > 0 && <span className="bank-gain">+{bankGain}</span>}
    {!bankGain && !enemy && cost == null && ticks <= ENERGY_CAP && ticks > 0 &&
      <span className="energy-ticks" aria-hidden="true">
        {Array.from({ length: ticks }, (_, i) => <i key={i} data-spent={i >= energy || undefined}/>)}
      </span>}
    {cost != null && <span className="energy-preview" role="status">
      {t('battle.energyPreview', { cost, left: energy - cost })}
    </span>}
  </span>
}
