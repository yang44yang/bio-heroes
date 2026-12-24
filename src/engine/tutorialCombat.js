import { resolveCardCombat } from './combat.js'
import { triggerSkills } from './skillTriggers.js'

// 五课使用固定对手。沿用实战的双向伤害和克制，击杀后只需结算存活伙伴自身的永久加攻。
export function resolveTutorialCombat(attacker, defender) {
  const { defActualDmg, atkActualDmg, atkFactionBonus } = resolveCardCombat({ attacker, defender })
  const attackerHp = attacker.currentHp - atkActualDmg
  const defenderHp = defender.currentHp - defActualDmg
  let attackGain = 0
  if (defenderHp <= 0 && attackerHp > 0) {
    for (const event of triggerSkills('onKill', { attacker, defender })) {
      if (event.type === 'BUFF' && event.stat === 'atk' && event.targetUid === attacker.uid && !event.turns) {
        attackGain += event.amount
      }
    }
  }

  return {
    attacker: attackerHp > 0 ? { ...attacker, currentHp: attackerHp, atk: attacker.atk + attackGain } : null,
    defender: defenderHp > 0 ? { ...defender, currentHp: defenderHp } : null,
    damage: defActualDmg,
    counterDamage: atkActualDmg,
    atkFactionBonus,
    attackGain,
  }
}
