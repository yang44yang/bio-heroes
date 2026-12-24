import { SIDES, opp } from './sides.js'

// A field card exposes playable stats. Keep just the amounts withheld by enemy
// auras so removing a source cannot undo real damage, healing or other buffs.
export function countFieldAuras(field = []) {
  let masks = 0, hunters = 0
  for (const card of field) {
    if (!card || card.currentHp <= 0) continue
    if (card.skills?.some(s => s.nameEn === 'Droplet Filter')) masks++
    if (card.skills?.some(s => s.nameEn === 'Immune Collapse')) hunters++
  }
  return { masks, hunters }
}

export function withoutFieldAura(card) {
  if (!card?.fieldAura) return card
  const { fieldAura, ...base } = card
  base.atk += fieldAura.atk
  base.maxHp += fieldAura.maxHp
  if (base.currentHp > 0) base.currentHp = Math.min(base.maxHp, base.currentHp + fieldAura.hp)
  return base
}

// Integer arithmetic keeps odd stat values reversible across save/load.
// A living unit retains at least 1 HP. A temporary stat penalty cannot revive a dead card.
function scaled(stat, count, minimum) {
  let result = stat
  for (let i = 0; i < count; i++) result = Math.max(minimum, Math.floor(result * 4 / 5))
  return result
}

// Keep the HP withheld by each hunter separately. Adding and then removing a
// second hunter must return a wounded card to exactly its previous health.
function projectHealth(card, baseMaxHp, hunterCount) {
  const old = card.fieldAura
  const layers = [...(old?.hpLayers ?? [])]
  let hp = card.currentHp
  let max = baseMaxHp
  const maxChange = baseMaxHp - (old?.baseMaxHp ?? baseMaxHp)
  const hpChange = hp - (old?.lastHp ?? hp)
  // Buffs that raise both HP and its cap are subject to the aura. Ordinary
  // healing and damage at a fixed cap keep their full value.
  let growth = Math.sign(maxChange) === Math.sign(hpChange)
    ? Math.sign(maxChange) * Math.min(Math.abs(maxChange), Math.abs(hpChange)) : 0
  const healedToFull = hpChange > 0 && hp >= card.maxHp
  for (let i = 0; i < layers.length; i++) {
    const nextMax = scaled(max, 1, 1)
    const nextGrowth = nextMax - scaled(max - growth, 1, 1)
    layers[i] = healedToFull ? max - nextMax : Math.max(0, layers[i] + growth - nextGrowth)
    hp -= growth - nextGrowth
    growth = nextGrowth
    max = nextMax
  }
  hp = Math.max(1, Math.min(max, hp))
  while (layers.length > hunterCount) hp += layers.pop()
  while (layers.length < hunterCount) {
    const nextHp = scaled(hp, 1, 1)
    layers.push(hp - nextHp)
    hp = nextHp
  }
  return { hp, layers }
}

export function applyFieldAura(card, sources) {
  if (!card) return card
  const mask = card.faction === 'pathogen'
  const count = mask ? sources.masks : card.faction === 'body' ? sources.hunters : 0
  const old = card.fieldAura
  if (!count || card.currentHp <= 0) return withoutFieldAura(card)

  const baseAtk = card.atk + (old?.atk ?? 0)
  const baseMaxHp = card.maxHp + (old?.maxHp ?? 0)
  const atk = mask ? Math.max(0, baseAtk - 500 * count) : scaled(baseAtk, count, 0)
  const maxHp = mask ? baseMaxHp : scaled(baseMaxHp, count, 1)
  const atkLoss = baseAtk - atk, maxLoss = baseMaxHp - maxHp
  if (old?.count === count && old.atk === atkLoss && old.baseMaxHp === baseMaxHp &&
      old.lastHp === card.currentHp && card.atk === atk && card.maxHp === maxHp) return card
  const { hp, layers } = projectHealth(card, baseMaxHp, mask ? 0 : count)
  const hpLoss = layers.reduce((total, loss) => total + loss, 0)
  return { ...card, atk, maxHp, currentHp: hp,
    fieldAura: { count, atk: atkLoss, maxHp: maxLoss, hp: hpLoss, hpLayers: layers, baseMaxHp, lastHp: hp } }
}

export function reconcileFieldAuras(state) {
  let next = state
  for (const side of SIDES) {
    const field = state[side].field
    const sources = countFieldAuras(state[opp(side)].field)
    const adjusted = field.map(c => applyFieldAura(c, sources))
    if (adjusted.some((card, i) => card !== field[i])) next = { ...next, [side]: { ...state[side], field: adjusted } }
  }
  return next
}

// An environment event specifies a loss on the visible card. Undo the hunters'
// scaling first so FIELD_UPDATE won't scale that loss a second time. A mask's
// fixed subtraction already preserves the size of a loss above zero.
export function withVisibleAttack(card, atk) {
  if (card.faction !== 'body' || !card.fieldAura) return { ...card, atk }
  let base = atk
  for (let i = 0; i < card.fieldAura.count; i++) base = Math.ceil(base * 5 / 4)
  return { ...card, atk, fieldAura: { ...card.fieldAura, atk: base - atk } }
}

// Status amounts are stored before the aura so they remain reversible even
// after a hunter leaves. The detail panel reports what expiry would add now.
export function visibleAttackRefund(card, amount) {
  if (!card?.fieldAura || card.faction !== 'body') return amount
  return scaled(card.atk + card.fieldAura.atk + amount, card.fieldAura.count, 0) - card.atk
}

// A permanent stat change also scales the attack that temporary statuses will undo.
export function scaleBattleStats(card, factor) {
  const base = withoutFieldAura(card)
  const scale = value => Math.floor(value * factor)
  let atkWithModifiers = base.atk
  const statuses = [...(base.statuses || [])]
  for (let i = statuses.length - 1; i >= 0; i--) {
    const s = statuses[i]
    const penalty = s.type === 'deep_pressure' || (s.type === 'event_debuff' && s.stat === 'atk')
    if (!penalty && s.type !== 'atk_boost') continue
    const sign = penalty ? -1 : 1
    const previous = atkWithModifiers - sign * (s.amount ?? (s.type === 'deep_pressure' ? 500 : 0))
    statuses[i] = { ...s, amount: sign * (scale(atkWithModifiers) - scale(previous)) }
    atkWithModifiers = previous
  }
  const reduced = { ...base, statuses, atk: Math.max(0, scale(base.atk)),
    currentHp: Math.max(1, scale(base.currentHp)), maxHp: Math.max(1, scale(base.maxHp)) }
  const layers = card.fieldAura?.hpLayers
  if (!layers?.length) return reduced

  // Damage taken under a hunter changes visible HP, not the withheld HP.
  // Scale the health at each depth so losing either hunter restores its share.
  const projected = applyFieldAura(reduced, { masks: 0, hunters: layers.length })
  const hp = Math.min(projected.maxHp, Math.max(1, scale(card.currentHp)))
  let originalHp = card.currentHp, reducedHp = hp
  const hpLayers = [...layers]
  for (let i = layers.length - 1; i >= 0; i--) {
    originalHp += layers[i]
    const restored = Math.min(scaled(reduced.maxHp, i, 1), Math.max(1, scale(originalHp)))
    hpLayers[i] = restored - reducedHp
    reducedHp = restored
  }
  return { ...projected, currentHp: hp, fieldAura: { ...projected.fieldAura,
    hp: reducedHp - hp, hpLayers, lastHp: hp } }
}
