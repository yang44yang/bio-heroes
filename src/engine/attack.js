import { applyCardDamage, calcLeaderDamage, damageTargetSlot } from '../utils/damage.js'
import { attackTargetBlocker } from '../utils/guardSkill.js'
import { resolveLeaderDamage } from './battleReducer.js'
import { aggregateCombatMods, resolveCardCombat, settleCombatHit } from './combat.js'
import { applyFieldAura, countFieldAuras } from './fieldAuras.js'
import { triggerSkills } from './skillTriggers.js'

// 选靶与正式攻击共用技能上下文。只有预览传入 previewRisks，随机技能只登记可能性。
export function planAttack({ attackerField, defenderField, atkSlot, defSlot, awakenOpts = {}, previewRisks }) {
  const attacker = attackerField[atkSlot]
  if (defSlot === -1) {
    const atkEvents = triggerSkills('onAttack', {
      attacker, target: 'leader', damageMultiplier: 1, friendlyField: attackerField, previewRisks,
    })
    const mods = aggregateCombatMods(atkEvents)
    const damage = calcLeaderDamage(attacker, {
      ...awakenOpts, damageMultiplier: (awakenOpts.damageMultiplier || 1) * mods.damageMultiplier,
    })
    return { events: atkEvents, damage }
  }
  const defender = defenderField[defSlot]
  const attack = triggerSkills('onAttack', {
    attacker, defender, target: 'card', defSlot, enemyField: defenderField, friendlyField: attackerField, previewRisks,
  })
  const hit = triggerSkills('onHit', { attacker, defender, attackerField, previewRisks })
  const events = [...attack, ...hit]
  const mods = aggregateCombatMods(events)
  const outcome = resolveCardCombat({ attacker, defender, awakenOpts, mods, attackerField, defenderField })
  return { events, mods, outcome }
}

// 互击前的吸血、自伤、反弹和属性变化也会影响本次剩余生命。
export function applyVitalEvent(evt, friendlySetter, enemySetter) {
  switch (evt.type) {
    case 'HEAL': {
      friendlySetter(prev => {
        const next = prev.map(c => c ? { ...c } : null)
        const target = next.find(c => c && c.uid === evt.targetUid)
        if (target) {
          target.currentHp = Math.min(target.maxHp, target.currentHp + evt.amount)
        }
        return next
      })
      break
    }
    case 'BUFF': {
      // _side='enemy' → 作用敌方场（ATK 减益）；否则友方（增益）。
      // 与 APPLY_STATUS / REMOVE_STATUS 一致按 _side 路由，否则减益会在己方场找不到目标而空转。
      const buffSetter = evt._side === 'enemy' ? enemySetter : friendlySetter
      buffSetter(prev => {
        const next = prev.map(c =>
          c ? { ...c, statuses: c.statuses ? [...c.statuses] : [] } : null
        )
        const target = next.find(c => c && c.uid === evt.targetUid)
        if (target && evt.stat === 'atk') {
          // 实际增减量（ATK 不低于 0，避免负值与回退超调）
          const before = target.atk
          target.atk = Math.max(-(target.fieldAura?.atk ?? 0), target.atk + evt.amount)
          const delta = target.atk - before
          // 时限（evt.turns）：加 atk_boost status，回合结束 processStatuses 按实际 delta 回退，
          // 防永久叠加（与事件卡 buff 同款）。无 turns 保持永久（吞噬成长 / Gene Edit / permanent_debuff）。
          if (evt.turns && delta !== 0) {
            target.statuses.push({
              type: 'atk_boost',
              amount: delta,
              turnsLeft: evt.turns,
              source: evt.source,
            })
          }
        } else if (target && evt.stat === 'hp') {
          // HP 永久 buff(基因治疗·基因修正)：同时提升 maxHp 上限和 currentHp 当前值。
          // 不支持 turns(没引入 hp_boost status)；若未来需要回合限定 HP buff 再扩展。
          const baseMax = target.maxHp || target.hp || 0
          target.maxHp = Math.max(0, baseMax + evt.amount)
          target.currentHp = Math.max(0, (target.currentHp || 0) + evt.amount)
        }
        return next
      })
      break
    }
    case 'AOE_DAMAGE': {
      // 默认打敌方(enemySetter)。反击(_side==='attacker', 荆棘反击/海葵刺)打"攻击者"那方 → friendlySetter
      // （攻击者所在场 = 本次 applySkillEvents 的 friendly 那一方，见 onHit 触发点）。其它 AOE_DAMAGE 无此标记，行为不变。
      const dmgSetter = evt._side === 'attacker' ? friendlySetter : enemySetter
      dmgSetter(prev => {
        const slot = damageTargetSlot(prev, evt)
        if (!prev[slot]) return prev
        const next = [...prev]
        const raw = evt.rawDamage ?? evt.damage
        next[slot] = evt.respectShield ? settleCombatHit(prev[slot], raw).card : applyCardDamage(prev[slot], raw)
        return next
      })
      break
    }
  }
}

