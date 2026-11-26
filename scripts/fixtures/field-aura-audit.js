// Run through the production hook on both seats, including field changes in a single attack.
import { viewFor } from '../../src/engine/wire.js'
import { SIDES, opp } from '../../src/engine/sides.js'

export async function checkFieldAuras({ setup, perform, record, current, unit, six, target }) {
  const field = side => current()[side + 'Field']
  const place = (side, card, slot) => current().preplaceCard(side,card,slot,{fatigued:false,triggerOnPlay:false})
  const stats = card => card && [card.atk, card.currentHp, card.maxHp]
  const attacker = (uid, faction, atk = 2000) => target(uid, { faction, atk, currentHp: 8000, maxHp: 10000 })
  const titan = (extra = {}) => unit('sp_bone_titan', 'titan', extra)
  for (const side of SIDES) {
    const foe = opp(side)
    for (const [sourceId, faction] of [['surgical_mask', 'pathogen'], ['hiv_hunter', 'body']]) {
      const hunter = sourceId === 'hiv_hunter'
      const prefix = sourceId + '.' + side + '.'
      const check = (name, expected, actual) => record(prefix + name, expected, actual)
      const plain = [2000, 8000, 10000]
      const reduced = hunter ? [1600, 6400, 8000] : [1500, 8000, 10000]
      const source = () => unit(sourceId, 'source')
      const marker = unit('red_blood_cell','marker')
      const actor = () => field(foe)[3]
      await setup({ activeSide:side, [side]:six(attacker('ally',faction)), [foe]:six(null,attacker('wrong','nature'),null,attacker('affected',faction)),
        discard:[marker], enemyDiscard:[marker] })
      const cues = await perform(() => current().playToField(source(),4,side))
      check('source-enters', [reduced,plain,plain], [stats(actor()),stats(field(foe)[1]),stats(field(side)[0])])
      check('weakening-cue',['weaken'],cues.filter(c=>c.side===foe && c.slot===3).map(c=>c.name))
      // A second unit enters after the source. No second application on the original.
      await perform(() => place(foe,unit('red_blood_cell','new',{faction}),5))
      check('new-unit',hunter ? [800,2000,2000] : [500,2500,2500],stats(field(foe)[5]))
      const snapshot = JSON.parse(JSON.stringify(current().snapshotEngine()))
      const guest = viewFor('enemy', snapshot.battleState)
      check('guest-sees-stats',reduced,stats(guest[foe==='enemy'?'player':'enemy'].field[3]))
      await perform(() => current().hydrateEngine(snapshot))
      check('resume',reduced,stats(actor()))

      await perform(() => current().endMainPhase(side))
      await perform(() => current().attack(0,3,{},side))
      // Same-faction combat avoids advantage. Source ally hits for 2000, weakened card counters.
      check('counter',[reduced[0],reduced[1]-2000,8000-reduced[0]],[actor().atk,actor().currentHp,field(side)[0].currentHp])
      const replace = unit('surgical_mask','blank',{skills:[]})
      await perform(() => place(side,replace,4))
      check('leave-after-damage',[2000,6000,10000],stats(actor()))
      check('new-unit-restored',[1000,2500,2500],stats(field(foe)[5]))

      for (const present of [true,false]) {
        const placedSource = present ? source() : {...source(),skills:[]}
        for (const slot of [0,-1]) {
          await setup({activeSide:foe,phase:'battle',[foe]:six(null,attacker('actor',faction)),
            [side]:six(attacker('target','nature',0),null,null,null,placedSource)})
          const before = slot === -1 ? current()[side+'LeaderHp'] : field(side)[slot].currentHp
          await perform(() => current().attack(1,slot,{},foe))
          const after = slot === -1 ? current()[side+'LeaderHp'] : field(side)[slot].currentHp
          check((slot===-1 ? 'leader' : 'unit') + (present ? '-aura' : '-control'),present ? reduced[0] : 2000,before-after)
        }
      }

      await setup({activeSide:side,[side]:six(source(),null,unit(sourceId,'second')), [foe]:six(null,null,null,attacker('affected',faction))})
      check('two-sources',hunter ? [1280,5120,6400] : [1000,8000,10000],stats(actor()))
      await perform(() => place(side,replace,0))
      check('one-source-left',reduced,stats(actor()))
      await perform(() => place(side,{...replace,uid:'blank2'},2))
      check('last-source-left',plain,stats(actor()))

      // Kill the source in ordinary combat. A hunter can revive, so force the non-revival roll.
      const roll = Math.random
      try {
        Math.random = () => 0.99
        await setup({activeSide:foe,phase:'battle',[side]:six(source()),
          [foe]:six(attacker('finisher','nature',10000),null,null,attacker('affected',faction))})
        await perform(() => current().attack(0,0,{},foe))
        check('source-killed',[null,plain],[field(side)[0],stats(actor())])
      } finally { Math.random = roll }
    }

    const check = (name,expected,actual) => record('armor.'+side+'.'+name,expected,actual)
    for (const mode of ['hit','no-skill','counter','shield','advantage','awakened','zero']) {
      const hasArmor = mode !== 'no-skill'
      const card = titan({atk:0,statuses:mode==='shield' ? [{type:'shield',amount:500}] : [],
        ...(hasArmor ? {} : {skills:[]})})
      const hitter = attacker('striker',mode==='advantage' ? 'pathogen' : 'nature',mode==='zero' ? 0 : 2000)
      const active = mode==='counter' ? side : foe
      await setup({activeSide:active,phase:'battle',[side]:six(null,card),[foe]:six(hitter)})
      let hit
      await perform(() => { hit = current().attack(active===side ? 1 : 0, active===side ? 0 : 1,
        {awakened:mode==='awakened'},active) })
      const damage = {hit:1400,'no-skill':2000,counter:1400,shield:900,advantage:1680,awakened:2800,zero:0}[mode]
      check(mode,[damage,damage],[15000-field(side)[1].currentHp,active===side ? hit.atkActualDmg : hit.defActualDmg])
    }

    await setup({activeSide:foe,[side]:six(titan(),null,null,attacker('ordinary','nature'))})
    await perform(() => current().playEventCard(unit('event_global_pandemic','event'),{},foe))
    check('event-and-neighbor',[13600,6000],[field(side)[0].currentHp,field(side)[3].currentHp])
    await perform(() => current().summonSpCard(unit('sp_trex','trex'),foe))
    check('skill-and-neighbor',[11500,3000],[field(side)[0].currentHp,field(side)[3].currentHp])
    await perform(() => place(side,unit('red_blood_cell','replacement'),0))
    await perform(() => current().summonSpCard(unit('sp_trex','another'),foe))
    check('replacement-no-armor',null,field(side)[0])
    await setup({activeSide:side,phase:'battle',[side]:six(titan({statuses:[{type:'poison',damage:500,turnsLeft:1}]}))})
    await perform(() => side==='player' ? current().endBattlePhase() : current().startPlayerTurn())
    check('poison',14650,field(side)[0].currentHp)
    await setup({activeSide:foe,[side]:six(titan({currentHp:2500}))})
    await perform(() => current().playEventCard(unit('event_emergency_surgery','surgery'),{},foe))
    check('direct-destruction',null,field(side)[0])

    // A lethal exchange is simultaneous. Losing the hunter cannot save an already-lethal target.
    const source = unit('hiv_hunter','hunter',{currentHp:500,atk:2000,skills:[{nameEn:'Immune Collapse'}]})
    await setup({activeSide:side,phase:'battle',[side]:six(attacker('fragile','body',2000)),
      [foe]:six(source)})
    const setter = side==='player' ? current().setPlayerField : current().setEnemyField
    await perform(() => setter(row=>row.map(c=>c && {...c,currentHp:2200})))
    await perform(() => current().attack(0,0,{},side))
    check('simultaneous-death',[null,null],[field(side)[0],field(foe)[0]])
  }
}
