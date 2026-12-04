import React, { useLayoutEffect, useRef, useState } from 'react'
import { useLanguage } from '../i18n/LanguageContext'
import { chapterArt, watercolorArt } from '../appearance/themes'
import CardPortrait from '../appearance/CardPortrait'
import { ALL_DEX_CARDS, ownedDexCount } from '../data/dexSets'
import { loadCampaignProgress } from '../data/campaignData'
import { loadTutorialProgress } from '../data/tutorialData'
import { getHomeJourney } from '../data/homeJourney'
import { useDialogFocus } from '../hooks/useDialogFocus'
import CampInvitation from './CampInvitation'
import MoreMenu from './MoreMenu'
import './camp-home.css'

const cardById = new Map(ALL_DEX_CARDS.map(card => [card.id, card]))
const symbols = {
  compass: 'M12 2a10 10 0 1 0 .01 0M16.5 7.5l-3 6-6 3 3-6z',
  settings: 'M10 2h4l.6 2.4 2 .9 2.2-.8 2 3.5-1.8 1.7.2 2.3 1.8 1.6-2 3.5-2.4-.6-1.9 1.2-.7 2.5h-4l-.7-2.5-1.9-1.2-2.4.6-2-3.5 1.8-1.6.2-2.3L3.2 8l2-3.5 2.2.8 2-.9zM15 11a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  decks: 'M8 3h12v16H8zM5 7l-2 1 2 13 10-1M14 7l2 3-2 3-2-3z',
  book: 'M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1zm0 0v15',
  battle: 'm4 3 4 1 11 14-2 2L4 7zm16 0-4 1-3 4m-3 5-5 6 2 2 5-6M4 16l4 4m8-4 4 4',
  play: 'm7 4 13 8-13 8z',
}
function Icon({ name }) {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={symbols[name]}/></svg>
}

