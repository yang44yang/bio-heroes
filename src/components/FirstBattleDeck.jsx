import React from 'react'
import { DRAW_PER_TURN, STARTING_HAND } from '../data/deckRules'
import { campaignData } from '../data/campaignData'
import { useLanguage } from '../i18n/LanguageContext'
import ant from '../appearance/watercolor/art/ant_soldier.webp'
import whiteCell from '../appearance/watercolor/art/white_blood_cell.webp'
import cheetah from '../appearance/watercolor/art/cheetah_sprinter.webp'
import './first-battle-deck.css'

const stage = campaignData.chapters.flatMap(chapter => chapter.stages).find(item => item.id === 'stage_2_1')
const portraits = { ant_soldier: ant, white_blood_cell: whiteCell, cheetah_sprinter: cheetah }

export default function FirstBattleDeck({ team, resolveCard, onBack, onStart, onEdit }) {
  const { t, lang, localName, cardName } = useLanguage()
  const en = lang === 'en'
  const count = team.main.length
  return <main className="first-battle-deck" data-help-topic="starter">
    <header>
      <span>{en ? 'Stage 2-1' : '第 2-1 关'}</span>
      <button type="button" onClick={onBack}>{t('deck.back')}</button>
    </header>
    <h1>{en ? `Face the ${localName(stage)}` : `挑战${localName(stage)}`}</h1>
    <p className="first-deck-intro">{en
      ? `We’ve picked ${count} cards for you. You’re ready to play!`
      : `已经帮你选好 ${count} 张牌，可以直接开始。`}</p>
    <div className="first-deck-partners">
      {Object.entries(portraits).map(([id, src]) => team.main.includes(id) && <figure key={id}>
        <img src={src} alt="" />
        <figcaption>{cardName(resolveCard(id)).split(/[·:]/)[0]}</figcaption>
      </figure>)}
    </div>
    <button type="button" className="first-deck-start" data-starter-deck={stage.id} onClick={onStart}>
      {en ? 'Use these cards' : '用推荐的牌开始'} <span aria-hidden="true">→</span>
    </button>
    <p className="first-deck-note">{en
      ? `We’ll save it as “${t('deck.quickName')}”. You can edit it later.`
      : `会自动保存为「${t('deck.quickName')}」，以后还能改。`}</p>
    <details>
      <summary>
        <span aria-hidden="true">?</span>{en ? 'What is a deck?' : '卡组是什么？'}
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      </summary>
      <p>{en
        ? `Your deck is the ${count} cards you bring to battle. You start with ${STARTING_HAND} in your hand, then draw ${DRAW_PER_TURN} each turn.`
        : `「卡组」就是这局带来的 ${count} 张牌。开局先抽 ${STARTING_HAND} 张到手里，以后每回合再抽 ${DRAW_PER_TURN} 张。`}</p>
      <p>{en
        ? `When you see “${t('mulligan.title')}”, tap “${t('mulligan.skip')}” to keep Ant in your hand.`
        : `看到「${t('mulligan.title')}」时，点「${t('mulligan.skip')}」，就能把蚂蚁留在手里。`}</p>
    </details>
    <button type="button" className="first-deck-edit" onClick={onEdit}>
      {en ? 'I’ll pick my own cards' : '我想自己选牌'}
    </button>
  </main>
}
