import cards from './cards.js'

function shortName(name, en) {
  const card = cards.find(c => c.name === name)
  return (en && card?.nameEn || name).split(/[·:]/)[0]
}

export function expeditionVictoryNote(config, battle, lang) {
  const en = lang === 'en'
  if (config.stageId === 'stage_5_4') {
    const heals = battle.skillEvents.filter(e => e.skillKey === 'Chemosynthetic Bounty' && e.sourceSide !== 'enemy' && e.type === 'HEAL' && e.amount > 0)
    const heal = heals.find(e => e.targetUid !== e.sourceUid) || heals[0]
    if (!heal && config.ownDeck) return en ? 'Your team won at the vents.' : '你带来的队伍赢下了热泉战斗。'
    if (!heal) return en ? 'Next dive, play the tube worm while the injured octopus is on the field. Watch its HP when you end your turn.'
      : '下次试试让管虫和受伤的章鱼一起上场，结束回合时看看章鱼的血条。'
    const target = shortName(heal.target, en)
    const amount = heal.amount.toLocaleString('en-US')
    return en ? `The tube worm restored ${amount} HP to ${target}. ${config.observationEn}`
      : `管虫给${target}补了 ${amount} 生命。${config.observation}`
  }
  if (config.stageId === 'stage_5_5') {
    const echo = battle.skillEvents.find(e => e.skillKey === 'Echo Hunt Strike' && e.type === 'AOE_DAMAGE' && e.damage > 0)
    const squidPresent = battle.enemyField.some(c => c?.id === config.bossPreplaced && c.currentHp > 0)
    const finish = squidPresent
      ? (en ? 'The squid was still on the field when you beat the captain.' : '你击败对方队长时，大王乌贼还在场上。')
      : (en ? 'The giant squid left the field before you won.' : '大王乌贼先退场了，你随后击败了对方队长。')
    if (!echo && config.ownDeck) return finish
    if (!echo) return finish + (en ? ' Next dive, play the whale and see what its echoes find.'
      : '下次试试让抹香鲸出场，看看它用回声找到了谁。')
    const target = shortName(echo.targetName, en)
    const found = en ? `Your whale used echoes to find ${target}. ` : `抹香鲸用回声找到了${target}。`
    const retry = squidPresent ? (en ? ' Next time, try taking on the squid first.' : '下次可以试试先击退乌贼。') : ''
    return found + finish + retry
  }
  return null
}
