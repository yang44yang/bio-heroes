import { applyCardDamage } from '../utils/damage.js'

/**
 * 状态效果系统 — 中毒 / 护盾 / 沉睡
 * Bio Heroes 生物英雄传 — Sprint 3
 *
 * 每张场上卡牌可以有 statuses[] 数组
 * 每回合结束时调用 processStatuses 处理一次
 */

export function isResistanceProtection(status) {
  return status.type === 'immune_tech' && status.source === 'event_drug_resistance'
}

function ticksAfterDefending(status) {
  return isResistanceProtection(status) || status.type === 'stealth'
}

export function afterDefendingTurn(card) {
  if (!card?.statuses?.some(ticksAfterDefending)) return card
  const statuses = card.statuses.flatMap(status => {
    if (!ticksAfterDefending(status)) return [status]
    if (status.turnsLeft > 1) return [{ ...status, turnsLeft: status.turnsLeft - 1 }]
    return []
  })
  return { ...card, statuses }
}

/** 处理己方回合末的状态，更新卡牌并返回实际发生的事件。 */
export function processStatuses(card) {
  if (!card || !card.statuses || card.statuses.length === 0) return []

  const events = []
  const remaining = []

  for (const status of card.statuses) {
    if (ticksAfterDefending(status)) {
      remaining.push(status)
      continue
    }
    switch (status.type) {
      case 'poison': {
        if (card.currentHp <= 0) break // 同一张卡的多层毒只会击倒一次。
        const hit = applyCardDamage(card, status.damage)
        const saved = hit.statuses !== card.statuses
        const lost = card.currentHp - hit.currentHp
        card.currentHp = hit.currentHp
        card.statuses = hit.statuses
        // 毒发致死也要说出来：死卡由提交后 effect 静默清场，没这半句玩家只看到卡凭空消失
        const lethal = card.currentHp <= 0
        events.push({
          type: 'POISON_TICK',
          target: card.name,
          targetUid: card.uid,
          targetNameEn: card.nameEn,
          damage: lost,
          hp: card.currentHp,
          lethal,
          message: `🟢 ${card.name} 中毒！损失 ${lost} HP${lethal ? ' → 毒发倒下！' : saved ? ' → 群体免疫，保留 1 HP！' : ''}`,
        })
        if (status.turnsLeft > 1) {
          remaining.push({ ...status, turnsLeft: status.turnsLeft - 1 })
        }
        break
      }

      case 'shield':
        // 护盾不按回合消耗，被攻击时消耗
        remaining.push(status)
        break

      case 'sleep': {
        if (status.turnsLeft > 1) {
          remaining.push({ ...status, turnsLeft: status.turnsLeft - 1 })
          events.push({
            type: 'SLEEP_TICK',
            target: card.name,
            message: `😴 ${card.name} 还在沉睡中...（剩余${status.turnsLeft - 1}回合）`,
          })
        } else {
          events.push({
            type: 'SLEEP_CLEAR',
            target: card.name,
            message: `⏰ ${card.name} 醒来了！`,
          })
        }
        break
      }

      case 'immune': {
        if (status.turnsLeft > 1) {
          remaining.push({ ...status, turnsLeft: status.turnsLeft - 1 })
        } else {
          events.push({
            type: 'IMMUNE_CLEAR',
            target: card.name,
            message: `🛡️ ${card.name} 的免疫状态结束了`,
          })
        }
        break
      }

      case 'immune_tech': {
        // 科技免疫通常持续到战斗结束（turnsLeft=99），但仍支持回合递减
        if (status.turnsLeft > 1) {
          remaining.push({ ...status, turnsLeft: status.turnsLeft - 1 })
        } else {
          events.push({
            type: 'IMMUNE_TECH_CLEAR',
            target: card.name,
            message: `⚗️ ${card.name} 不再免疫科技系伤害`,
          })
        }
        break
      }

      case 'deep_pressure': {
        // 深海压力：持续存在，不递减（turnsLeft=99）
        remaining.push(status)
        break
      }

      case 'swift_boost': {
        // 迅击临时加成（Sprint 24 Omniscient Eye）— 按回合递减
        if (status.turnsLeft > 1) {
          remaining.push({ ...status, turnsLeft: status.turnsLeft - 1 })
        } else {
          events.push({
            type: 'SWIFT_CLEAR', target: card.name,
            message: `⚡ ${card.name} 的迅击效果消失了`,
          })
        }
        break
      }

      case 'herd_immunity': {
        // 毒发可能消耗这次保护，处理完所有状态再保留剩余次数。
        break
      }

      case 'marked': {
        // 标记状态（Sprint 23 Phase 2）— 不递减，持续到卡死亡
        remaining.push(status)
        break
      }

      case 'confused': {
        // Sprint 26: 心智操控（弓形虫 Behavior Override）
        // 攻击时改为攻击随机友方，按回合递减
        if (status.turnsLeft > 1) {
          remaining.push({ ...status, turnsLeft: status.turnsLeft - 1 })
          events.push({
            type: 'CONFUSED_TICK', target: card.name,
            message: `🧠 ${card.name} 仍处于混乱状态...（剩余${status.turnsLeft - 1}回合）`,
          })
        } else {
          events.push({
            type: 'CONFUSED_CLEAR', target: card.name,
            message: `💡 ${card.name} 恢复了理智！`,
          })
        }
        break
      }

      case 'atk_boost': {
        // ATK 临时加成（如食物链爆发 / 免疫应答）— 按回合递减
        // buff 时已经把 amount 加到 card.atk，到期时减回去
        if (status.turnsLeft > 1) {
          remaining.push({ ...status, turnsLeft: status.turnsLeft - 1 })
        } else {
          // The board reapplies its aura after this update. Clamp the underlying ATK.
          card.atk = Math.max(-(card.fieldAura?.atk ?? 0), card.atk - status.amount)
          events.push({
            type: 'ATK_BOOST_CLEAR',
            target: card.name,
            message: `💪 ${card.name} 的攻击加成（+${status.amount}）消失了`,
          })
        }
        break
      }

      case 'ecosystem_shelter': {
        // 生态庇护时限（Sprint 25 SP·远古世界树）— 按回合递减
        if (status.turnsLeft > 1) {
          remaining.push({ ...status, turnsLeft: status.turnsLeft - 1 })
        } else {
          events.push({
            type: 'ECOSYSTEM_SHELTER_CLEAR', target: card.name,
            message: `🌳 ${card.name} 的万灵庇护结束了`,
          })
        }
        break
      }

      default:
        remaining.push(status) // 未知状态保留
    }
  }

  card.statuses = remaining.concat(card.statuses.filter(s => s.type === 'herd_immunity'))
  return events
}

