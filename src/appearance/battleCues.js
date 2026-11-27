import { countFieldAuras } from '../engine/fieldAuras.js'

// Read public results after a commit. Never resolve a target or roll a skill here.
export const cueLabels = {
  guard: ['守护迎击','Guard'], bypass: ['越过守护','Bypass'],
  strike: ['命中','Hit'], heal: ['恢复','Heal'], shield: ['护盾','Shield'],
  shieldLoss: ['格挡','Blocked'], shieldBreak: ['破盾','Shield broken'], dash: ['冲刺','Dash'], corrosion: ['酸蚀','Erosion'], spread: ['传播','Spread'],
  fission: ['分裂','Fission'], poison: ['中毒','Poison'], sleep: ['沉睡','Sleep'],
  buff: ['强化','Boost'], weaken: ['弱化','Weaken'], status: ['状态变化','Status'],
  summon: ['召唤','Summon'], dodge: ['闪避','Dodge'], survive: ['免死 · 1 HP','Survived · 1 HP'], immune: ['免疫','Immune'],
}

// The optional paint cue travels beside the ordinary result in the existing FX ring.
// Older viewers skip the unknown cue and still display the block or break.
const shieldPaint = { body: 'bodyMembrane', pathogen: 'pathogenMembrane', nature: 'waterRipples', tech: 'frostedShield' }
const paintFactions = new Map(Object.entries(shieldPaint).map(([faction, name]) => [name, faction]))

export function visibleCues(batch) {
  const visible = []
  for (const [i, cue] of batch.entries()) {
    if (!Object.hasOwn(cueLabels, cue.name)) continue
    const paint = batch[i - 1]
    const faction = paintFactions.get(paint?.name)
    if (faction && paint.side === cue.side && paint.slot === cue.slot &&
        (cue.name === 'shieldLoss' || cue.name === 'shieldBreak')) {
      visible.push({ ...cue, shieldFaction: faction })
    } else visible.push(cue)
  }
  return visible
}

// One sound per distinct outcome, even when a skill affects several slots.
export function outcomeSounds(cues) {
  return ['shieldBreak', 'shield', 'heal'].filter(name => cues.some(cue => cue.name === name))
}

function unitSnapshot(card, opposingHunters) {
  if (!card || card.currentHp <= 0) return null
  const statuses = card.statuses || []
  return {
    uid: card.uid, faction: card.faction, hp: card.currentHp, max: card.maxHp, atk: card.atk,
    auraHp: card.fieldAura?.hp, baseMax: card.maxHp + (card.fieldAura?.maxHp ?? 0),
    hunters: card.faction === 'body' ? opposingHunters : 0,
    shield: statuses.reduce((sum, s) => sum + (s.type === 'shield' ? s.amount || 0 : 0), 0),
    saves: statuses.reduce((n, s) => n + (s.type === 'herd_immunity' ? s.uses || 0 : 0), 0),
    states: [...new Set(statuses.map(s => s.type))].sort(),
  }
}

export function captureBoard(battle) {
  const player = countFieldAuras(battle.playerField)
  const enemy = countFieldAuras(battle.enemyField)
  return {
    player: battle.playerField.map(c => unitSnapshot(c, enemy.hunters)),
    enemy: battle.enemyField.map(c => unitSnapshot(c, player.hunters)),
    playerHp: battle.playerLeaderHp, enemyHp: battle.enemyLeaderHp,
    playerShield: battle.playerLeaderShield ?? 0, enemyShield: battle.enemyLeaderShield ?? 0,
  }
}

