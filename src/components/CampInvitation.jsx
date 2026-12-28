import React, { useLayoutEffect, useRef } from 'react'
import { useLanguage } from '../i18n/LanguageContext'
import HelpButton from './HelpButton'
import antArt from '../appearance/watercolor/art/ant_soldier.webp'
import beeArt from '../appearance/watercolor/art/bee_worker.webp'
import './camp-invitation.css'

export default function CampInvitation({ firstBattle, fromMenu, hasStage, onGo, onBack, onPractice }) {
  const { t } = useLanguage()
  const title = useRef(null)
  useLayoutEffect(() => { title.current?.focus({ preventScroll: true }) }, [])

  return <main className="camp-page camp-invitation">
    <article className="invite-sheet" aria-labelledby="invite-title">
      <div className="invite-art">
        <figure className="invite-ant">
          <img src={antArt} width="448" height="448" alt="" />
          <figcaption>{t('invite.ant')}</figcaption>
        </figure>
        <figure className="invite-bee">
          <img src={beeArt} width="448" height="448" alt="" />
          <figcaption>{t('invite.bee')}</figcaption>
        </figure>
      </div>
      <div className="invite-content">
        <h1 id="invite-title" tabIndex={-1} ref={title}><span>{t('invite.welcome')}</span>{' '}{t('invite.title')}</h1>
        <p>{t('invite.message')}</p>
        <div className="invite-actions">
          <button className="invite-go" onClick={onGo}>
            {t(firstBattle ? 'invite.go' : hasStage ? 'home.continue' : 'home.map')} <span aria-hidden="true">→</span>
          </button>
          <div className="invite-secondary">
            <button className="invite-back" onClick={onBack}>{t(fromMenu ? 'invite.back' : 'invite.explore')}</button>
            <HelpButton topic="title" onPractice={onPractice} />
          </div>
        </div>
      </div>
    </article>
  </main>
}
