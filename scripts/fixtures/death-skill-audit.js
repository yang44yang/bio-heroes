import { SIDES, opp } from '../../src/engine/sides.js'

export async function checkDeathSkills({ setup, perform, record, current, unit, six, target }) {
  const field = side => current()[side + 'Field']
  const leader = side => current()[side + 'LeaderHp']
  const discard = side => current()[side + 'Discard'].map(c => c.uid)
  const stats = c => c && [c.atk, c.currentHp, c.maxHp]
  const events = key => current().skillEvents.filter(e => e.skillKey === key)
  const hp = side => field(side).map(c => c?.currentHp ?? null)
  const only = src => unit(src, 'source', { atk: 0, currentHp: 900 })
  const ids = [['moss_pioneer','Spore Spread'], ['common_cold_virus','Droplet Spread'], ['heart_engine','Core of Life']]
  for (const side of SIDES) {
    const foe = opp(side)
    const check = (name, expected, actual) => record('death.' + side + '.' + name, expected, actual)
    const prepare = (own, other, options = {}) => setup({ phase:'battle', activeSide:foe, [side]:own, [foe]:other,
      leader:24000, enemyLeader:24000, ...options })
    const kill = () => perform(() => current().attack(0, 1, {}, foe))
    const setter = side === 'player' ? 'setPlayerField' : 'setEnemyField'
    const finishSources = uids => perform(() => current()[setter](f => f.map(c =>
      c && uids.includes(c.uid) ? { ...c, currentHp:0 } : c)))
    const foeUnit = () => target('attacker', { atk:1000 })
    const ownLeader = n => side === 'player' ? {leader:n} : {enemyLeader:n}
    for (const [id,key] of ids) {
      const observe = () => [leader(side), leader(foe), field(foe)[0].currentHp, stats(field(side)[4]), events(key).length]
      const expected = [24000,24000,8000,[1000,8000,10000],0]
      await prepare(six(null, { ...only(id), currentHp:3500 },null,null,target('friend')),six(foeUnit()))
      await kill()
      check(id + '.survives', [...expected,true], [...observe(),field(side)[1].currentHp > 0])
      await prepare(six(null,{ ...only(id),skills:[] },null,null,target('friend')),six(foeUnit()))
      await kill()
      check(id + '.missing-skill', [...expected,null], [...observe(),field(side)[1]])
      await prepare(six(null,only(id),null,null,target('friend')),six(foeUnit()),{ phase:'main',activeSide:side })
      await perform(() => current().playToField(unit('thermometer_alarm','swap'),1,side))
      check(id + '.living-replacement', [...expected,'swap'], [...observe(),field(side)[1]?.uid])
    }

    for (const [initial, cap, gain] of [[24000,30000,500],[4980,5000,20],[5000,5000,0],[39800,40000,200]]) {
      await prepare(six(null,only('moss_pioneer'),target('ally')),six(foeUnit()),{
        ...ownLeader(initial),engine:{[side+'InitLeaderHp']:cap} })
      const cues = await kill()
      check('moss.cap-' + cap + '.from-' + initial, [initial+gain,24000,8000,gain?[gain]:[],Boolean(gain),gain?1:0],
        [leader(side),leader(foe),field(side)[2].currentHp,events('Spore Spread').map(e=>e.amount),
          cues.some(c=>c.side===side && c.slot===-1 && c.name==='heal'),
          current().battleLog.filter(s=>s.includes('孢子散播')).length])
    }
    await prepare(six(unit('moss_pioneer','a'),null,unit('moss_pioneer','b')),six(),ownLeader(29350))
    await finishSources(['a','b'])
    check('moss.two-deaths',[30000,[500,150],['a','b']],[leader(side),events('Spore Spread').map(e=>e.amount),discard(side)])
    const snap = JSON.parse(JSON.stringify(current().snapshotEngine()))
    await perform(() => current().hydrateEngine(snap))
    check('moss.resume-no-repeat',[30000,['a','b'],0],[leader(side),discard(side),events('Spore Spread').length])

    for (const [roll,index] of [[0,1],[0.999,5]]) {
      await prepare(six(null,only('common_cold_virus'),null,target('friend')),
        six(null,target('near',{faction:'tech'}),null,null,null,target('far',{faction:'nature'})))
      const saved = Math.random
      let cues
      try { Math.random = () => roll; cues = await finishSources(['source']) } finally { Math.random = saved }
      const expected = [null,8000,null,null,null,8000]
      expected[index] -= 500
      check('cold.random-slot-' + index, [expected,8000,24000,24000,[[index,500]],true],
        [hp(foe),field(side)[3].currentHp,leader(side),leader(foe),events('Droplet Spread').map(e=>[e.targetSlot,e.damage]),
          cues.some(c=>c.side===foe && c.slot===index && c.name==='spread')])
    }
    for (const [tag,defender,lost,absorbed,remaining,cue] of [
      ['armor',unit('sp_bone_titan','t',{currentHp:3000}),350,0,2650,'spread'],
      ['fatal-save',target('t',{currentHp:200,statuses:[{type:'herd_immunity',uses:1}]}),199,0,1,'survive'],
      ['shield',target('t',{statuses:[{type:'shield',amount:1000}]}),0,500,8000,'shieldLoss'],
      ['break-shield',target('t',{statuses:[{type:'shield',amount:200}]}),300,200,7700,'shieldBreak'],
    ]) {
      await prepare(six(only('common_cold_virus')),six(null,null,null,defender))
      const cues = await finishSources(['source'])
      check('cold.'+tag, [remaining,[[lost,absorbed]],true],
        [field(foe)[3]?.currentHp,events('Droplet Spread').map(e=>[e.damage,e.absorbed]),cues.some(c=>c.side===foe && c.slot===3 && c.name===cue)])
    }
    await prepare(six(null,only('common_cold_virus')),six())
    await finishSources(['source'])
    check('cold.empty', [24000,24000,0],[leader(side),leader(foe),events('Droplet Spread').length])
    await prepare(six(unit('common_cold_virus','a'),unit('common_cold_virus','b')),six(null,unit('moss_pioneer','m',{currentHp:200}),null,null,target('last')))
    const saved = Math.random
    try { Math.random = () => 0; await finishSources(['a','b']) } finally { Math.random = saved }
    check('cold.retarget-and-chain', [null,7500,['m','last'],['m'],['a','b'],24500,24000],
      [field(foe)[1],field(foe)[4]?.currentHp,events('Droplet Spread').map(e=>e.targetUid),discard(foe),discard(side),leader(foe),leader(side)])

    await prepare(six(target('odd',{atk:1001,currentHp:4001,maxHp:6501}),only('heart_engine'),
      target('other',{faction:'nature'}),null,target('min',{atk:1,currentHp:1,maxHp:1}),target('full',{currentHp:10000})),six(foeUnit()))
    const cues = await kill()
    check('heart.targets-and-rounding',[[500,2000,3250],null,[1000,8000,10000],null,[0,1,1],[500,5000,5000]],field(side).map(stats))
    check('heart.only-allies',[24000,24000,[1000,8000,10000],['odd','min','full']],
      [leader(side),leader(foe),stats(field(foe)[0]),events('Core of Life').map(e=>e.targetUid)])
    check('heart.feedback',['weaken'],cues.filter(c=>c.side===side && c.slot===0).map(c=>c.name))
    await prepare(six(null,only('heart_engine'),null,target('other',{faction:'tech'})),six(foeUnit()))
    await kill()
    check('heart.no-body',[0,[1000,8000,10000]],[events('Core of Life').length,stats(field(side)[3])])
    await prepare(six(unit('heart_engine','a'),unit('heart_engine','b'),target('ally'),target('fallen')),six())
    await finishSources(['a','b','fallen'])
    check('heart.double-death',[[250,2000,2500],['ally','ally'],['a','b','fallen']],
      [stats(field(side)[2]),events('Core of Life').map(e=>e.targetUid),discard(side)])
    await prepare(six(only('heart_engine'),target('buffed',{atk:3001,statuses:[{type:'atk_boost',amount:1001,turnsLeft:1}]})),
      six(unit('hiv_hunter','hunter')), {activeSide:side})
    await finishSources(['source'])
    check('heart.under-hunter', [1200,3200,4000],stats(field(side)[1]))
    const otherSetter = foe === 'player' ? 'setPlayerField' : 'setEnemyField'
    await perform(()=>current()[otherSetter](f=>f.map(()=>null)))
    check('heart.hunter-leaves',[1500,4000,5000],stats(field(side)[1]))
    await perform(()=>side==='player' ? current().endBattlePhase() : current().startPlayerTurn())
    check('heart.buff-expires',[1000,4000,5000],stats(field(side)[1]))
    await perform(()=>current().summonSpCard(unit('sp_world_tree','tree'),side))
    check('heart.heal-new-cap', [1000,5000,5000],stats(field(side)[1]))

    await prepare(six(only('heart_engine'),null,target('wounded',{atk:0})),
      six(unit('hiv_hunter','one'),unit('hiv_hunter','two'),null,null,target('striker',{atk:4700})))
    await perform(()=>current().attack(4,2,{},foe))
    check('heart.damage-under-two-hunters',420,field(side)[2].currentHp)
    await finishSources(['source'])
    check('heart.halves-visible-wound',[0,210,3200],stats(field(side)[2]))
    for (const [uid,hp,cap] of [['two',850,4000],['one',1650,5000]]) {
      await perform(()=>current()[otherSetter](f=>f.map(c=>c?.uid===uid?null:c)))
      check('heart.recover-layer-'+uid,[0,hp,cap],stats(field(side)[2]))
    }
  }
}
