import React from 'react'
import CardPortrait from '../appearance/CardPortrait'
import { DECK_SIZE } from '../data/deckRules'
import { useLanguage } from '../i18n/LanguageContext'
import { generateRecommendedDeck } from '../utils/recommendDeck'
import './deck-recommendations.css'

const teams = [
  { id: 'attack', factions: ['nature', 'pathogen'], combo: 'deck.comboNaturePathogen', portrait: 'ant_soldier', icon: '🌱' },
  { id: 'guard', factions: ['body', 'tech'], combo: 'deck.comboBodyTech', portrait: 'white_blood_cell', icon: '🛡️' },
]

export function deckOptions(mainPool, spPool) {
  const choices = teams.map(team => {
    const deck = generateRecommendedDeck(...team.factions, mainPool, spPool)
    const hero = deck.main.includes(team.portrait) ? team.portrait : deck.main[0]
    return { ...team, ...deck, card: mainPool.find(card => card.id === hero) }
  })
  return { choices, first: choices.find(team => team.main.length === DECK_SIZE) }
}

export default function DeckRecommendations({ options, mainCount, spCount, fromDraw, selected, onSelect, onFill, canBattle, onSave }) {
  const { t, lang } = useLanguage()
  const en = lang === 'en'
  const { choices, first } = options
  const blank = !mainCount && !spCount && !fromDraw
  const remaining = DECK_SIZE - mainCount
  const primary = blank ? first?.id : selected
  return <section className="deck-suggestions" aria-label={t('deck.recommend')}>
    {blank && first && <>
      <h3>{en ? 'Not sure what to pick?' : '不知道怎么选牌？'}</h3>
      <p>{t('deck.suggest', { option: t('deck.' + first.id + 'Option') })}</p>
    </>}
    {selected && <div role="status">
      <h3>{t('deck.teamChosen', { team: t('deck.' + selected + 'Team') })}</h3>
      <p>{t('deck.teamReady', { n: mainCount })}{spCount > 0 && ' · ' + t('deck.spCount', { n: spCount })}</p>
    </div>}
    {!blank && !selected && remaining > 0 && <>
      <p role="status">{t('deck.draftHint', { n: remaining })}</p>
      {!fromDraw && <button type="button" className="deck-fill" onClick={onFill}>{t('deck.fillRemaining')}</button>}
    </>}
    {!blank && !selected && first && <p className="deck-other">
      {en ? 'Or replace your picks with a team below' : '想换一套牌？可以选下面的推荐。'}
    </p>}
    <div className="deck-team-options">
      {choices.map(team => {
        const missing = DECK_SIZE - team.main.length
        const active = selected === team.id
        return <button key={team.id} type="button" data-recommend={team.id}
          data-primary={primary === team.id || undefined} aria-pressed={active}
          disabled={missing > 0} onClick={() => onSelect(team)}>
          {team.card && <CardPortrait card={team.card}><span aria-hidden="true">{team.icon}</span></CardPortrait>}
          <span>
            <b>{t('deck.' + team.id + 'Option')} · {t('deck.' + team.id + 'Team')}</b>
            <small>{t(team.combo)}{missing > 0 && ' · ' + t('deck.teamShort', { n: missing })}</small>
          </span>
          {!missing && <span className="team-arrow" aria-hidden="true">{active ? '✓' : '›'}</span>}
        </button>
      })}
    </div>
    {selected && <button type="button" className="deck-team-save" onClick={onSave}>
      {t(canBattle ? 'deck.savePlay' : 'deck.saveTeam')} <span aria-hidden="true">→</span>
    </button>}
    {blank && <>
      {!first && <>
        <p>{en ? 'Try mixing cards from your collection instead.' : '这两队的牌还不够，可以用已有的牌混搭。'}</p>
        <button type="button" className="deck-fill" onClick={onFill}>{t('deck.fillRemaining')}</button>
      </>}
      <p className="deck-manual">{en ? 'Prefer to choose? Tap the cards below.' : '想自己选？点下面的卡就能加入。'}</p>
    </>}
  </section>
}
