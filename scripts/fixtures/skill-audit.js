// The browser probes call the production hook. Each independent case starts from a disposable battle snapshot.
import React from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import cards from '../../src/data/cards.js'
import spCards from '../../src/data/spCards.js'
import eventCards from '../../src/data/eventCards.js'
import { skillRegistry } from '../../src/engine/skillRegistry.js'
import { triggerSkills } from '../../src/engine/skillTriggers.js'
import { initialBattleState } from '../../src/engine/battleReducer.js'
import { canTargetSlot } from '../../src/engine/rules.js'
import { canCardAttack, resolveCardCombat } from '../../src/engine/combat.js'
import { useBattle } from '../../src/hooks/useBattle.js'
import { boardCues, captureBoard } from '../../src/appearance/battleCues.js'

const library = [...cards, ...spCards, ...eventCards]
const byId = new Map(library.map(c => [c.id, c]))
const unit = (id, uid, extra = {}) => {
  const c = byId.get(id)
  return { ...c, currentHp: c.hp, maxHp: c.hp, statuses: [], uid, ...extra }
}
const six = (...cards) => Array.from({ length: 6 }, (_, i) => cards[i] || null)
const tagged = c => c.statuses.map(s => s.type)
const shield = c => c.statuses.reduce((v, s) => v + (s.type === 'shield' ? s.amount : 0), 0)
const hpAt = field => field.flatMap((c, i) => c ? [[i + 1, c.currentHp]] : [])
const target = (uid, props = {}) => unit('red_blood_cell', uid, { currentHp: 8000, maxHp: 10000, skills: [], ...props })

// Isolate each printed skill so an event from its card's second skill cannot count as a match.
// A dispatch is evidence of event generation only, not evidence of a committed effect or a visual.
function checkRegistry() {
  const rows = []
  const originalRandom = Math.random
  try {
    for (const card of [...cards, ...spCards]) {
      for (const skill of card.skills) {
        const entry = skillRegistry[skill.nameEn]
        const timings = [entry?.timing].flat()
        const types = new Set()
        for (const timing of timings.filter(t => t && t !== 'passive')) {
          for (const faction of ['body','nature','tech','pathogen']) {
            for (const roll of [.01, .99]) {
              Math.random = () => roll
              const self = unit(card.id, 'self', { skills: [skill], currentHp: Math.floor(card.hp / 2) })
              const foe = target('foe', { faction, currentHp: roll < .5 ? 500 : 9500, atk: 7000,
                skills: [{ nameEn: 'Guard' }], statuses: [{type:'shield',amount:1000}, {type:'marked'}] })
              const friend = target('friend', { faction, statuses: [{type:'poison',turnsLeft:2}] })
              const field = six(self, friend)
              const attacker = timing === 'onHit' ? foe : self
              const defender = timing === 'onHit' ? self : foe
              const events = triggerSkills(timing, {
                card: self, attacker, defender, target: 'card', friendlyField: field, friendlyFieldRaw: field,
                enemyField: six(target('left'), foe, target('right')), attackerField: field,
                playerHand: [unit('ant_soldier','hand')], enemyHand: [foe], discardPile: [friend],
                turn: 4, defSlot: 1, atkSlot: 0, overflow: 1500,
              })
              for (const event of events.filter(e => e.skillKey === skill.nameEn)) types.add(event.type)
            }
          }
        }
        rows.push({ card: card.id, faction: card.faction, name: card.name, skill: skill.name,
          key: skill.nameEn, description: skill.description, registered: !!entry, timings, observedTypes: [...types] })
      }
    }
  } finally { Math.random = originalRandom }
  return rows
}

