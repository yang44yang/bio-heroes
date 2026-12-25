// Two short lines share the attack strip. Do not expose the opponent's draws.
export function enemyActionText(step, lang) {
  const en = lang === 'en'
  const name = unit => ((en && unit?.nameEn) || unit?.name || '').replace(/^SP[·:]\s*/, '').split(/[·:]/)[0].trim()
  const { card, target, count, loss, down, hp } = step
  const who = name(target)
  if (step.kind === 'pass') return [en ? 'Your opponent played no cards this turn.' : '对手这回合没有出牌。']
  if (step.kind === 'bank') return [en ? `Opponent used ${step.amount} saved energy.` : `对手取出了存好的 ${step.amount} 点能量。`]
  if (step.kind === 'play') return [
    en ? `Opponent played ${name(card)}` : `对手派出${name(card)}`,
    en ? `Entered slot ${step.slots[0] + 1}` : `放在第 ${step.slots[0] + 1} 格`,
  ]
  if (step.kind === 'poison') {
    const ours = step.side === 'player'
    const owner = en ? (ours ? 'Your ' : 'Opposing ') : (ours ? '我方' : '对方')
    const position = step.slots[0] + 1
    const result = down ? (en ? 'knocked out' : '毒发倒下') : (en ? `${hp} HP left` : `还剩 ${hp} 点生命`)
    return [
      en ? `${owner}${who} in slot ${position} took poison damage` : `${owner}第 ${position} 格的${who}中毒了`,
      en ? `−${loss} HP · ${result}` : `生命 −${loss}，${result}`,
    ]
  }

  const title = en ? `Opponent used ${name(card)}` : `对手使用「${name(card)}」`
  const noTarget = en ? 'No matching target' : '没有合适的目标'
  if (step.poison) {
    const { damage, turnsLeft } = step.poison
    return [title, en ? `${who} poisoned · −${damage} HP at the end of your next ${turnsLeft} turns`
      : `${who}中毒，你的回合结束时生命 −${damage}，持续 ${turnsLeft} 回合`]
  }
  if (step.drawn != null) return [title, en ? `Opponent drew ${step.drawn}` : `对手抽了 ${step.drawn} 张牌`]
  if (card.effectTarget === 'self_energy') return [title, en ? `Opponent gained ${step.energy} energy` : `对手获得 ${step.energy} 点能量`]
  if (card.effectTarget === 'all_enemy_damage') {
    if (!count) return [title, en ? 'None of your allies lost HP.' : '我方没有伙伴损失生命。']
    const team = who || (en ? `${count} allies together` : `我方 ${count} 位伙伴合计`)
    const ko = down ? (en ? ` · ${down} KO` : `，${down} 位倒下`) : ''
    return [title, en ? `${team} −${loss} HP${ko}` : `${team}生命 −${loss}${ko}`]
  }
  if (card.effectTarget.startsWith('all_friendly')) {
    const changes = []
    if (count) {
      const team = who || (en ? `${count} opposing allies` : `对方 ${count} 位伙伴`)
      const turns = card.effectTurns || 1
      changes.push(en ? `${team} +${card.effectValue} ATK for ${turns} ${turns === 1 ? 'turn' : 'turns'}`
        : `${team}攻击 +${card.effectValue}，持续 ${turns} 回合`)
    }
    if (loss) changes.push(en ? `−${loss} HP in total` : `全队共损失 ${loss} 点生命`)
    if (step.bank > 0) changes.push(en ? `Saved ${step.bank} energy` : `存入 ${step.bank} 点能量`)
    if (step.energy > 0) changes.push(en ? `+${step.energy} energy` : `能量 +${step.energy}`)
    return [title, changes.join(' · ') || noTarget]
  }
  if (!target) return [title, noTarget]
  switch (card.effectTarget) {
    case 'one_ally_body_shield':
      return [title, en ? `${who} +${card.effectValue} shield` : `${who}获得 ${card.effectValue} 点护盾`]
    case 'one_ally_pathogen_immune_tech':
      return [title, en ? `${who} blocks Tech damage until their next turn` : `${who}免疫科技伤害，直到对手下回合`]
    case 'one_ally_heal':
      return [title, en ? `${who} recovered ${step.heal} HP` : `${who}恢复 ${step.heal} 点生命`]
    case 'one_ally_pathogen_mutate':
      return [title, en ? `${who} now has ${step.atk} ATK, ${hp} HP` : `${who}变为攻击 ${step.atk}，生命 ${hp}`]
    case 'destroy_enemy_low_hp':
      return [title, en ? `${who} was knocked out` : `${who}被击倒了`]
    case 'revive_body_from_discard':
      return [title, en ? `${who} returned with ${hp} HP` : `${who}复活了，生命 ${hp}`]
    default:
      return [title, en ? `${who} returned to their hand` : `${who}回到了对手的手牌里`]
  }
}
