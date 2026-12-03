import React, { lazy } from 'react'
import { useLanguage } from '../i18n/LanguageContext'
import { resolveMain, resolveSp } from '../data/deckResolve'
import './ocean-expedition.css'

const HostBattleScreen = lazy(() => import('./HostBattleScreen'))

export default function OceanBattle({ stop, playerDeck, ...props }) {
  const { lang } = useLanguage()
  const config = stop.encounter || stop.trial
  const enemyDeck = [...config.enemyDeck]
  // The reserved turtle still counts toward the published 32 cards.
  if (config.reserve) enemyDeck.splice(enemyDeck.indexOf(config.reserve), 1)
  return <HostBattleScreen {...props}
    playerDeckCards={playerDeck?.mainCards ?? resolveMain(config.deck)}
    playerSpDeckCards={playerDeck?.spCards ?? resolveSp(config.loanSp)}
    enemyDeckCards={resolveMain(enemyDeck)} enemySpDeckCards={resolveSp(config.enemySp)}
    campaignConfig={{ ...config, reserveCard: resolveMain([config.reserve])[0], ownDeck: Boolean(playerDeck), stageId: stop.id,
      stageName: lang === 'en' ? stop.nameEn : stop.name, number: stop.number }}/>
}
