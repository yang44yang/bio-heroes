import { starterDeck } from './starterDeck.js'
import { DECK_SIZE, SP_DECK_SIZE, MAX_SAME_CARD, MAX_SAME_SP } from '../data/deckRules.js'

// 上次选中的槽位仅在当前会话里记住。重开游戏仍可用原存档，优先最近保存的卡组。
export function editingSlot(slots, drafts, currentSlot) {
  if (slots[currentSlot] || drafts[currentSlot]) return currentSlot
  let latest = -1
  slots.forEach((slot, i) => {
    if (slot && (latest < 0 || (slot.savedAt || 0) > (slots[latest].savedAt || 0))) latest = i
  })
  return latest >= 0 ? latest : Math.max(0, drafts.findIndex(Boolean))
}

// 十连有可能重复，候选区只放一份，首次收集的排在前面。实际收藏和抽卡记录保持原样。
export function drawChoices(results, collection) {
  const seen = new Set()
  return [...results].sort((a, b) => Number(!!b.isNew) - Number(!!a.isNew)).filter(card => {
    if (!collection?.[card.id] || seen.has(card.id)) return false
    seen.add(card.id)
    return true
  })
}

export function deckChange(deck, card, replaceIndex) {
  const isSp = card.type === 'sp'
  const ids = isSp ? deck.sp : deck.main
  const limit = isSp ? SP_DECK_SIZE : DECK_SIZE
  const max = isSp ? MAX_SAME_SP : MAX_SAME_CARD
  const count = ids.filter(id => id === card.id).length
  if (count >= max) return { kind: 'limit', max }
  if (ids.length >= limit) {
    const removed = ids[replaceIndex]
    if (!removed || removed === card.id) return { kind: 'choose', ids, limit }
    const next = [...ids]
    next[replaceIndex] = card.id
    return { kind: 'swap', ids: next, removed }
  }
  return { kind: 'add', ids: [...ids, card.id] }
}

// 不重排玩家已放下的牌。空位先用初始牌补，缺少礼包的旧档只从自己的卡里补。
export function fillMainDeck(main, pool, collection) {
  const next = [...main]
  function append(id) {
    if (next.filter(cardId => cardId === id).length < MAX_SAME_CARD) next.push(id)
  }
  for (const id of starterDeck('free', collection)?.main || []) {
    if (next.length >= DECK_SIZE) return next
    append(id)
  }
  for (const card of pool) {
    if (!collection?.[card.id]) continue
    for (let n = 0; n < MAX_SAME_CARD; n++) {
      if (next.length >= DECK_SIZE) return next
      append(card.id)
    }
  }
  return next
}
