import React from 'react'
import { useLanguage } from '../../i18n/LanguageContext'

export default function SpecimenCard({ card, art, size, shortName, name, hp, cardRef }) {
  const { t, lang, skillName, rankName, gameText } = useLanguage()
  const event = card.type === 'event'
  const cost = card.cost ?? card.spCost
  return <div ref={cardRef} data-card-id={card.id} data-faction={card.faction} data-catalog-face={size}
    data-illustrated title={name} className="specimen-card">
    <div className="specimen-image"><img src={art.src} alt="" style={{ objectPosition: art.focus }}/>
      <div className="specimen-marks">
        {cost != null && <span aria-label={(lang === 'en' ? 'Cost ' : '费用 ') + cost}>{cost}</span>}
        <span>{rankName(card.type === 'sp' ? 'SP' : card.rarity)}</span>
      </div>
    </div>
    <div className="specimen-copy">
      <strong>{shortName}</strong>
      {event ? <span className="specimen-event">{t('card.event')}</span> :
        <div className="specimen-stats"><span aria-label={(lang === 'en' ? 'Attack ' : '攻击 ') + card.atk}>⚔︎ {card.atk}</span>
          <span aria-label={(lang === 'en' ? 'HP ' : '生命 ') + hp}>♡ {hp}</span></div>}
      {size !== 'mini' && <small>{event ? gameText(card.effectDescription) : card.skills?.[0] && skillName(card.skills[0])}</small>}
    </div>
  </div>
}