export function prepareHit(original, changes, slot, damage, ignoreShield) {
  const resolve = field => {
    const before = changes.reduce((current, update) => update(current), field)
    if (before[slot]?.uid !== original[slot].uid) return { field: before }
    const hit = settleCombatHit(before[slot], damage, ignoreShield)
    // 飘字只显示本次互击扣掉的生命。穿透等技能仍单独结算溢出伤害。
    const hpLost = before[slot].currentHp - hit.card.currentHp
    return { ...hit, hpLost, field: before.map((c, i) => i === slot ? hit.card : c) }
  }
  const hit = resolve(original)
  // Preserve any earlier queued field update when React batches two actions.
  return { ...hit, update: current => current === original ? hit.field : resolve(current).field }
}

// 只读双方公开场面，不读取手牌、题目或未来随机数。每个目标独立预演首次攻击。
export function previewAttack(battle, atkSlot, defSlot) {
  const { playerField, enemyField, enemyLeaderHp, enemyLeaderShield = 0 } = battle
  const attacker = playerField[atkSlot]
  if (!attacker || attacker.currentHp <= 0 || attackTargetBlocker(enemyField, attacker, defSlot)) return null
  if (attacker.statuses?.some(s => s.type === 'confused') &&
      playerField.some(c => c && c.uid !== attacker.uid && c.currentHp > 0)) {
    return { redirected: true }
  }

  // Hyperspeed Dash / Silent Dive 会在攻击者身上标记首次出击。
  const attackerField = playerField.map(c => c && { ...c })
  const defenderField = enemyField.map(c => c && { ...c })
  const previewRisks = new Set()
  const { events, damage, mods, outcome } = planAttack({
    attackerField, defenderField, atkSlot, defSlot, previewRisks,
    awakenOpts: { scientist: !!battle.scientistMode?.active },
  })
  if (defSlot === -1) {
    const after = resolveLeaderDamage({ leaderHp: enemyLeaderHp, leaderShield: enemyLeaderShield }, damage)
    return { loss: enemyLeaderHp - after.leaderHp, remaining: attacker.currentHp, lethal: after.leaderHp === 0, risks: [...previewRisks] }
  }

  const atkChanges = [], defChanges = []
  for (const evt of events) applyVitalEvent(evt, fn => atkChanges.push(fn), fn => defChanges.push(fn))
  const defender = prepareHit(defenderField, defChanges, defSlot, outcome.rawAtkDmg, mods.ignoreShield)
  const self = prepareHit(attackerField, atkChanges, atkSlot, outcome.rawDefDmg)
  // 击倒光环来源会释放被压低的生命。击杀回血量和实战一样从交手前的卡计算。
  // 后续死亡连锁由实战提交后处理，不在选靶时执行。
  const after = applyFieldAura(self.card, countFieldAuras(defender.field))
  let remaining = after.currentHp
  if (defender.card.currentHp === 0) {
    const killEvents = triggerSkills('onKill', {
      attacker: attackerField[atkSlot], defender: defenderField[defSlot], defSlot,
      friendlyField: attackerField, friendlyFieldRaw: attackerField, enemyField: defenderField,
      overflow: Math.max(0, outcome.atkDmg - defenderField[defSlot].currentHp), previewRisks,
    })
    let allies = [...self.field]
    allies[atkSlot] = after
    for (const evt of killEvents) {
      if (evt.type === 'HEAL') applyVitalEvent(evt, update => { allies = update(allies) })
    }
    remaining = allies[atkSlot].currentHp
  }
  return {
    loss: enemyField[defSlot].currentHp - defender.card.currentHp,
    remaining,
    lethal: defender.card.currentHp === 0 && !previewRisks.has('dodge'),
    risks: [...previewRisks],
  }
}
