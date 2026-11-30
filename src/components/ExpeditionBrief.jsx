import React from 'react'
import { deepPressureLoss } from '../engine/stageRules'
import { useLanguage } from '../i18n/LanguageContext'

export default function ExpeditionBrief({ config, battle, hand, selected, endPlayLabel, aiming, hasGuard }) {
  const { lang, cardName } = useLanguage()
  if (battle.phase === 'init') return null
  const en = lang === 'en'
  const shortName = card => cardName(card).split(/[·:]/)[0]
  const pressure = config.stageRule === 'deep_sea_pressure'
  const lantern = config.stageId === 'stage_5_2'
  const pair = config.deck.slice(0, 2)
  const onField = battle.playerField.filter(c => c?.currentHp > 0 && pair.includes(c.id))
  const partner = onField.length > 0 && hand.find(c => pair.includes(c.id) && !onField.some(unit => unit.id === c.id) && c.cost <= battle.playerEnergy)
  let note = en ? 'Defeat the enemy leader to finish this dive.' : '击败敌方主将，完成这一站。'

  if (lantern && battle.phase === 'battle' && hasGuard) {
    if (aiming) note = en ? 'The anglerfish guards its team. Tap it.' : '安康鱼守护着队友，点它。'
    else if (battle.playerField.some((c, i) => c && battle.canAttack(i))) {
      note = en ? 'Choose an ally that can attack, then tap the guarding anglerfish.' : '选一张能攻击的我方卡，再点守护中的安康鱼。'
    } else note = en ? 'Your attacks are finished. End the turn.' : '我方已经攻击完了，可以结束回合。'
  } else if (pressure && selected && battle.phase === 'main') {
    note = <span data-pressure-forecast>{shortName(selected)} · {en ? 'Attack after pressure' : '下回合水压后攻击'} {selected.atk} → {selected.atk - deepPressureLoss(selected)}</span>
  } else if (battle.turn === 1 && battle.phase === 'main' && selected) {
    note = en ? 'Choose an empty slot on your side.' : '点一个我方空位让它出场。'
  } else if (battle.turn === 1 && battle.phase === 'main' && partner) {
    note = en ? `Try playing ${shortName(partner)} in another empty slot.` : `再点${shortName(partner)}，把它放进另一个空位。`
  } else if (battle.turn === 1 && battle.phase === 'main' && !onField.length && hand.slice(0, 2).every(c => c.cost <= battle.playerEnergy)) {
    note = (en ? config.briefEn : config.brief).replace('{attack}', endPlayLabel)
  } else if (battle.turn === 1 && battle.phase === 'main' && pair.every(id => onField.some(c => c.id === id))) {
    note = (en ? config.readyBriefEn : config.readyBrief).replace('{attack}', endPlayLabel)
  } else if (pressure && onField.length > 0) {
    note = onField.map(card => {
      const reading = card.pressureReading
      if (!reading) return en ? `${shortName(card)}: check next turn.` : `${shortName(card)}刚上场，下回合再看。`
      return en ? `${shortName(card)} after pressure: ${reading.before} → ${reading.after}.`
        : `${shortName(card)}受压前后：${reading.before} → ${reading.after}。`
    }).join(en ? ' ' : '')
  } else if (lantern && hasGuard) {
    note = en ? 'The anglerfish is guarding the enemy team.' : '安康鱼正在守护敌方队伍。'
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
