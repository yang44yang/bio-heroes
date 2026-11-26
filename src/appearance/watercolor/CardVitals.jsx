import { useLanguage } from '../../i18n/LanguageContext'

export default function CardVitals({ card }) {
  const { lang } = useLanguage()
  const en = lang === 'en'
  const liveHP = card.currentHp != null && card.maxHp != null
  const stats = [
    { icon: '⚔', label: en ? 'Attack' : '攻击', value: card.atk,
      delta: card.baseAtk != null ? card.atk - card.baseAtk : 0 },
    { icon: '♡', label: en ? 'Health' : '生命', value: liveHP ? `${card.currentHp}/${card.maxHp}` : card.hp,
      delta: liveHP && card.baseHp != null ? card.maxHp - card.baseHp : 0, suffix: en ? ' max' : ' 上限' },
    { icon: '⚡', label: en ? 'Cost' : '费用', value: card.cost ?? card.spCost },
  ]
  return <dl className="card-vitals">
    {stats.filter(stat => stat.value != null).map(stat => <div key={stat.icon}>
      <dt><span aria-hidden="true">{stat.icon}</span> {stat.label}</dt>
      <dd>{stat.value}{!!stat.delta && <small className={stat.delta > 0 ? 'text-green-300' : 'text-orange-300'}>
        {' ('}{stat.delta > 0 ? '+' : ''}{stat.delta}{stat.suffix}{')'}
      </small>}</dd>
    </div>)}
  </dl>
}
