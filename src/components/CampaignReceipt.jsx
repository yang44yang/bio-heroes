import React from 'react'
import CampaignStars from './CampaignStars'
import './campaign-receipt.css'

const labels = {
  first: ['首次通关', 'First clear'],
  three: ['首次三星', 'First 3 stars'],
  chapter: ['全章通关', 'Chapter clear'],
  stars30: ['累计 30 星', '30 stars total'],
  stars45: ['累计 45 星', '45 stars total'],
}

export default function CampaignReceipt({ receipt, onNextStage, lang }) {
  const en = lang === 'en'
  const { stars, coins, diamonds, awards, next } = receipt
  const total = ({ coins, diamonds }) => [
    coins && `+${coins} ${en ? 'coins' : '金币'}`,
    diamonds && `+${diamonds} ${en ? 'diamonds' : '钻石'}`,
  ].filter(Boolean).join(' · ')
  const stage = next?.stage
  return <>
    <section role="status" data-campaign-receipt>
      <p className="campaign-stars">
        <CampaignStars stars={stars} />
        {en ? 'Stars this battle' : '本局星数'} {stars}/3
      </p>
      {coins || diamonds ? <>
        <p className="campaign-total">
          {en ? 'Added to wallet' : '本次到账'} <strong>{total(receipt)}</strong>
        </p>
        {awards?.filter(a => a.coins || a.diamonds).map(award =>
          <p className="campaign-award" key={award.kind}>
            <span>{labels[award.kind][en ? 1 : 0]}</span><span>{total(award)}</span>
          </p>)}
      </> : <p>{en ? 'No new reward this battle.' : '本局没有新增奖励。'}</p>}
      {receipt.badges?.length > 0 && <p className="text-xs mt-1">
        {en ? 'New badges · ' : '新徽章 · '}
        {receipt.badges.map(badge => en ? badge.icon : badge.name).join(en ? ' ' : '、')}
      </p>}
      {receipt.chapterReward?.title && <p>{en ? 'Scientist title unlocked!' : '解锁「科学家」称号！'}</p>}
    </section>
    {stage && onNextStage && <button type="button" data-next-campaign={stage.id}
      onClick={() => onNextStage(next)}>
      {en ? <>Next stage →<span className="block text-sm">{stage.nameEn || stage.name}</span></>
        : <>下一关 · {stage.name} →</>}
    </button>}
  </>
}
