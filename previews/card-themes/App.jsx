import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import { LanguageProvider } from '../../src/i18n/LanguageContext'
import { AppearanceProvider, useAppearance } from '../../src/appearance/Appearance'
import BattleCard from '../../src/components/Card'
import HostBattleScreen from '../../src/components/HostBattleScreen'
import cards from '../../src/data/cards'
import { FACTIONS } from '../../src/data/deckRules'
import { themes } from '../../src/appearance/themes'
import '../../src/index.css'
import './preview.css'

const pool = new Map(cards.map(card => [card.id, card]))
const specimens = ['red_blood_cell', 'cheetah_sprinter', 'microscope_eye', 'cavity_bacteria'].map(id => pool.get(id))
const [blood, cat, scope, cavity] = specimens
const playerDeck = [blood, cat, scope, blood, cat, scope, blood, scope, cat]
const enemyDeck = [cavity, cavity, cavity, cavity, cavity, cavity]
const testBoard = { playerField: [blood, cat], enemyField: [cavity], startEnergy: 3 }
const options = { opponentName: '蛀牙军团', opponentNameEn: 'Cavity Brigade', leaderHP: 12000, aiStrength: 0.2, aiPersonality: 'aggressive' }
const short = card => card.name.split('·')[0]

function Switcher() {
  const { theme, themes: choices, selectTheme } = useAppearance()
  return <div role="group" aria-label="选择外观" className="theme-switch">
    {choices.map(option => <button key={option.id} type="button" aria-pressed={option.id === theme.id}
      onClick={() => selectTheme(option.id)}>{option.label}</button>)}
  </div>
}

function CardDetail({ card, close }) {
  const dialog = useRef(null)
  const { theme } = useAppearance()
  const art = theme.art[card.id]
  useEffect(() => {
    const node = dialog.current
    const previous = document.activeElement
    node.showModal()
    return () => { node.close(); previous?.focus({ preventScroll: true }) }
  }, [])

  return <dialog className="specimen-dialog" ref={dialog} aria-labelledby="detail-heading" onCancel={event => { event.preventDefault(); close() }}>
    <div className="detail-tools"><span>卡牌详情</span><Switcher/><button type="button" className="close-card" aria-label="关闭详情" onClick={close}>×</button></div>
    <div className="detail-grid">
      <div className="full-image">{art ? <img src={art.src} alt={art.alt}/> : <div className="classic-detail-card"><BattleCard card={card} hp={card.hp} maxHp={card.hp}/></div>}</div>
      <div className="detail-copy">
        <span className="faction-line">{FACTIONS[card.faction].icon} {FACTIONS[card.faction].name} · {card.rarity}</span>
        <h2 id="detail-heading">{short(card)}</h2><p>{card.name.split('·')[1]}</p>
        <dl>{[['费用',card.cost],['攻击',card.atk],['生命',card.hp]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {card.skills.map(s=><section key={s.name}><h3>{s.name}</h3><p>{s.description}</p></section>)}
      </div>
    </div>
  </dialog>
}

function Preview() {
  const [inBattle,setInBattle] = useState(() => document.getElementById('root').dataset.start === 'battle')
  const [detail,setDetail] = useState(null)
  return <div className={'appearance-preview'+(inBattle?' in-battle':'')}>
    <header className="preview-header"><div className="preview-bar">
      <div className="wordmark"><span className="leaf-mark" aria-hidden="true">✳</span>生物英雄传 <em>Bio Heroes</em></div>
      <Switcher/>
    </div></header>
    {inBattle ? <HostBattleScreen playerDeckCards={playerDeck} enemyDeckCards={enemyDeck}
      playerSpDeckCards={[]} enemySpDeckCards={[]} testArenaConfig={testBoard} campaignConfig={options}
      onExit={() => setInBattle(false)}/> :
      <main className="specimen-page"><div className="specimen-heading"><div><h1>四阵营卡面</h1>
        <p>点卡看全图，进战斗试外观。</p></div>
        <button type="button" className="enter-battle" onClick={() => setInBattle(true)}>进入示范战 <span aria-hidden="true">→</span></button>
      </div>
      <div className="specimens">{specimens.map(card=><article key={card.id}>
        <button type="button" className="sample-card" aria-label={'查看'+short(card)+'详情'} onClick={() => setDetail(card)}>
          <BattleCard card={card} hp={card.hp} maxHp={card.hp}/>
        </button>
        <div className="caption-line"><span>{FACTIONS[card.faction].name}</span></div>
      </article>)}</div>
      </main>}
    {detail && <CardDetail card={detail} close={() => setDetail(null)}/>}
  </div>
}

createRoot(document.getElementById('root')).render(<LanguageProvider><MotionConfig reducedMotion="user">
  <AppearanceProvider themes={themes} initialId="watercolor"><Preview/></AppearanceProvider>
</MotionConfig></LanguageProvider>)