export default function CampHome({ economy, daily, showInvitation, onStartInvitation, onSkipInvitation, onContinue, onOpenCampaign, onOpenCollection, onManageDecks,
  onStartBattle, onOpenPvp, onOpenGacha, onOpenDailyChallenge, onOpenTutorial, onOpenTestArena, onSwitchHome }) {
  const { t, localName, cardName } = useLanguage()
  const [tutorial] = useState(loadTutorialProgress)
  const [journey] = useState(() => getHomeJourney(loadCampaignProgress(), tutorial))
  const { chapter, chapterIndex, stage, cleared, firstVisit } = journey
  const [panel, setPanel] = useState(null)
  const gear = useRef(null)
  const journeyButton = useRef(null)
  const returnFocus = useRef(null)
  const firstBattle = firstVisit && !tutorial.graduated
  const viewingInvitation = showInvitation || panel === 'invitation'
  useLayoutEffect(() => {
    if (!viewingInvitation && returnFocus.current) {
      const target = returnFocus.current === 'settings' ? gear : journeyButton
      target.current?.focus({ preventScroll: true })
      returnFocus.current = null
    }
  }, [viewingInvitation])
  const dialog = useDialogFocus(panel === 'battle', () => setPanel(null))
  const recent = economy.recentCardIds.map(id => cardById.get(id)).filter(card => card && economy.collection[card.id])
  const cards = recent.length ? recent : ALL_DEX_CARDS.filter(c => economy.collection[c.id]).slice(0, 3)
  const cover = cards[0]
  function hub(name, hint, action, illustration) {
    return <button className={'camp-hub camp-' + name} onClick={action}>
      <span className="camp-mark">{illustration}</span><span><strong>{t('home.' + name)}</strong><small>{hint}</small></span>
    </button>
  }

  if (viewingInvitation) return <CampInvitation
    firstBattle={showInvitation || firstBattle} fromMenu={panel === 'invitation'} hasStage={Boolean(stage)}
    onGo={showInvitation ? onStartInvitation : () => onContinue(journey)}
    onBack={() => {
      returnFocus.current = showInvitation ? 'journey' : 'settings'
      if (showInvitation) onSkipInvitation()
      setPanel(null)
    }} />

  return <div className="camp-page">
    <header className="camp-bar"><div className="camp-width">
      <div className="camp-brand"><Icon name="compass"/><b>{t('menu.title.bio')}{t('menu.title.heroes')}</b></div>
      <div className="camp-wallet">
        <span aria-label={t('home.coins') + ' ' + economy.coins}>🪙 {economy.coins}</span>
        <span aria-label={t('home.diamonds') + ' ' + economy.diamonds}>💎 {economy.diamonds}</span>
      </div>
      <button className="camp-gear" aria-label={t('home.settings')} ref={gear} onClick={() => setPanel('settings')}><Icon name="settings"/></button>
    </div></header>
    <main className="camp-width camp-body">
      <h1>{t('home.camp')}</h1>
      <div className="camp-grid">
        <section className="camp-scene" style={{backgroundImage: `linear-gradient(90deg,#082e38ee,#0e3644a8 50%,#102d4314),url(${chapterArt[chapter.id]})`}}>
          <p>{t('home.chapter', { n: chapterIndex + 1, name: localName(chapter) })}</p>
          <div><h2>{stage ? localName(stage) : t('home.all')}</h2><p>{firstVisit ? t('home.intro') : t('home.cleared', { n: cleared, total: chapter.stages.length })}</p></div>
          <div className="camp-actions">
            <button className="camp-primary" ref={journeyButton} onClick={() => onContinue(journey)}><Icon name="play"/>{t(firstVisit ? 'home.first' : stage ? 'home.continue' : 'home.map')}</button>
            {stage && <button onClick={() => onOpenCampaign(chapterIndex)}>{t('home.map')}</button>}
          </div>
        </section>
        <div className="camp-hubs">
          {hub('collection', recent.length ? t('home.latest', { name: cardName(cover) }) : t('home.owned', { n: ownedDexCount(economy.collection) }),
            () => onOpenCollection(), cover ? <CardPortrait card={cover}>{cover.emoji}</CardPortrait> : <Icon name="book"/>)}
          {hub('decks', t('home.manageHint'), onManageDecks, <Icon name="decks"/>)}
          {hub('battle', t('home.battleHint'), () => setPanel('battle'), <Icon name="battle"/>)}
        </div>
      </div>
      <div className="camp-activities">
        <button type="button" className="camp-activity camp-draw" onClick={onOpenGacha}
          aria-labelledby="camp-draw-title" aria-describedby="camp-draw-hint">
          <span className="camp-fan" aria-hidden="true">
            <img src={watercolorArt.bee_worker.src} alt="" />
            <img src={watercolorArt.ant_soldier.src} alt="" />
          </span>
          <span><strong id="camp-draw-title">{t('home.gacha')}</strong>
            <small id="camp-draw-hint">{t('home.gachaHint')}</small></span>
          <span className="camp-activity-arrow" aria-hidden="true">›</span>
        </button>
        <button type="button" className="camp-activity camp-daily" onClick={onOpenDailyChallenge}
          aria-labelledby="camp-daily-title" aria-describedby="camp-daily-hint">
          <span className="camp-sunflower" aria-hidden="true"><img src={watercolorArt.sunflower_charger.src} alt="" /></span>
          <span><strong id="camp-daily-title">{t('home.daily')}</strong>
            <small id="camp-daily-hint">{t('home.dailyHint')}{daily.currentStreak > 0 &&
              <span className="camp-streak">{t('home.dailyStreak', { n: daily.currentStreak })}</span>}</small></span>
          <span className="camp-activity-arrow" aria-hidden="true">›</span>
        </button>
      </div>
      {cards.length > 0 && <section><div className="camp-heading"><h2>{t(recent.length ? 'home.recent' : 'home.myCards')}</h2>
        <button onClick={() => onOpenCollection()}>{t('home.allCards')}</button></div>
        <div className="camp-cards">{cards.map(card => <button key={card.id} onClick={() => onOpenCollection(card.id)}>
          <CardPortrait card={card}><span aria-hidden="true">{card.emoji}</span></CardPortrait><b>{cardName(card)}</b>
        </button>)}</div>
      </section>}
    </main>
    <MoreMenu camp onOpenInvitation={() => setPanel('invitation')} open={panel === 'settings'} openerRef={gear} onClose={() => setPanel(null)} onSwitchHome={onSwitchHome}
      graduated={tutorial.graduated} onOpenCollection={() => onOpenCollection()} onOpenTutorial={onOpenTutorial} onOpenTestArena={onOpenTestArena}/>
    {panel === 'battle' && <div className="camp-overlay" onClick={() => setPanel(null)}>
      <section {...dialog} className="camp-dialog" aria-labelledby="camp-battle-heading" onClick={e => e.stopPropagation()}>
        <div className="camp-heading"><h2 id="camp-battle-heading">{t('home.battle')}</h2><button onClick={() => setPanel(null)} aria-label={t('menu.close')}>✕</button></div>
        <button className="camp-option" onClick={onStartBattle}>🖥　{t('home.ai')}</button>
        <button className="camp-option" onClick={onOpenPvp}>🔗　{t('home.family')}</button>
      </section>
    </div>}
  </div>
}
