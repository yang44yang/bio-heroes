import React, { useId, useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLanguage } from '../i18n/LanguageContext'
import { useDialogFocus } from '../hooks/useDialogFocus'
import { gameHelp } from '../data/gameHelp'
import antArt from '../appearance/watercolor/art/ant_soldier.webp'
import MenuIcon from './MenuIcon'
import './game-help.css'

function HelpPanel({ topic, onClose, onPractice }) {
  const { lang } = useLanguage()
  const en = lang === 'en'
  const heading = useId()
  const { title, lead, steps, related, questions } = gameHelp(topic, lang)
  const [all, setAll] = useState(false)
  const more = Object.keys(questions).filter(key => !related.includes(key))
  const question = id => <details key={id}>
    <summary>{questions[id][0]}</summary>
    <p>{questions[id][1]}</p>
  </details>
  // A portal keeps the page, including a selected card or an open dialog, in place.
  useLayoutEffect(() => {
    const opener = document.activeElement
    const surfaces = [document.getElementById('root'), opener?.closest('[role="dialog"]')]
      .filter(el => el && !el.inert)
    surfaces.forEach(el => { el.inert = true })
    return () => {
      surfaces.forEach(el => { el.inert = false })
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])
  const dialog = useDialogFocus(true, onClose)
  return createPortal(
    <div className="game-help-shade" onClick={event => {
      event.stopPropagation()
      if (event.target === event.currentTarget) onClose()
    }} onKeyDown={event => event.stopPropagation()}>
      <section {...dialog} className="game-help-sheet" data-guide={topic} aria-labelledby={heading}>
        <header>
          <h2 id={heading}>{title}</h2>
          <button type="button" onClick={onClose} aria-label={en ? 'Close help' : '关闭帮助'}>
            {en ? 'Close' : '关闭'} <MenuIcon name="close" size={17}/>
          </button>
        </header>
        <div className="game-help-content">
          <div className="game-help-lead">
            <img src={antArt} alt="" width="68" height="68"/>
            <p>{lead}</p>
          </div>
          <ol>{steps.map(step => <li key={step}>{step}</li>)}</ol>
          {onPractice && <button type="button" className="game-help-practise" onClick={() => {
            onClose()
            onPractice()
          }}>{en ? 'Practise with Ant' : '跟蚂蚁练第一课'} <span aria-hidden="true">→</span></button>}
          <h3>{en ? 'Common questions' : '常见问题'}</h3>
          {related.map(question)}
          {more.length > 0 && <button type="button" className="game-help-more" aria-expanded={all} onClick={() => setAll(!all)}>
            {all ? (en ? 'Hide extra questions' : '收起其他问题') : (en ? 'More questions' : '查看更多问题')}
          </button>}
          {all && more.map(question)}
        </div>
      </section>
    </div>, document.body)
}

export default function HelpButton({ topic, onPractice, contextual = false }) {
  const { lang } = useLanguage()
  const [openTopic, setOpenTopic] = useState(null)
  const home = topic === 'title'
  const label = lang === 'en' ? (home ? 'How to play' : 'Help') : (home ? '怎么玩' : '帮助')
  function open(event) {
    event.stopPropagation()
    const button = event.currentTarget
    button.focus({ preventScroll: true })
    // The same page can be a deck editor, a first match or a room in progress.
    // Read its current step only when asked, without subscribing the app to every move.
    const step = contextual && button.closest('[data-game-screen]')?.querySelector('[data-help-topic]')?.dataset.helpTopic
    setOpenTopic(step || topic)
  }
  return <>
    <button type="button" className="game-help-trigger" aria-haspopup="dialog" onClick={open}>
      <span aria-hidden="true">?</span>{label}
    </button>
    {openTopic && <HelpPanel topic={openTopic} onClose={() => setOpenTopic(null)} onPractice={onPractice}/>}
  </>
}
