// Read the committed board and the target chosen by playEventCard. In particular,
// never roll a second target or infer a hit from the printed damage.
export function eventStep(card, effect, before, after, drawn) {
  const { target, poison } = effect
  const side = card.effectType === 'damage' ? 'player' : 'enemy'
  const old = before[side].field
  const field = after[side].field
  const next = target && field.find(c => c?.uid === target.uid)
  const result = { kind: 'event', card, target, side, slots: [] }
  const mark = unit => {
    const slot = field.findIndex(c => c?.uid === unit.uid)
    if (slot >= 0) result.slots.push(slot)
  }
  if (next) mark(next)
  else if (target && !card.effectTarget.startsWith('discard_to_hand')) {
    // A destroyed unit can already be gone. Point to the empty former slot,
    // never to a different unit summoned there by an on-death skill.
    const slot = old.findIndex(c => c?.uid === target.uid)
    if (slot >= 0 && !field[slot]) result.slots.push(slot)
    if (!poison && card.effectTarget !== 'destroy_enemy_low_hp') result.target = null
  }
  if (poison) return { ...result, poison }

  switch (card.effectTarget) {
    case 'draw_cards':
    case 'draw_filter_nature':
      return { ...result, drawn }
    case 'self_energy':
      return { ...result, energy: after.enemy.energy - (before.enemy.energy - card.cost) }
    case 'one_ally_heal':
      return next ? { ...result, heal: next.currentHp - target.currentHp } : result
    case 'one_ally_pathogen_mutate':
      return next ? { ...result, atk: next.atk, hp: next.currentHp } : result
    case 'revive_body_from_discard':
      return next ? { ...result, hp: next.currentHp } : result
    case 'all_enemy_damage': {
      let loss = 0, down = 0
      const hits = []
      for (const card of old) {
        if (!card || card.currentHp <= 0) continue
        const remaining = field.find(c => c?.uid === card.uid)?.currentHp ?? 0
        if (remaining >= card.currentHp) continue
        hits.push(card)
        mark(card)
        loss += card.currentHp - remaining
        if (remaining === 0) down++
      }
      return { ...result, target: hits.length === 1 ? hits[0] : null, count: hits.length, loss, down }
    }
  }

  if (card.effectTarget.startsWith('all_friendly')) {
    // The freshly added status identifies eligible recipients, even if the
    // event also summoned an SP or injured allies of a different faction.
    const boosts = c => c?.statuses?.filter(s => s.type === 'atk_boost' && s.source === card.id).length || 0
    let loss = 0
    for (const ally of field) {
      if (!ally) continue
      const prior = old.find(c => c?.uid === ally.uid)
      if (!prior) continue
      if (boosts(ally) > boosts(prior)) mark(ally)
      if (card.effectTarget.endsWith('with_cost')) loss += Math.max(0, prior.currentHp - ally.currentHp)
    }
    const bank = after.enemy.powerBank.stored - before.enemy.powerBank.stored
    const energy = after.enemy.energy - (before.enemy.energy - card.cost)
    const count = result.slots.length
    return { ...result, count, target: count === 1 ? field[result.slots[0]] : null, loss, bank, energy }
  }
  return result
}

// Several simultaneous poison layers on a single card produce one readable
// total. Preserve distinct targets even when two copies have the same name.
export function poisonSteps(events, side, turn) {
  const byTarget = new Map()
  for (const e of events) {
    if (e.type !== 'POISON_TICK' || e.side !== side || e.turn !== turn) continue
    const id = e.targetUid ?? e.slot
    const previous = byTarget.get(id)
    byTarget.set(id, {
      kind: 'poison', side, slots: [e.slot],
      target: { name: e.target, nameEn: e.targetNameEn, uid: e.targetUid },
      loss: (previous?.loss ?? 0) + e.damage, hp: e.hp, down: e.lethal,
    })
  }
  return [...byTarget.values()]
}
