import { applyCardDamage } from '../utils/damage.js'
import { withVisibleAttack } from '../engine/fieldAuras.js'

// Bio Heroes 生物英雄传 — 环境事件数据
// 每 3 回合随机触发一个，不重复最近 2 个
// 设计原则：调味料而非决定因素，不让任何一方直接获胜或必败

// Only deterministic attack events expose a preview. In particular, opening
// the modal must never pick (or re-roll) the targets of a random mutation.
function attackEvent(event, reductionFor) {
  function apply(playerField, enemyField) {
    const changes = []
    const process = (field, side) => field.map((card, slot) => {
      if (!card || card.currentHp <= 0) return card
      const loss = reductionFor(card, field)
      if (loss <= 0) return card
      const next = withVisibleAttack(card, card.atk - loss)
      changes.push({ side, slot, name: card.name, nameEn: card.nameEn, before: card.atk, after: next.atk })
      if (event.duration) {
        // Cleanse and expiry restore the actual change before aura projection.
        const amount = loss + (card.fieldAura?.atk ?? 0) - (next.fieldAura?.atk ?? 0)
        next.statuses = [...(card.statuses || []), {
          type: 'event_debuff', event: event.id, stat: 'atk', amount, turnsLeft: event.duration,
        }]
      }
      return next
    })
    return {
      playerField: process(playerField, 'player'), enemyField: process(enemyField, 'enemy'),
      changes, affected: changes.map(change => change.name),
    }
  }
  return { ...event, apply, preview: (player, enemy) => apply(player, enemy).changes }
}

// One environment round includes both players' actions. After a cleanse the
// status is already gone, so it can never refund the same attack twice.
export function tickEnvironmentDebuffs(field) {
  const isPenalty = status => status.type === 'event_debuff' && status.stat === 'atk'
  if (!field.some(card => card?.statuses?.some(isPenalty))) return field
  return field.map(card => {
    if (!card?.statuses?.some(isPenalty)) return card
    let atk = card.atk
    const statuses = card.statuses.flatMap(status => {
      if (!isPenalty(status)) return [status]
      if (status.turnsLeft > 1) return [{ ...status, turnsLeft: status.turnsLeft - 1 }]
      atk += status.amount || 0
      return []
    })
    return { ...card, atk, statuses }
  })
}

