import React from 'react'
import { useLanguage } from '../i18n/LanguageContext'
import './ocean-expedition.css'

export default function OceanLoadout({ stage, lastDeck, onStart, onChoose, onBack }) {
  const { lang } = useLanguage()
  const en = lang === 'en'
  const config = stage.encounter
  return <main className="ocean-atlas ocean-loadout">
    <button className="ocean-back" onClick={onBack}>{en ? '← Campaign' : '← 返回战役'}</button>
    <header className="ocean-cover"><div>
      <p>{stage.number} · {en ? stage.nameEn : stage.name}</p>
      <h1>{en ? 'Choose your deck' : '选择出战卡组'}</h1>
      <p>{en ? config.objectiveEn : config.objective}</p>
      <p>{en ? 'Opposing captain' : '对方队长'} {config.leaderHP.toLocaleString()} {en ? 'HP' : '点生命'} · {config.enemyDeck.length} {en ? 'cards' : '张主牌'} · {config.enemySp.length} {en ? 'SP' : '张觉醒卡'}</p>
    </div></header>
    <div className="ocean-station ocean-loadout-actions">
      {lastDeck && <button onClick={() => onStart(lastDeck)}>{en ? 'Use my last deck' : '沿用上次的卡组'}</button>}
      <button onClick={onChoose}>{en ? 'Choose my deck' : '用我的卡组'}</button>
      <button onClick={() => onStart(null)}>{en ? 'Borrow recommended deck' : '借本关推荐卡组'}</button>
    </div>
  </main>
}