export function boardCues(before, after, events) {
  const result = []
  for (const side of ['player','enemy']) {
    const add = (slot, name) => result.push({ side, slot, name })
    const shield = after[side+'Shield'], wasShield = before[side+'Shield']
    if (shield > wasShield) add(-1, 'shield')
    if (shield < wasShield) add(-1, shield ? 'shieldLoss' : 'shieldBreak')
    const leaderDelta = after[side+'Hp'] - before[side+'Hp']
    if (leaderDelta) add(-1, leaderDelta < 0 ?
      (events.some(e => e.type === 'GUARD_BYPASS_LEADER' && e.targetSide === side) ? 'bypass' : 'strike') : 'heal')
    after[side].forEach((unit, slot) => {
      const old = before[side][slot]
      if (old) {
        const same = unit?.uid === old.uid
        if (events.some(e => e.sourceUid === old.uid && e.skillKey === 'Hyperspeed Dash' && e.mods?.damageMultiplier > 1)) add(slot, 'dash')
        const targetEvents = events.filter(e => e.targetUid === old.uid)
        const acid = targetEvents.some(e => e.skillKey === 'Acid Erosion' && e.type === 'BUFF')
        const droplet = targetEvents.filter(e => e.skillKey === 'Droplet Spread' && e.type === 'AOE_DAMAGE')
        const splash = droplet.some(e => e.damage > 0) || targetEvents.some(e => e.skillKey === 'Super Spread' && e.type === 'AOE_DAMAGE')
        const scaled = targetEvents.some(e => e.type === 'SCALE_STATS')
        const hp = same ? unit.hp : 0
        const hit = targetEvents.find(e => e.type === 'CARD_IMPACT')
        if (targetEvents.some(e => e.type === 'TECH_IMMUNE')) add(slot, 'immune')
        if (hit?.guarded) add(slot, 'guard')
        if (hit?.bypassedGuard) add(slot, 'bypass')
        if (hit?.dodged) add(slot, 'dodge')
        else if (hit?.immune) add(slot, 'immune')
        else if (hit?.damage > 0 && !hit.guarded && !hit.bypassedGuard && !acid && !splash) add(slot, 'strike')
        const absorbed = targetEvents.some(e => e.absorbed > 0)
        if (absorbed && (!same || !unit.shield || unit.shield < old.shield)) {
          if (Object.hasOwn(shieldPaint, old.faction)) add(slot, shieldPaint[old.faction])
          add(slot, same && unit.shield ? 'shieldLoss' : 'shieldBreak')
        } else if (same && old.shield > 0 && !unit.shield) {
          add(slot, 'shieldBreak')
        }
        if (acid && (!same || unit.max < old.max)) add(slot, 'corrosion')
        if (splash && hp < old.hp) add(slot, 'spread')
        if (same) {
          if (hp === 1 && unit.saves < old.saves) add(slot, 'survive')
          if (unit.shield > old.shield) add(slot, 'shield')
          const hunterCapChanged = old.hunters !== unit.hunters && old.max !== unit.max
          if (unit.atk !== old.atk) add(slot, unit.atk > old.atk ? 'buff' : 'weaken')
          else if (hunterCapChanged || (scaled && unit.max !== old.max)) add(slot, unit.max > old.max ? 'buff' : 'weaken')
          for (const state of unit.states.filter(s => !old.states.includes(s))) {
            if (!['shield','atk_boost'].includes(state)) add(slot, ['poison','sleep'].includes(state) ? state : 'status')
          }
          const hpChange = hp - old.hp + (unit.auraHp ?? 0) - (old.auraHp ?? 0)
          // A guest sees the changed cap and sources, without host-only HP offsets.
          const publicAuraChange = old.auraHp == null && unit.auraHp == null && hunterCapChanged
          // Recoveries can share a commit with a counterattack. Exclude HP granted by a larger cap.
          const hitDuringHeal = targetEvents.some(e => e.type === 'HEAL' && e.amount > 0) ? (hit?.damage ?? 0) : 0
          const healed = hpChange + hitDuringHeal - Math.max(0, unit.baseMax - old.baseMax)
          if (healed > 0 && !scaled && !publicAuraChange) add(slot, 'heal')
          if (hpChange < 0 && !scaled && !publicAuraChange && !hit && !acid && !splash) add(slot, 'strike')
        }
      }
      if (unit && unit.uid !== old?.uid) {
        const summon = events.find(e => e.type === 'SUMMON_CARD' && e.card?.uid === unit.uid)
        if (summon) add(slot, summon.skillKey === 'Rapid Fission' ? 'fission' : 'summon')
        if (unit.shield) add(slot, 'shield')
      }
    })
  }
  return result
}