const environmentEvents = [
  attackEvent({
    id: "global_warming",
    name: "全球变暖",
    nameEn: "Global Warming",
    emoji: "🌡️",
    description: "场上的自然系卡攻击 -20%，持续 2 回合",
    descriptionEn: "Nature cards on the field lose 20% attack for 2 turns.",
    scienceNote: "全球平均温度每升高1°C，就会有大量物种面临灭绝风险。珊瑚礁、北极熊、企鹅都是气候变化的受害者。",
    scienceNoteEn: "As Earth warms, many species are at greater risk of extinction. Coral reefs, polar bears and penguins are among those affected.",
    duration: 2,
  }, card => card.faction === 'nature' ? Math.round(card.atk / 5) : 0),

  {
    id: "virus_outbreak",
    name: "病毒爆发",
    emoji: "🦠",
    description: "无人体系卡的一方队长每回合 -500 HP，持续 2 回合",
    scienceNote: "免疫系统是我们对抗病原体的防线。没有白细胞和抗体的保护，即使普通感冒也可能致命。",
    duration: 2,
    // This event is handled specially in useBattle (checks for body faction presence)
    apply(playerField, enemyField) {
      const playerHasBody = playerField.some(c => c && c.currentHp > 0 && c.faction === 'body')
      const enemyHasBody = enemyField.some(c => c && c.currentHp > 0 && c.faction === 'body')
      return { playerHasBody, enemyHasBody, affected: [] }
    },
  },

  attackEvent({
    id: "storm",
    name: "暴风雨",
    nameEn: "Storm",
    emoji: "🌧️",
    description: "场上除自然系以外的卡攻击 -10%，持续 1 回合",
    descriptionEn: "All cards on the field except Nature cards lose 10% attack for 1 turn.",
    scienceNote: "暴风雨是地球水循环的重要环节。植物和动物经过亿万年的进化，已经适应了恶劣天气。",
    scienceNoteEn: "Storms are part of Earth's water cycle. Over millions of years, plants and animals have adapted to rough weather.",
    duration: 1,
  }, card => card.faction === 'nature' ? 0 : Math.round(card.atk / 10)),

  {
    id: "wildfire",
    name: "森林大火",
    emoji: "🔥",
    description: "自然系卡 -1500 HP，病原系不受影响",
    scienceNote: "森林大火虽然可怕，但也是自然循环的一部分。许多植物种子需要火的高温才能发芽，火烧后的土地反而更加肥沃。",
    duration: 0, // instant
    apply(playerField, enemyField) {
      const affected = []
      const process = (field) => field.map(c => {
        if (!c || c.currentHp <= 0 || c.faction !== 'nature') return c
        const next = applyCardDamage(c, 1500)
        if (next !== c) affected.push(c.name)
        return next
      })
      return { playerField: process(playerField), enemyField: process(enemyField), affected }
    },
  },

  {
    id: "spring",
    name: "春天来了",
    emoji: "🌸",
    description: "全场卡 +500 HP，自然系额外 +1000 HP",
    scienceNote: "春天日照时间变长，温度升高，植物开始光合作用，动物从冬眠中醒来。整个生态系统焕发新生！",
    duration: 0,
    apply(playerField, enemyField) {
      const affected = []
      const process = (field) => field.map(c => {
        if (!c || c.currentHp <= 0 || c.currentHp >= c.maxHp) return c
        const heal = c.faction === 'nature' ? 1500 : 500
        affected.push(c.name)
        return { ...c, currentHp: Math.min(c.maxHp, c.currentHp + heal) }
      })
      return { playerField: process(playerField), enemyField: process(enemyField), affected }
    },
  },

  attackEvent({
    id: "habitat_destruction",
    name: "栖息地破坏",
    nameEn: "Habitat Loss",
    emoji: "🏭",
    description: "每边当前生命最高的那张卡，攻击 -500，最低降到 500。攻击原本就不超过 500 的卡不变。",
    descriptionEn: "The card with the most health on each side loses 500 attack, down to a minimum of 500. Cards at or below 500 stay unchanged.",
    scienceNote: "人类活动导致的栖息地破坏是生物多样性丧失的最大原因。每年有数千种物种因为失去家园而走向灭绝。越是站在食物链顶端的动物，往往越容易受到栖息地破坏的影响——因为它们需要最大的活动范围。",
    scienceNoteEn: "Habitat loss can leave animals without a home. Animals at the top of the food chain often need lots of space to find food.",
    duration: 0,
  }, (card, field) => {
    const strongest = field.reduce((best, c) => c?.currentHp > (best?.currentHp ?? 0) ? c : best, null)
    return card === strongest ? Math.min(500, card.atk - 500) : 0
  }),

  {
    id: "symbiosis",
    name: "共生效应",
    emoji: "🤝",
    description: "场上有不同阵营的卡时，每张卡回复 400 HP",
    scienceNote: "共生是自然界最美妙的关系之一！小丑鱼住在海葵里互相保护，犀牛鸟帮犀牛清除寄生虫，人体肠道里的细菌帮我们消化食物。",
    duration: 0,
    apply(playerField, enemyField) {
      const affected = []
      const process = (field) => {
        const alive = field.filter(c => c && c.currentHp > 0)
        const factions = new Set(alive.map(c => c.faction))
        if (factions.size < 2) return field
        return field.map(c => {
          if (!c || c.currentHp <= 0 || c.currentHp >= c.maxHp) return c
          affected.push(c.name)
          return { ...c, currentHp: Math.min(c.maxHp, c.currentHp + 400) }
        })
      }
      return { playerField: process(playerField), enemyField: process(enemyField), affected }
    },
  },

  {
    id: "gene_mutation",
    name: "基因突变",
    emoji: "🧪",
    description: "双方各随机一张卡 ATK ×1.5, HP ×0.7",
    scienceNote: "基因突变是进化的引擎！大多数突变是中性的，但偶尔会产生有利或有害的变化。没有突变，就没有地球上丰富多彩的生命。",
    duration: 0,
    apply(playerField, enemyField) {
      const affected = []
      const mutate = (field) => {
        const alive = field.map((c, i) => c && c.currentHp > 0 ? i : -1).filter(i => i >= 0)
        if (alive.length === 0) return field
        const idx = alive[Math.floor(Math.random() * alive.length)]
        return field.map((c, i) => {
          if (i !== idx || !c) return c
          const newAtk = Math.ceil(c.atk * 1.5 / 500) * 500
          const newHp = Math.max(500, Math.floor(c.currentHp * 0.7 / 500) * 500)
          const newMax = Math.max(500, Math.floor(c.maxHp * 0.7 / 500) * 500)
          if (newAtk === c.atk && newHp === c.currentHp && newMax === c.maxHp) return c
          affected.push(c.name)
          return { ...c, atk: newAtk, currentHp: newHp, maxHp: newMax }
        })
      }
      return { playerField: mutate(playerField), enemyField: mutate(enemyField), affected }
    },
  },
]

export default environmentEvents

/**
 * Pick a random event, avoiding the last N events
 * @param {string[]} recentIds - recently triggered event ids
 * @returns event object
 */
export function pickRandomEvent(recentIds = []) {
  const pool = environmentEvents.filter(e => !recentIds.includes(e.id))
  if (pool.length === 0) return environmentEvents[Math.floor(Math.random() * environmentEvents.length)]
  return pool[Math.floor(Math.random() * pool.length)]
}
