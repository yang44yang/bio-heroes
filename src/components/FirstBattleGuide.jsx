import FeedbackButton from './FeedbackButton'
import React, { useLayoutEffect, useRef, useState } from 'react'
import antArt from '../appearance/watercolor/art/ant_soldier.webp'
import { useLanguage } from '../i18n/LanguageContext'
import './first-battle-guide.css'

const labels = ['goal', 'cost', 'attack', 'health']

function Stat({ active, className, done, onTry, label, children }) {
  if (!active) return <span className={className}>{children}</span>
  return <button type="button" className={className + ' guide-spot'} aria-label={label} disabled={done} onClick={onTry}>
    {children}{!done && <span className="guide-point" aria-hidden="true">◂</span>}
  </button>
}

export default function FirstBattleGuide({ ant, energy, leaderHp, incomingAttack, onEnter, onExit }) {
  const { t, lang, rankName } = useLanguage()
  const [index, setIndex] = useState(0)
  const [seen, setSeen] = useState(-1)
  const title = useRef(null)
  const step = labels[index]
  const done = seen >= index
  const last = index === labels.length - 1
  const after = [Math.max(0, leaderHp - ant.atk), energy - ant.cost, Math.max(0, leaderHp - ant.atk), Math.max(0, ant.hp - incomingAttack)][index]
  const before = [leaderHp, energy, leaderHp, ant.hp][index]
  const format = n => n.toLocaleString(lang === 'en' ? 'en-US' : 'zh-CN')
  const params = { cost: ant.cost, atk: format(ant.atk), hit: format(incomingAttack), after: format(after), before: format(before) }
  const words = key => t('guide.' + step + '.' + key, params)
  const reveal = () => setSeen(previous => Math.max(previous, index))
  useLayoutEffect(() => {
    title.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [index])
  return <main className="guide-page"><div className="guide-inner">
    <header className="guide-mast"><span className="guide-brand"><i aria-hidden="true"/>{t('guide.name')}</span>
      <FeedbackButton lang={lang} screen="tutorial" stage="1-1" phase="guide" compact/>
      <button type="button" onClick={onExit}>{t('tutorial.leaveLesson')}</button></header>
    <article aria-labelledby="guide-title" data-guide-step={index + 1}>
      <header className="guide-heading">
        <div className="guide-track"><span>{t('guide.progress', { n: index + 1 })}</span><ol aria-label={t('guide.title')}>
          {labels.map((key, i) => <li key={key} aria-label={t('guide.' + key + '.label')} aria-current={index === i ? 'step' : undefined} data-past={i < index || undefined}/>)}
        </ol></div>
        <h1 id="guide-title" ref={title} tabIndex={-1}>{words('title')}</h1><p>{words('description')}</p>
      </header>
      <div className="guide-content">
        {index === 0 ? <div className="guide-field">
          <button type="button" className="guide-leader" aria-label={words('try')} disabled={done} onClick={reveal}>
            <span className="guide-leader-line"><strong>{t('battle.enemy')}</strong><span>{t('guide.health.label')} <b>{format(done ? after : before)}</b></span></span>
            <progress className="guide-meter" aria-label={words('meter')} value={done ? after : before} max={before}/>
          </button>
          <div className="guide-field-route" aria-hidden="true"><span>{done ? '✓' : '↑'}</span></div>
          <div className="guide-mini-ant"><img src={antArt} alt=""/><strong>{t('guide.ant')} · {t('guide.already')}</strong></div>
        </div> : <div className="guide-specimen">
          <div className="guide-card" role="group" aria-label={t('guide.ant')}>
            <div className="guide-art"><img src={antArt} alt=""/>
              <Stat active={index === 1} className="guide-card-cost" done={done} onTry={reveal} label={t('guide.cost.label') + ' ' + ant.cost}>{ant.cost}</Stat>
              <span className="guide-card-rarity">{rankName(ant.rarity)}</span></div>
            <div className="guide-card-print"><strong>{t('guide.ant')}</strong>
              <Stat active={index === 2} className="guide-card-stat" done={done} onTry={reveal} label={t('guide.attack.label') + ' ' + format(ant.atk)}><i aria-hidden="true">⚔︎</i>{format(ant.atk)}</Stat>
              <Stat active={index === 3} className="guide-card-stat" done={done} onTry={reveal} label={t('guide.health.label') + ' ' + format(ant.hp)}><i aria-hidden="true">♡</i>{format(index === 3 && done ? after : ant.hp)}</Stat>
            </div>
          </div>
          <div className="guide-reading"><span>{words('meter')}</span><strong>{format(done ? after : before)}</strong>
            <progress className="guide-meter" aria-label={words('meter')} value={done ? after : before} max={before}/>
          </div>
        </div>}
        <p className="guide-feedback" data-done={done || undefined} role="status"><span aria-hidden="true">{done ? '✓' : '☞'}</span>{words(done ? 'result' : 'try')}</p>
      </div>
      <footer className="guide-actions"><div>{index > 0 && <button type="button" className="guide-back" onClick={() => setIndex(index - 1)}>← {t('guide.back')}</button>}</div>
        <button type="button" className="guide-next" disabled={!done} onClick={last ? onEnter : () => setIndex(index + 1)}>{t(last ? 'guide.enter' : 'guide.next')} →</button></footer>
    </article></div></main>
}
