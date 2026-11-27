import React from 'react'
import { GRADUATION_REWARD } from '../../data/tutorialData'
import { useLanguage } from '../../i18n/LanguageContext'
import coinArt from './rewards/coins.webp'
import drawArt from './rewards/specimen-pack.webp'

const tickets = [
  { label: 'tutorial.completionBonus', note: 'tutorial.completionNote', amount: GRADUATION_REWARD.bonusCoins, art: coinArt },
  { label: 'tutorial.drawReward', note: 'tutorial.drawBonus', amount: GRADUATION_REWARD.drawCoins, art: drawArt },
]

export default function GraduationPage({ artwork, claimed, returnToCampaign, onFinish }) {
  const { t } = useLanguage()
  const homeAction = claimed ? 'tutorial.returnHome' : 'tutorial.claimAndReturnHome'
  const campaignAction = claimed ? 'tutorial.returnCampaign' : 'tutorial.claimAndReturnCampaign'

  return (
    <main className="graduation">
      <article className="graduation-sheet" aria-labelledby="graduation-title">
        <img className="graduation-art" src={artwork} alt="" />
        <div className="graduation-entry">
          <h1 id="graduation-title">{t('tutorial.congrats')}</h1>
          <p>{t('tutorial.graduationNote')}</p>
          <section className="graduation-rewards" aria-labelledby="graduation-reward-title">
            <h2 className="sr-only" id="graduation-reward-title">{t('tutorial.graduationRewards')}</h2>
            {claimed && <p className="graduation-claimed">{t('tutorial.rewardReceived')}</p>}
            <dl>
              {tickets.map(({ label, note, amount, art }) => (
                <div className="graduation-ticket" key={label}>
                  <dt>
                    <img src={art} alt="" />
                    <strong>{t(label)}</strong><small>{t(note)}</small>
                  </dt>
                  <dd><b>{amount}</b> {t('tutorial.coinUnit')}</dd>
                </div>
              ))}
            </dl>
          </section>
          <button type="button" onClick={onFinish}>
            {t(returnToCampaign ? campaignAction : homeAction)}<span aria-hidden="true">→</span>
          </button>
        </div>
      </article>
    </main>
  )
}
