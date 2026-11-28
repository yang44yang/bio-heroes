import React from 'react'
import { deepPressureLoss } from '../engine/stageRules'
import { useLanguage } from '../i18n/LanguageContext'

export default function ExpeditionBrief({ config, battle, hand, selected }) {
  const { lang, cardName } = useLanguage()
  const en = lang === 'en'
  const shortName = card => cardName(card).split(/[·:]/)[0]
  const pressure = config.stageRule === 'deep_sea_pressure'
  const pair = config.deck.slice(0, 2)
  const onField = pair.map(id => battle.playerField.find(c => c?.id === id && c.currentHp > 0)).filter(Boolean)
  const partner = onField.length === 1 && hand.find(c => pair.includes(c.id) && c.id !== onField[0].id && c.cost <= battle.playerEnergy)
  let note = en ? 'Defeat the enemy leader to finish this dive.' : '击败敌方主将，完成这一站。'

  if (pressure && selected && battle.phase === 'main') {
    note = <span data-pressure-forecast>{shortName(selected)} · {en ? 'Attack after pressure' : '下回合水压后攻击'} {selected.atk} → {selected.atk - deepPressureLoss(selected)}</span>
  } else if (battle.turn === 1 && battle.phase === 'main' && selected) {
    note = en ? 'Choose an empty slot on your side.' : '点一个我方空位让它出场。'
  } else if (battle.turn === 1 && battle.phase === 'main' && partner) {
    note = en ? `Try playing ${shortName(partner)} in another empty slot.` : `再点${shortName(partner)}，把它放进另一个空位。`
  } else if (battle.turn === 1 && battle.phase === 'main' && !onField.length && hand.slice(0, 2).every(c => c.cost <= battle.playerEnergy)) {
    note = en ? config.briefEn : config.brief
  } else if (battle.turn === 1 && battle.phase === 'main' && onField.length === pair.length) {
    note = en ? config.readyBriefEn : config.readyBrief
  } else if (battle.turn === 2 && pressure && onField.length > 0) {
    note = (en ? 'Attack on the field now: ' : '下潜后，场上攻击为 ') + onField.map(c => shortName(c) + ' ' + c.atk).join(en ? ', ' : '、')
  }
  let observation
  if (config.stageId === 'stage_5_4' && battle.turn === 2) {
    const patient = battle.playerField.find(c => c?.id === config.opening.ally && c.currentHp > 0)
    if (patient) observation = en ? `Octopus HP now: ${patient.currentHp}/${patient.maxHp}. ` : `章鱼现在的生命为 ${patient.currentHp}/${patient.maxHp}。 `
  }
  if (config.stageId === 'stage_5_5' && battle.playerField.some(c => c?.id === 'sperm_whale' && c.currentHp > 0 && c.statuses.some(s => s.type === 'stealth'))) {
    observation = en ? 'The whale is hidden. ' : '抹香鲸正在隐身。'
  }
  return <aside className="ocean-note" aria-live="polite"><strong>{config.number} {config.stageName}</strong>{observation}{note}</aside>
}