const negativeTypes = new Set(['poison', 'sleep', 'deep_pressure', 'marked', 'confused', 'event_debuff'])
export function isNegativeStatus(status) {
  return negativeTypes.has(status.type) || (status.type === 'atk_boost' && status.amount < 0)
}

/**
 * 移除负面状态
 * @param {Object} card - 场上卡牌
 * @param {string} filter - 'poison' | 'all_negative' | 'one_random'
 * @returns {Array} 被移除的状态名列表（供日志使用）
 */
export function removeNegativeStatuses(card, filter) {
  if (!card || !card.statuses || card.statuses.length === 0) return []

  let matches
  if (filter === 'poison') matches = card.statuses.filter(s => s.type === 'poison')
  else if (filter === 'all_negative' || filter === 'one_random') matches = card.statuses.filter(isNegativeStatus)
  else return []
  if (!matches.length) return []
  if (filter === 'one_random') matches = [matches[Math.floor(Math.random() * matches.length)]]

  for (const s of matches) {
    if (s.type === 'atk_boost') card.atk -= s.amount
    if (s.type === 'event_debuff' && s.stat === 'atk') card.atk += s.amount || 0
    if (s.type === 'deep_pressure') card.atk += s.amount ?? 500
  }
  card.statuses = card.statuses.filter(s => !matches.includes(s))
  return matches.map(s => s.type)
}

/**
 * 护盾伤害吸收（在伤害计算后、扣 HP 前调用）
 * @param {Object} card - 受伤的卡牌
 * @param {number} incomingDamage - 原始伤害
 * @returns {number} 实际伤害（扣除护盾后）
 */
export function applyShieldAbsorb(card, incomingDamage) {
  if (!card.statuses) return incomingDamage
  let remaining = incomingDamage
  card.statuses = card.statuses.filter(status => {
    if (status.type !== 'shield' || remaining <= 0) return true
    if (status.amount >= remaining) {
      status.amount -= remaining
      remaining = 0
      return true
    }
    remaining -= status.amount
    return false
  })
  return remaining
}