export async function run() {
  const inventory = checkRegistry()
  const cases = []
  let battle
  function Fixture() { battle = useBattle(); return null }
  const root = createRoot(document.getElementById('app'))
  flushSync(() => root.render(React.createElement(Fixture)))
  const settle = () => new Promise(resolve => setTimeout(resolve, 15))
  async function setup({ player = six(), enemy = six(), phase = 'main', leader = 24000, discard = [], energy = 10 } = {}) {
    const state = structuredClone(initialBattleState)
    Object.assign(state.player, { phase, energy, field: player, discard, leaderHp: leader })
    state.enemy.field = enemy
    state.turn = 3
    flushSync(() => battle.hydrateEngine({ battleState: state }))
    battle.setHandRefs({ playerHand: [], enemyHand: [], playerPlayCard: null })
    await settle()
  }
  function record(id, expected, actual, cues = null) {
    cases.push({ id, expected, actual, passed: JSON.stringify(expected) === JSON.stringify(actual), cues })
  }
  async function perform(action) {
    const before = captureBoard(battle)
    const count = battle.skillEvents.length
    let result
    flushSync(() => { result = action() })
    await settle()
    if (result?.ok === false) throw new Error('Rejected action: ' + result.reason)
    return boardCues(before, captureBoard(battle), battle.skillEvents.slice(count))
  }

  // Matched trials through the same hook. Only the printed skill is removed in the control.
  // Identical end states mean the chosen board did not distinguish the skill, not that it is broken.
  async function trial(row, timing, withSkill) {
    const original = byId.get(row.card)
    const c = unit(row.card, 'actor', { currentHp: Math.ceil(original.hp * .7),
      skills: original.skills.filter(s => withSkill || s.nameEn !== row.key) })
    const ally = target('ally', {statuses:[{type:'poison',turnsLeft:2,damage:500}]})
    const foe = target('target', {faction:'pathogen', atk:500, currentHp:timing === 'onKill' ? 1 : 6000})
    const actingOnEnemy = timing === 'onHit'
    const p = six(c, ally, target('nature',{faction:'nature'}))
    const e = six(target('left'),foe,target('right'))
    if (timing === 'onPlay') p[0] = null
    if (actingOnEnemy) { e[1] = c; p[0] = foe }
    const hand = [unit('ant_soldier','hand')]
    const discard = ['nature','body','pathogen','tech'].flatMap(f => Array.from({length:8},(_,i) =>
      target(f+i,{faction:f})))
    await setup({player:p, enemy:e, discard, phase:timing === 'onPlay' ? 'main' : 'battle'})
    let draws = 0
    battle.setHandRefs({playerHand:hand,enemyHand:[foe],drawCards:n=>{draws+=n;return Array(n).fill(ally)},
      playerAddToHand:cs=>hand.push(...cs),playerPlayCard:()=>hand.pop()})
    const actions = {
      onPlay: () => c.type === 'sp' ? battle.summonSpCard(c,'player') : battle.playToField(c,0,'player'),
      onAttack: () => battle.attack(0,1), onKill: () => battle.attack(0,1), onHit: () => battle.attack(0,1),
      onTurnStart: () => battle.startPlayerTurn(), onTurnEnd: () => battle.endBattlePhase(),
      onDeath: () => battle.setPlayerField(prev => prev.map(u => u?.uid === 'actor' ? {...u,currentHp:0} : u)),
    }
    const prevRandom = Math.random
    let cues
    try {
      Math.random = () => .1
      cues = await perform(actions[timing])
    } finally { Math.random = prevRandom }
    const field = units => units.map(u => u && [u.id,u.atk,u.currentHp,u.maxHp,u.statuses])
    const state = {player:field(battle.playerField),enemy:field(battle.enemyField),
      leaders:[battle.playerLeaderHp,battle.enemyLeaderHp],energy:[battle.playerEnergy,battle.enemyEnergy],
      bank:battle.playerPowerBank,hand:[draws,hand.length],discard:battle.playerDiscard.map(x=>x.id)}
    return {state,cues}
  }
  for (const row of inventory) {
    row.trials = []
    for (const timing of row.timings.filter(t => t && t !== 'passive')) {
      const treatment = await trial(row,timing,true)
      const control = await trial(row,timing,false)
      row.trials.push({ timing, changed: Object.keys(treatment.state).filter(k =>
        JSON.stringify(treatment.state[k]) !== JSON.stringify(control.state[k])),
        cueDifference: JSON.stringify(treatment.cues) !== JSON.stringify(control.cues),
        cues: treatment.cues.map(c => [c.name,c.side,c.slot]) })
    }
  }

  const guards = ['Guard','Shell Defense','Physical Barrier','Luring Lantern']
  for (const key of guards) {
    const rec = inventory.find(r => r.key === key)
    const state = structuredClone(initialBattleState)
    const guard = unit(rec.card,'guard')
    state.enemy.field = six(guard,target('back'))
    const permitted = () => [-1,0,1].map(i => canTargetSlot(state,'player',target('attacker'),i).ok)
    const alive = permitted()
    guard.currentHp = 0
    record(key + '.targets',[[false,true,false],[true,false,true]],[alive,permitted()])
  }
  const swift = unit('cheetah_sprinter','cat')
  record('Swift Attack.fatigue',[true,false],[
    canCardAttack(swift,{summonedThisTurn:[swift.uid]}).ok,
    canCardAttack(swift,{attackedThisTurn:[swift.uid]}).ok])
  const impact = (atk,def,own,other) => resolveCardCombat({
    attacker:atk,defender:def,attackerField:own,defenderField:other,
  }).defActualDmg
  const immune = unit('sp_super_bacteria','immune',{skills:[{nameEn:'Drug Immunity'}]})
  const striker = faction => target('striker',{faction,atk:2000})
  record('Drug Immunity.factions',[0,2000],['tech','nature'].map(f=>impact(striker(f),immune,[],[immune])))
  const protectedAlly = target('protected',{faction:'nature'})
  const aura = unit('penicillin_pioneer','aura')
  record('Antibacterial Aura.factions',[1400,2000],['pathogen','nature'].map(f =>
    impact(striker(f),protectedAlly,[],[protectedAlly,aura])))
  const mask = unit('surgical_mask','mask')
  const collapse = unit('hiv_hunter','aura')
  // A weakened enemy initiates the attack. The opposing aura is in the defending side's field.
  record('Droplet Filter.incoming',1500,impact(striker('pathogen'),protectedAlly,[],[protectedAlly,mask]))
  record('Immune Collapse.incoming',1600,impact(striker('body'),protectedAlly,[],[protectedAlly,collapse]))

  await setup({phase:'battle', player:six(striker('nature')), enemy:six(unit('sp_bone_titan','titan'))})
  const titanHp = battle.enemyField[0].currentHp
  await perform(() => battle.attack(0,0))
  record('sp_bone_titan.reduction',1400,titanHp-battle.enemyField[0].currentHp)
  await setup({phase:'battle',player:six(unit('sp_bone_titan','titan'))})
  await perform(() => battle.setPlayerField(p => p.map(c=>c ? {...c,currentHp:0} : null)))
  record('sp_bone_titan.death.hp',24000,battle.playerLeaderHp)
  await setup({phase:'battle',player:six(target('friend',{statuses:[{type:'poison',damage:500,turnsLeft:2}]}))})
  const tick = await perform(() => battle.endBattlePhase())
  record('poison.tick.hp',7500,battle.playerField[0].currentHp,tick)

  // Sparse and contiguous layouts distinguish dispatch index errors from missing damage and double application.
  for (const slots of [[0,1],[2,4]]) {
    const foes = six()
    slots.forEach((slot,i) => { foes[slot] = target('e' + i) })
    for (const id of ['blue_whale_titan','sp_trex']) {
      await setup({ enemy: structuredClone(foes), discard: Array.from({ length: 8 }, (_,i) => unit('ant_soldier','d'+i)) })
      const c = unit(id,'cast')
      const cues = await perform(() => c.type === 'sp' ? battle.summonSpCard(c,'player') : battle.playToField(c,0,'player'))
      record(id + '@' + slots.map(i => i+1).join(','), slots.map(i => [i+1,5000]), hpAt(battle.enemyField), cues)
    }
  }
  await setup({ player: six(target('friend',{currentHp:1000})) })
  await perform(() => battle.summonSpCard(unit('sp_world_tree','sp'),'player'))
  record('sp_world_tree.heal',4000,battle.playerField[0].currentHp)
  await setup({ player: six(target('friend')) })
  await perform(() => battle.summonSpCard(unit('sp_nanobot','sp'),'player'))
  record('sp_nanobot.shield',2000,shield(battle.playerField[0]))

  await setup({ phase:'battle', player:six(unit('antibiotic_ultimate','source')) })
  const initialAtk = battle.playerField[0].atk
  await perform(() => battle.endBattlePhase())
  record('antibiotic_ultimate.end',Math.max(2000,initialAtk-1000),battle.playerField[0].atk)
  await setup({ phase:'battle', player:six(unit('sp_ancient_virus','source')), enemy:six(null,null,target('foe')) })
  await perform(() => battle.endBattlePhase())
  record('sp_ancient_virus.end',7000,battle.enemyField[2].currentHp)
  await setup({ player:six(unit('ant_queen_colony','source')) })
  await perform(() => battle.startPlayerTurn())
  record('ant_queen_colony.start',1,battle.playerField.filter(c => c?.id === 'ant_soldier').length)
  await setup()
  battle.setHandRefs({playerHand:[unit('ant_soldier','otherAnt')],playerPlayCard:()=>{}})
  await perform(() => battle.playToField(unit('ant_soldier','playedAnt'),0,'player'))
  record('ant_soldier.rally',2,battle.playerField.filter(c => c?.id === 'ant_soldier').length)

  for (const id of ['moss_pioneer','common_cold_virus','heart_engine']) {
    await setup({ phase:'battle', player:six(unit(id,'dying'),target('friend')), enemy:six(null,null,target('foe')) })
    await perform(() => battle.setPlayerField(prev => prev.map(c => c?.uid==='dying' ? {...c,currentHp:0} : c)))
    if (id === 'moss_pioneer') record(id+'.death',24500,battle.playerLeaderHp)
    if (id === 'common_cold_virus') record(id+'.death',7500,battle.enemyField[2].currentHp)
    if (id === 'heart_engine') record(id+'.death',[500,4000],[battle.playerField[1].atk,battle.playerField[1].currentHp])
  }

  await setup({ phase:'battle', player:six(target('attacker',{atk:5000})), enemy:six(target('saved',{currentHp:1000})) })
  await perform(() => battle.summonSpCard(unit('sp_vaccine_shield','vaccine'),'enemy'))
  record('sp_vaccine_shield.applied',true,tagged(battle.enemyField[0]).includes('herd_immunity'))
  await perform(() => battle.attack(0,0,{},'player'))
  record('sp_vaccine_shield.lethal',1,battle.enemyField[0]?.currentHp ?? 0)

  // Revisit the original five visual proposals against actual committed values and mapped feedback.
  for (const faction of ['pathogen','nature']) {
    const white = unit('white_blood_cell','white')
    await setup({phase:'battle',player:six(white),enemy:six(target('victim',{currentHp:500,atk:0,faction}))})
    const cues = await perform(() => battle.attack(0,0))
    record('white_blood_cell.kill.'+faction,white.atk+(faction === 'pathogen' ? 500 : 0),battle.playerField[0].atk,cues)
  }
  for (const hp of [8000,10000]) {
    await setup({phase:'battle',player:six(unit('heart_engine','heart'),target('ally',{currentHp:hp}))})
    const cues = await perform(() => battle.endBattlePhase())
    record('heart_engine.pulse.'+hp,Math.min(10000,hp+1000),battle.playerField[1].currentHp,cues)
  }
  for (const filled of [true,false]) {
    const enemy = filled ? six(target('low',{atk:500}),target('high',{atk:2500})) : six()
    await setup({enemy})
    const cues = await perform(() => battle.playToField(unit('anesthesia_fog','fog'),0))
    record('anesthesia_fog.play.'+filled,filled ? ['high'] : [],battle.enemyField.filter(c=>c && tagged(c).includes('sleep')).map(c=>c.uid),cues)
  }
  for (const roll of [.2999,.3]) {
    const amoeba = unit('amoeba_shapeshifter','defender')
    await setup({phase:'battle',player:six(striker('nature')),enemy:six(amoeba)})
    let cues
    const rng = Math.random
    try {
      Math.random = () => roll
      cues = await perform(() => battle.attack(0,0))
    } finally { Math.random = rng }
    record('amoeba_shapeshifter.dodge.'+roll,roll < .3, battle.enemyField[0]?.currentHp === amoeba.currentHp,cues)
  }
  for (const slot of [0,-1]) {
    await setup({phase:'battle',player:six(unit('ringworm_itch','caster')),enemy:six(target('unit',{atk:0}))})
    const cues = await perform(() => battle.attack(0,slot))
    record('ringworm_itch.attack.'+slot,slot===0,tagged(battle.enemyField[0]).includes('poison'),cues)
  }
  for (const card of eventCards) {
    const allies = six(target('body',{currentHp:1000}),unit('ant_soldier','nature'),unit('ecoli_thug','pathogen'))
    const foes = six(null,null,target('enemy',{currentHp:2500}))
    const stack = [unit('red_blood_cell','oldBody'),unit('ant_soldier','oldNature')]
    await setup({player:allies, enemy:foes, discard:stack, energy:card.effectType === 'energy' ? 6 : 10})
    let drawn = 0
    let retrieved = null
    const opts = { drawCards: n => { drawn += n; return Array(n).fill(null) }, addToHand: c => { retrieved=c.uid } }
    const cues = await perform(() => battle.playEventCard({...card,uid:'event'},opts,'player'))
    const p = battle.playerField, e = battle.enemyField[2]
    const checks = {
      event_photosynthesis: [7, battle.playerEnergy],
      event_food_chain_burst: [[3000,1000],[p[1].atk,p[0].atk]],
      event_ecosystem_recovery: ['oldNature',retrieved],
      event_cambrian_explosion: [3,drawn],
      event_immune_response: [1500,shield(p[0])],
      event_antigen_presentation: ['oldBody',retrieved],
      event_fever_response: [[2000,500,500],[p[0].atk,p[0].currentHp,p[1].currentHp]],
      event_stem_cell_diff: [1250,p[3]?.currentHp ?? 0],
      event_infection_outbreak: [true,e && tagged(e).includes('poison')],
      event_gene_mutation: [[Math.ceil(allies[2].atk*1.5/500)*500,Math.max(500,Math.floor(allies[2].hp*.5/500)*500)],[p[2].atk,p[2].currentHp]],
      event_drug_resistance: [true,tagged(p[2]).includes('immune_tech')],
      event_global_pandemic: [[500,0],[e?.currentHp,battle.playerEnergy]],
      event_lab_observation: [2,drawn],
      event_clinical_trial: [4000,p[0].currentHp],
      event_emergency_surgery: [null,e],
      event_tech_revolution: [[3000,5],[p[0].atk,battle.playerPowerBank.stored]],
    }
    record(card.id,...checks[card.id],cues)
  }
  root.unmount()
  return {inventory,cases}
}
