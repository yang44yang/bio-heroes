// The browser probes call the production hook. Each independent case starts from a disposable battle snapshot.
import React from 'react'
import { checkDeathSkills } from './death-skill-audit.js'
import { checkTurnEndAndLeaderShield } from './turn-end-shield-audit.js'
import { checkFieldAuras } from './field-aura-audit.js'
import { checkColonyAndResistance } from './colony-resistance-audit.js'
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

export async function run(settlementOnly = false) {
  const inventory = settlementOnly ? [] : checkRegistry()
  const cases = []
  let battle
  function Fixture() { battle = useBattle(); return null }
  const root = createRoot(document.getElementById('app'))
  flushSync(() => root.render(React.createElement(Fixture)))
  const settle = () => new Promise(resolve => setTimeout(resolve, 15))
  async function setup({ player = six(), enemy = six(), phase = 'main', leader = 24000, enemyLeader = 30000, discard = [], enemyDiscard = [], energy = 10, turn = 3, activeSide = 'player', bank, engine = {} } = {}) {
    const state = structuredClone(initialBattleState)
    Object.assign(state.player, { phase, energy, field: player, discard, leaderHp: leader })
    state.enemy.leaderHp = enemyLeader
    state.enemy.discard = enemyDiscard
    state.enemy.field = enemy
    state.activeSide = activeSide
    Object.assign(state[activeSide], { phase, energy })
    if (bank) state.player.powerBank = bank
    state.turn = turn
    flushSync(() => battle.hydrateEngine({ ...engine, battleState: state }))
    battle.setHandRefs({ playerHand: [], enemyHand: [], playerPlayCard: null, enemyPlayCard: null })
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

  if (!settlementOnly || settlementOnly === 'death') {
    await checkDeathSkills({ setup, perform, record, current: () => battle, unit, six, target })
    if (settlementOnly === 'death') {
      root.unmount()
      return { inventory, cases }
    }
  }
  if (!settlementOnly || settlementOnly === 'shield') {
    await checkTurnEndAndLeaderShield({ setup, perform, record, current: () => battle, unit, six, target })
    if (settlementOnly === 'shield') {
      root.unmount()
      return { inventory, cases }
    }
  }
  if (!settlementOnly || settlementOnly === 'auras') {
    await checkFieldAuras({ setup, perform, record, current: () => battle, unit, six, target })
    if (settlementOnly === 'auras') {
      root.unmount()
      return {inventory,cases}
    }
  }
  if (settlementOnly !== true) {
    await checkColonyAndResistance({ setup, perform, record, current: () => battle, unit, six, target })
    if (settlementOnly === 'colony') {
      root.unmount()
      return {inventory,cases}
    }
  }

  const charge = c => (c?.statuses || []).filter(s => s.type === 'herd_immunity').reduce((n,s) => n + s.uses, 0)
  const protection = () => ({ type: 'herd_immunity', uses: 1 })
  const field = side => side === 'player' ? battle.playerField : battle.enemyField
  for (const acting of ['player', 'enemy']) {
    const opposing = acting === 'player' ? 'enemy' : 'player'
    for (const slot of [1, 4, -1]) {
      // With a gap at 1, the old compact index hit the innocent unit at 2.
      const marks = six(null, target('bystander'), null, null, null, target('last'))
      if (slot >= 0) marks[slot] = target('legal', { faction: 'pathogen' })
      await setup({ [opposing]: marks, activeSide: acting })
      const expected = marks.map(c => c ? c.currentHp - (c.uid === 'legal' ? 1000 : 0) : null)
      const cues = await perform(() => battle.playToField(unit('hand_sanitizer','wash'),3,acting))
      record(`slots.sanitizer.${acting}.${slot}`, expected, field(opposing).map(c => c?.currentHp ?? null), cues)
      record(`slots.feedback.${acting}.${slot}`, slot < 0 ? [] : [slot],
        cues.filter(c => c.side === opposing && c.name === 'strike').map(c => c.slot))
    }

    for (const full of [false,true]) {
      const allies = full ? six(...Array.from({length:6},(_,i) => target('a'+i))) : six()
      const trex = unit('sp_trex', 'trex')
      const choice = { side: acting, candidates: [trex] }
      await setup({ [acting]: allies, [opposing]: six(null,null,target('e'),null,target('f')),
        engine: acting === 'player' ? {pendingSpSummon:choice,playerSpDeck:[trex]} : {pendingEnemySpSummon:choice,enemySpDeck:[trex]} })
      await perform(() => {
        battle.confirmSpSummon(trex, acting)
        battle.confirmSpSummon(trex, acting)
      })
      record(`sp.confirm.${acting}.full-${full}`, [full ? 0 : 1,full ? 1 : 0,full ? 8000 : 5000,full ? 8000 : 5000, full ? 0 : 2],
        [field(acting).filter(c => c?.id === trex.id).length, battle[acting+'SpDeck'].length,
          field(opposing)[2].currentHp,field(opposing)[4].currentHp,
          battle.skillEvents.filter(e => e.skillKey === 'Extinction Roar').length])
    }
  }
  await setup()
  await perform(() => battle.summonSpCard(unit('sp_trex','trex'),'player'))
  record('sp.roar.empty',[0,30000],[battle.skillEvents.length,battle.enemyLeaderHp])

  for (const intact of [false,true]) {
    await setup({player:six(target('injured',{currentHp:1000}),null,target('full',{currentHp:10000})),
      bank:{intact, stored:intact ? 4 : 0}})
    await perform(() => battle.summonSpCard(unit('sp_world_tree','tree'),'player'))
    record('sp.tree.'+intact,[4000,10000,true,intact ? 4 : 0,intact ? 0 : 1,1],
      [battle.playerField[0].currentHp,battle.playerField[2].currentHp,battle.playerPowerBank.intact,
        battle.playerPowerBank.stored,battle.skillEvents.filter(e => e.type === 'REPAIR_POWER_BANK').length,
        battle.skillEvents.filter(e => e.type === 'HEAL').length])
  }
  await setup({player:six(null,target('ally',{statuses:[{type:'poison',damage:500,turnsLeft:2},protection(),
    {type:'shield',amount:500},{type:'swift_boost',turnsLeft:1}]})),enemy:six(target('enemy'))})
  await perform(() => battle.summonSpCard(unit('sp_nanobot','nano'),'player'))
  record('sp.nano.positive-and-negative',[2000,2500,1,true,false,0],
    [shield(battle.playerField[0]),shield(battle.playerField[1]),charge(battle.playerField[1]),
      tagged(battle.playerField[1]).includes('swift_boost'),tagged(battle.playerField[1]).includes('poison'),shield(battle.enemyField[0])])

  for (const withSkills of [true,false]) {
    const cast = async id => {
      const card = unit(id,'sp',withSkills ? {} : {skills:[]})
      await perform(() => battle.summonSpCard(card,'player'))
    }
    const foes = six(null,target('first',{faction:'pathogen',atk:1000}),null,target('second',{faction:'pathogen',atk:3000,statuses:[protection()]}))
    await setup({enemy:foes})
    await cast('sp_car_t_cell')
    record('sp.car-t.only-one.'+withSkills,withSkills ? ['first'] : ['first','second'],battle.enemyField.filter(Boolean).map(c => c.uid))
    await setup({enemy:six(target('ordinary'),null,target('tech',{faction:'tech',atk:1500,statuses:[{type:'shield',amount:700}]}))})
    await cast('sp_super_bacteria')
    record('sp.resistance.halve-once.'+withSkills,[1000,withSkills ? 750 : 1500,withSkills ? 0 : 700],
      [battle.enemyField[0].atk,battle.enemyField[2].atk,shield(battle.enemyField[2])])
    await setup({enemy:six(null,target('t',{atk:7000,currentHp:2500}))})
    await cast('sp_crispr')
    record('sp.rewrite.only-atk.'+withSkills,[withSkills ? 2500 : 7000,2500,10000],
      [battle.enemyField[1].atk,battle.enemyField[1].currentHp,battle.enemyField[1].maxHp])
    await setup()
    await cast('sp_ancient_virus')
    record('sp.frozen.leader.'+withSkills,withSkills ? 25000 : 30000,battle.enemyLeaderHp)
    await setup({player:six(target('ally'))})
    await cast('sp_brain_awakening')
    record('sp.brain.one-swift.'+withSkills,[withSkills ? 1 : 0,withSkills ? 1 : 0,withSkills ? 1 : 0],
      [...battle.playerField.filter(Boolean).map(c => tagged(c).filter(t => t === 'swift_boost').length),
        battle.skillEvents.filter(e => e.type === 'REVEAL_HAND').length])
  }

  for (const acting of ['player','enemy']) {
    const defending = acting === 'player' ? 'enemy' : 'player'
    const attacker = (uid,atk) => target(uid,{atk,skills:[{nameEn:'Overpower'}]})
    await setup({activeSide:acting,phase:'battle',[acting]:six(attacker('light',500),attacker('exact',1000),attacker('over',2000)),
      [defending]:six(null,null,target('protected',{currentHp:1500,atk:0}))})
    await perform(() => battle.summonSpCard(unit('sp_vaccine_shield','vaccine'),defending))
    record('save.granted.'+acting,[1,1,0],[charge(field(defending)[0]),charge(field(defending)[2]),charge(field(acting)[0])])
    const leaderBefore = battle[defending+'LeaderHp']
    for (const [index, expectedHp, uses, killed] of [[0,1000,1,false],[1,1,0,false],[2,0,0,true]]) {
      let hit
      const cues = await perform(() => { hit = battle.attack(index,2,{},acting) })
      const survivor = field(defending)[2]
      record(`save.sequence.${acting}.${index}`, [expectedHp,uses,killed,index === 1,index === 2 ? 1999 : 0],
        [survivor?.currentHp ?? 0,charge(survivor),hit?.defKilled,cues.some(c => c.name === 'survive' && c.side === defending && c.slot === 2),
          leaderBefore-battle[defending+'LeaderHp']],cues)
    }
  }
  for (const guarded of [false,true]) {
    await setup({phase:'battle',player:six(target('a',{atk:3000,currentHp:500,statuses:guarded ? [protection()] : []})),
      enemy:six(target('d',{atk:1500,currentHp:1000,statuses:guarded ? [protection(),{type:'shield',amount:3000}] : []}))})
    let hit
    await perform(() => { hit = battle.attack(0,0) })
    record('save.shield-before-hp-and-counter.'+guarded,guarded ? [1,0,1000,1,false,false] : [0,0,0,0,true,true],
      [battle.playerField[0]?.currentHp ?? 0,charge(battle.playerField[0]),battle.enemyField[0]?.currentHp ?? 0,
        charge(battle.enemyField[0]),hit.atkKilled,hit.defKilled])
  }
  for (const guarded of [false,true]) {
    await setup({phase:'battle',player:six(target('frail',{currentHp:500,statuses:[
      ...(guarded ? [protection()] : []),{type:'poison',turnsLeft:2,damage:1000}]}))})
    await perform(() => battle.endBattlePhase())
    record('save.poison.'+guarded,guarded ? [1,0] : [0,0],[battle.playerField[0]?.currentHp ?? 0,charge(battle.playerField[0])])
    await setup({enemy:six(null,null,target('protected',{currentHp:1000,statuses:guarded ? [protection()] : []}))})
    await perform(() => battle.summonSpCard(unit('sp_trex','trex'),'player'))
    record('save.aoe.'+guarded,guarded ? [1,0] : [0,0],[battle.enemyField[2]?.currentHp ?? 0,charge(battle.enemyField[2])])
  }

  // The bee takes 500 recoil before the defender counters in the same attack.
  for (const counter of [0,500]) {
    const bee = unit('bee_worker','bee',{currentHp:500,statuses:[protection()]})
    await setup({phase:'battle',player:six(bee),enemy:six(target('d',{atk:counter}))})
    let hit
    await perform(() => { hit = battle.attack(0,0) })
    record('save.recoil-then-counter.'+counter,[counter ? 0 : 1,0,Boolean(counter)],
      [battle.playerField[0]?.currentHp ?? 0,charge(battle.playerField[0]),hit.atkKilled])
  }
  for (const insect of [false,true]) {
    await setup({enemy:six(null,target('victim',{cost:1,tags:insect ? ['insect'] : [],currentHp:500,statuses:[protection()]}))})
    await perform(() => battle.playToField(unit('venus_flytrap','trap'),0))
    record('save.destroy-or-damage.'+insect,insect ? 0 : 1,battle.enemyField[1]?.currentHp ?? 0)
  }
  for (const id of ['sp_world_tree','sp_nanobot','sp_trex','sp_vaccine_shield']) {
    await setup({player:six(target('injured',{currentHp:1000})),enemy:six(null,target('enemy'))})
    await perform(() => battle.summonSpCard(unit(id,'sp',{skills:[]}),'player'))
    record('sp.no-skill.'+id,[1000,0,0,8000,0],[battle.playerField[0].currentHp,shield(battle.playerField[0]),
      charge(battle.playerField[0]),battle.enemyField[1].currentHp,battle.skillEvents.length])
  }
  await setup()
  await perform(() => battle.summonSpCard(unit('sp_vaccine_shield','vaccine'),'player'))
  await perform(() => battle.playToField(unit('red_blood_cell','later'),3))
  record('save.later-arrival',[1,0],[charge(battle.playerField[0]),charge(battle.playerField[3])])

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

  if (settlementOnly) {
    root.unmount()
    return {inventory,cases}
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
    await setup({player:p, enemy:e, discard, activeSide:timing === 'onTurnStart' ? 'enemy' : 'player', phase:timing === 'onPlay' ? 'main' : 'battle'})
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
      leaders:[battle.playerLeaderHp,battle.enemyLeaderHp],leaderShields:[battle.playerLeaderShield,battle.enemyLeaderShield],energy:[battle.playerEnergy,battle.enemyEnergy],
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

  await setup({ phase:'battle', player:six(unit('antibiotic_ultimate','source')) })
  const initialAtk = battle.playerField[0].atk
  await perform(() => battle.endBattlePhase())
  record('antibiotic_ultimate.end',Math.max(2000,initialAtk-1000),battle.playerField[0].atk)
  await setup({ phase:'battle', player:six(unit('sp_ancient_virus','source')), enemy:six(null,null,target('foe')) })
  await perform(() => battle.endBattlePhase())
  record('sp_ancient_virus.end',7000,battle.enemyField[2].currentHp)
  await setup({ activeSide:'enemy', player:six(unit('ant_queen_colony','source')) })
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
