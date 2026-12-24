import eventCards from '../data/eventCards.js'
import tags from './cardTags.zh.json' with { type: 'json' }

const ranks = { R: '普通', SR: '稀有', SSR: '史诗', SP: '觉醒' }

export function rarityName(rank, lang) {
  return lang === 'en' ? rank : ranks[rank] || rank
}

export function cardTagName(tag, lang) {
  return lang === 'en' ? tag.replaceAll('_', ' ') : tags[tag] || tag
}

// Rules, live messages and older match snapshots share these printed terms.
// Only translate the display text, so saved card IDs and skill keys stay usable.
const terms = new Map(Object.entries({
  ...ranks, SP: '觉醒卡', HP: '生命', ATK: '攻击', cost: '费用', PB: '蓄能槽',
  stealth: '隐身', marked: '标记', confused: '混乱', immune: '免疫伤害',
  immune_tech: '免疫科技伤害', swift_boost: '迅击', atk_boost: '攻击提升',
  deep_pressure: '深海水压', ecosystem_shelter: '生态庇护', global_warming: '全球变暖', storm: '暴风雨',
  ...Object.fromEntries(eventCards.map(card => [card.id, card.name])),
}))

export function chineseGameText(text) {
  if (!text) return text
  return text.replace(/Power Bank/g, '蓄能槽')
    .replace(/SP\s*觉醒/g, '觉醒')
    .replace(/SP\s*卡/g, '觉醒卡')
    .replace(/SP·/g, '觉醒·')
    .replace(/[a-z_]+/gi, word => terms.get(word) || terms.get(word.toUpperCase()) || word)
}
