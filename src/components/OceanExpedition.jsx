import React, { lazy, useState } from 'react'
import { useLanguage } from '../i18n/LanguageContext'
import cards from '../data/cards'
import { oceanStops } from '../data/oceanExpedition'
import { watercolorArt } from '../appearance/themes'
import './ocean-expedition.css'

const HostBattleScreen = lazy(() => import('./HostBattleScreen'))
const byId = new Map(cards.map(card => [card.id, card]))

export default function OceanExpedition({ onBack }) {
  const { lang } = useLanguage()
  const en = lang === 'en'
  const [stop, setStop] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [cleared, setCleared] = useState([])
  const [trialHistory] = useState(() => ({ quizIds: new Set(), hints: {} }))

  if (stop) {
    const trial = stop.trial
    return <HostBattleScreen key={attempt}
      trialHistory={trialHistory}
      playerDeckCards={trial.deck.map(id => byId.get(id))}
      enemyDeckCards={trial.enemyDeck.map(id => byId.get(id))}
      playerSpDeckCards={[]} enemySpDeckCards={[]}
      campaignConfig={{ ...trial, stageId: stop.id, stageName: en ? stop.nameEn : stop.name, number: stop.number }}
      onBattleEnd={result => {
        if (result.won) setCleared(prev => prev.includes(stop.id) ? prev : [...prev, stop.id])
      }}
      onRematch={() => setAttempt(n => n + 1)} onExit={() => setStop(null)}/>
  }

  return <main className="ocean-atlas">
    <button className="ocean-back" onClick={onBack}>{en ? '← Campaign' : '← 返回战役'}</button>
    <header className="ocean-cover">
      <div>
        <p>{en ? 'Chapter 5 · Expedition route' : '第 5 章 · 科考航线'}</p>
        <h1>{en ? 'Ocean Abyss' : '海洋深渊'}</h1>
        <span>{en ? 'Take a loan deck from the reef to the deep-sea vents. Start at the reef or choose any of the five stops.' : '带上借来的卡组，从珊瑚礁潜向深海热泉。可以从第一站出发，也可以任选一站。'}</span>
        {cleared.length > 0 && <p className="mt-2" role="status">{en ? `Stops cleared this visit: ${cleared.length} / ${oceanStops.length}` : `本次航线已通过 ${cleared.length} / ${oceanStops.length} 站`}</p>}
      </div>
      <img src={watercolorArt.sperm_whale.src} alt={en ? 'Sperm whale' : '抹香鲸'}/>
    </header>
    <ol className="ocean-route" aria-label={en ? 'Five expedition stops' : '五站下潜航线'}>
      {oceanStops.map(station => <li key={station.id}>
        <span className="ocean-stop-number">{station.number}</span>
        <div className="ocean-station">
          <img src={watercolorArt[station.portrait].src} alt=""/>
          <div>
            <h2>{en ? station.nameEn : station.name}</h2>
            <p>{en ? station.clueEn : station.clue}</p>
            <button onClick={() => { setStop(station); window.scrollTo(0, 0) }}>
              <span className="sr-only">{station.number} {en ? station.nameEn : station.name} · </span>
              {cleared.includes(station.id) ? (en ? 'Cleared · Play again' : '已通过 · 再试一次') : (en ? 'Start dive' : '开始试玩')} →
            </button>
          </div>
        </div>
      </li>)}
    </ol>
    <p className="ocean-footnote">{en ? 'Trial battles use loan cards. Campaign stars and rewards are separate.' : '试玩使用借用卡组，通关记录仅在本次航线中显示。'}</p>
  </main>
}
