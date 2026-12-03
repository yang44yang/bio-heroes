import React, { lazy } from 'react'
import { useLanguage } from '../i18n/LanguageContext'
import cards from '../data/cards'
import './ocean-expedition.css'

const HostBattleScreen = lazy(() => import('./HostBattleScreen'))
const byId = new Map(cards.map(card => [card.id, card]))

export default function OceanBattle({ stop, ...props }) {
  const { lang } = useLanguage()
  const { trial } = stop
  return <HostBattleScreen {...props}
    playerDeckCards={trial.deck.map(id => byId.get(id))}
    enemyDeckCards={trial.enemyDeck.map(id => byId.get(id))}
    playerSpDeckCards={[]} enemySpDeckCards={[]}
    campaignConfig={{ ...trial, stageId: stop.id, stageName: lang === 'en' ? stop.nameEn : stop.name, number: stop.number }}/>
}
