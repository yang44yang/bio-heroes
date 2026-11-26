// Pair every scenario across seats and drive the production turn/attack entry points.
import { opp, SIDES } from '../../src/engine/sides.js'
import { viewFor, assertPublicShape, encodeIntent, decodeSync } from '../../src/engine/wire.js'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import React from 'react'
import { useBattle } from '../../src/hooks/useBattle.js'
import { usePvpHost } from '../../src/hooks/usePvpHost.js'
import { initialBattleState } from '../../src/engine/battleReducer.js'

export async function checkTurnEndAndLeaderShield({ setup, perform, record, current, unit, target, six }) {
  const field = side => current()[side + 'Field']
  const leader = side => [current()[side + 'LeaderHp'], current()[side + 'LeaderShield']]
  const finish = side => side === 'player' ? current().endBattlePhase() : current().startPlayerTurn()
  const striker = (uid, atk) => target(uid, { faction: 'nature', atk })
  const titan = (uid, hp, extra = {}) => unit('sp_bone_titan', uid, { currentHp: hp, atk: 0, ...extra })
  const syringe = (uid, atk, extra = {}) => unit('antibiotic_ultimate', uid, { atk, ...extra })
  const virus = (uid, extra = {}) => unit('sp_ancient_virus', uid, extra)
  for (const side of SIDES) {
    const foe = opp(side)
    const check = (key, expected, actual) => record('turn-shield.' + side + '.' + key, expected, actual)
    const prepare = (activeSide, own, other, hp = 30000) => setup({
      activeSide, phase: 'battle', [side]: own, [foe]: other, leader: hp, enemyLeader: hp,
    })
    const attack = (i, j) => perform(() => current().attack(i, j, {}, foe))
    const hitLeader = async (index, expected, label) => {
      let hit
      await perform(() => { hit = current().attack(index, -1, {}, foe) })
      check(label, expected, [...leader(side), hit?.defShieldAbsorbed, hit?.defActualDmg, current().winner])
    }

    await prepare(foe, six(null, titan('titan', 2100)), six(...[2000,1000,2400,2600,1800].map((n,i) => striker('s'+i,n))))
    await attack(0,1)
    check('alive', [700,30000,0], [field(side)[1]?.currentHp,...leader(side)])
    const cues = await attack(1,1)
    check('killed-full', [null,30000,5000,30000,0,true], [field(side)[1],...leader(side),...leader(foe),
      cues.some(c => c.side === side && c.slot === -1 && c.name === 'shield')])
    await hitLeader(2, [30000,2600,2400,0,null], 'full-block')
    const snap = JSON.parse(JSON.stringify(current().snapshotEngine()))
    const guest = viewFor(foe, snap.battleState)
    assertPublicShape(guest)
    check('guest-perspective', [2600,0], [guest.enemy.leaderShield, guest.player.leaderShield])
    await perform(() => current().hydrateEngine(snap))
    check('resume-spent-shield', [30000,2600], leader(side))
    await hitLeader(3, [30000,0,2600,0,null], 'exact-block')
    await hitLeader(4, [28200,0,0,1800,null], 'after-break')

    await prepare(foe, six(titan('titan',700)), six(striker('kill',1000),striker('strong',5600),striker('finish',400)), 1000)
    await attack(0,0)
    check('wounded-no-heal', [1000,5000], leader(side))
    await hitLeader(1,[400,0,5000,600,null],'partial-block-survives')
    await hitLeader(2,[0,0,0,400,foe],'lethal-after-break')

    await prepare(foe, six(titan('front',700), target('weak',{currentHp:1000,faction:'nature'})),
      six(striker('kill',1000), unit('sp_trex','pierce',{atk:4000})), 500)
    await attack(0,0)
    await attack(1,1)
    check('overflow-absorbed',[500,2000,null],[...leader(side),current().winner])

    await prepare(foe, six(titan('front',700)), six(striker('kill',1000)), 500)
    await attack(0,0)
    await perform(() => current().summonSpCard(virus('entry'),foe))
    check('entry-damage-absorbed',[500,0,null],[...leader(side),current().winner])

    await prepare(foe, six(titan('blank',700,{skills:[]})), six(striker('kill',1000)))
    await attack(0,0)
    check('removed-skill', [null,30000,0], [field(side)[0],...leader(side)])
    await setup({ activeSide:side, [side]:six(titan('healthy',15000)) })
    await perform(() => current().playToField(unit('red_blood_cell','substitute'),0,side))
    check('replaced-alive', ['red_blood_cell',0], [field(side)[0]?.id,leader(side)[1]])

    await prepare(foe, six(null,titan('first',700),null,null,titan('second',700)), six(virus('source')))
    await perform(() => finish(foe))
    check('two-deaths-stack-once',[null,null,30000,10000],[field(side)[1],field(side)[4],...leader(side)])
    await perform(() => finish(foe))
    check('repeated-handoff', [30000,10000],leader(side))
    await perform(() => current().startBattle({}))
    check('new-game-clears-shield',[30000,0],leader(side))

    const strength = (seat, i) => field(seat)[i]?.atk
    await prepare(side, six(syringe('fresh',6000),syringe('near',2300),syringe('floor',2000),syringe('debuffed',1400),
      syringe('control',6000,{skills:[]}),striker('neighbor',6000)), six(syringe('opposing',6000)))
    await perform(() => finish(side))
    check('own-turn-attack-and-floor',[5000,2000,2000,1400,6000,6000,6000],
      [...field(side).map(c=>c.atk),strength(foe,0)])
    await perform(() => current().endMainPhase(foe))
    await perform(() => finish(foe))
    check('opposing-turn', [5000,5000], [strength(side,0),strength(foe,0)])
    await perform(() => current().endMainPhase(side))
    await perform(() => finish(side))
    check('two-own-ends', [4000,2000,2000,1400],field(side).slice(0,4).map(c=>c.atk))

    await prepare(side, six(null,virus('spread'),null,null,syringe('ally',6000)),
      six(null,target('first'),null,titan('armored',15000),target('saved',{currentHp:500,statuses:[{type:'herd_immunity',uses:1}]}),target('lethal',{currentHp:1000})))
    await perform(() => finish(side))
    check('plague-real-slots-and-defenses', [null,7000,null,14300,1,null],field(foe).map(c=>c?.currentHp??null))
    check('plague-no-friendly-or-leader-damage', [6000,unit('antibiotic_ultimate','base').hp,30000,0,30000,0],
      [field(side)[1].currentHp,field(side)[4].currentHp,...leader(side),...leader(foe)])
    const spread = current().skillEvents.filter(e=>e.skillKey==='Plague Spread')
    check('plague-reported-damage',[[1,1000],[3,700],[4,499],[5,1000]],spread.map(e=>[e.targetSlot,e.damage]))
    await prepare(foe, six(virus('idle')), six(target('foe')))
    await perform(() => finish(foe))
    check('plague-wrong-turn', 8000, field(foe)[0].currentHp)
    await prepare(side,six(virus('control',{skills:[]})),six(target('foe')))
    await perform(() => finish(side))
    check('plague-no-skill',8000,field(foe)[0].currentHp)
    await prepare(side,six(virus('no-targets')),six())
    await perform(() => finish(side))
    check('plague-empty-field',[30000,0,0],[...leader(foe),current().skillEvents.filter(e=>e.skillKey==='Plague Spread').length])
    await prepare(side,six(virus('one'),virus('two')),six(target('survivor'),null,null,null,target('doomed',{currentHp:1000})))
    await perform(() => finish(side))
    check('two-sources', [6000,null,3], [field(foe)[0].currentHp,field(foe)[4],current().skillEvents.filter(e=>e.skillKey==='Plague Spread').length])
    await prepare(side,six(virus('before-start')),six(unit('sunflower_charger','sun',{currentHp:1000})))
    await perform(() => finish(side))
    if (foe === 'enemy') await perform(() => current().beginEnemyTurn())
    check('lethal-before-next-start',[null,0],[field(foe)[0],current().skillEvents.filter(e=>e.skillKey==='Photosynthesis Supply').length])
    await prepare(foe, six(virus('gone',{currentHp:500,atk:0}),syringe('gone-too',6000,{currentHp:500})), six(striker('kill1',4000),striker('kill2',4000)))
    await attack(0,0)
    await attack(1,1)
    await perform(() => finish(foe))
    await perform(() => current().endMainPhase(side))
    await perform(() => finish(side))
    check('dead-sources', [null,null,0], [field(side)[0],field(side)[1],current().skillEvents.filter(e=>['Plague Spread','Resistance Crisis'].includes(e.skillKey)).length])
  }
  await checkGuestHandoff({ record, unit, six, target })
}

// Replay the real guest end-turn message with a pending attack and an SP choice.
// Titan dies, its shield absorbs Frozen Release, then the new virus gets its turn-end.
async function checkGuestHandoff({ record, unit, six, target }) {
  const root = createRoot(document.createElement('div'))
  const adapter = { current: null }, receive = { current: null }, frames = []
  const client = { send: frame => { frames.push(frame); return true } }
  const hand = { hand: [], drawPileCount: 0, draw: () => [] }
  let battle
  function Host() {
    battle = useBattle({ remoteEnemy: true })
    usePvpHost({ enabled: true, client, gameFrameRef: receive, battle, playerHand: hand, enemyHand: hand, adapterRef: adapter })
    return null
  }
  const roll = Math.random
  try {
    flushSync(() => root.render(React.createElement(Host)))
    const state = structuredClone(initialBattleState)
    state.activeSide = 'enemy'
    state.player.phase = 'ended'
    state.enemy.phase = 'battle'
    state.player.field = six(unit('sp_bone_titan','titan',{currentHp:700,atk:0}),target('survivor'))
    state.enemy.field = six(target('finisher',{faction:'nature',atk:1000}))
    const sp = unit('sp_ancient_virus','new-virus')
    flushSync(() => battle.hydrateEngine({ battleState: state, enemySpDeck: [sp],
      pendingEnemySpSummon: { side:'enemy', candidates:[sp], rule:'auto' } }))
    const saved = adapter.current.snapshot()
    adapter.current.hydrate({ ...saved, pendingAttack: { atkSlot:0, defSlot:0 } })
    Math.random = () => 0.9
    receive.current(encodeIntent('endTurn', {}, 1, saved.g))
    await new Promise(resolve => setTimeout(resolve, 25))
    const received = frames.at(-1)
    record('turn-shield.guest.pending-attack-before-summon', [30000,0,null],
      [battle.playerLeaderHp,battle.playerLeaderShield,battle.playerField[0]])
    record('turn-shield.guest.pending-summon-before-handoff', ['player',true,7000],
      [battle.battleState.activeSide,battle.enemyField.some(c=>c?.id===sp.id),battle.playerField[1]?.currentHp])
    record('turn-shield.guest.sync', [true,1,30000,0,7000],
      [decodeSync(received).ok,received.ack,received.state.enemy.leaderHp,received.state.enemy.leaderShield,received.state.enemy.field[1]?.currentHp])
  } finally {
    Math.random = roll
    root.unmount()
  }
}
