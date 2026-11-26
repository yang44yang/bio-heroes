// Exercise actual host actions for both seats, using the same hand-removal callback as a UI play.
export async function checkColonyAndResistance({ setup, perform, record, current, unit, six, target }) {
  const ids = field => field.map(c => c?.id ?? null)
  const protectedByEvent = card => card?.statuses.some(s => s.type === 'immune_tech' && s.source === 'event_drug_resistance') ?? false
  const ant = uid => unit('ant_soldier', uid)
  const queen = uid => unit('ant_queen_colony', uid)
  const event = () => unit('event_drug_resistance', 'event')
  const tech = uid => target(uid, {faction:'tech', atk:1000})
  const pathogen = uid => target(uid, {faction:'pathogen', subType:'bacteria', atk:0})
  for (const side of ['player','enemy']) {
    const foe = side === 'player' ? 'enemy' : 'player'
    const board = seat => current()[seat+'Field']
    const start = seat => seat === 'player' ? current().startPlayerTurn() : current().beginEnemyTurn()
    const finish = seat => seat === 'player' ? current().endBattlePhase() : current().startPlayerTurn()
    for (const mode of ['auto','choose','skip','invalid','self-only','non-ant','last-slot','replace','preplace','silent-preplace']) {
      const played = ant('played'), first = ant('other'), other = queen('queen')
      const hand = [played]
      if (mode === 'non-ant') hand.push(tech('tool'))
      else if (mode !== 'self-only') hand.push(first, other)
      const removed = []
      const remove = uid => {
        const idx = hand.findIndex(c => c.uid === uid)
        if (idx !== -1) { removed.push(uid); hand.splice(idx,1) }
      }
      const field = mode === 'last-slot' ? six(...Array.from({length:6},(_,i) => i === 3 ? null : tech('t'+i)))
        : six(tech('left'),null,null,mode === 'replace' ? tech('old') : null,null,tech('right'))
      await setup({activeSide:side, [side]:field, energy:1})
      current().setHandRefs({[side+'Hand']:hand,[side+'PlayCard']:remove,[foe+'Hand']:[ant('opponent')]})
      const placed = mode.endsWith('preplace')
      await perform(() => {
        if (placed) current().preplaceCard(side,played,3,{fatigued:true,triggerOnPlay:mode === 'preplace'})
        else {
          const choice = mode === 'choose' ? 'queen' : mode === 'invalid' ? 'opponent' : mode === 'skip' ? null : undefined
          const result = current().playToField(played,3,side,choice)
          if (!result.ok) throw Error(result.reason)
        }
        remove(played.uid)
      })
      const ally = ['auto','replace','preplace'].includes(mode) ? first : mode === 'choose' ? other : null
      const expected = ids(field)
      expected[3] = played.id
      if (ally) expected[1] = ally.id
      record('rally.'+side+'.'+mode, [expected, ally ? [ally.uid,'played'] : ['played'], placed ? 1 : 0, ally ? 1 : 0],
        [ids(board(side)),removed,current()[side+'Energy'], current().skillEvents.filter(e => e.skillKey === 'Pheromone Rally').length])
    }

    for (const [name,count,gaps,roll,slots] of [
      ['left',1,[1,4],0,[1]], ['right',1,[1,4],0.999,[4]], ['two',2,[1,4],0.999,[1,4]],
      ['last',2,[4],0,[4]], ['full',1,[],0,[]], ['absent',0,[4],0,[]],
    ]) {
      const field = six(...Array.from({length:6},(_,i) => gaps.includes(i) ? null : tech('t'+i)))
      for (let i=0;i<count;i++) field[i===0 ? 0 : 2] = queen('queen'+i)
      await setup({activeSide:'enemy',[side]:field, [foe]:six(queen('other-queen'))})
      const random = Math.random
      try { Math.random = () => roll; await perform(() => start(side)) } finally { Math.random = random }
      const ants = board(side).map((c,i)=>({c,i})).filter(({c}) => c?.id==='ant_soldier')
      const state = current().snapshotEngine().battleState[side]
      record('colony.'+side+'.'+name,[slots,slots.length, true,slots.length,0],
        [ants.map(a=>a.i),new Set(ants.map(a=>a.c.uid)).size,
          ants.every(({c}) => c.atk===1500 && c.currentHp===1000 && c.type==='character' && c.skills[0]?.nameEn==='Pheromone Rally' && state.summoned.includes(c.uid)),
          current().skillEvents.filter(e=>e.skillKey==='Colony Summon').length, board(foe).filter(c=>c?.id==='ant_soldier').length])
    }

    for (const mode of ['one','multiple','wrong-faction','empty','short-energy','wrong-phase']) {
      const field = six(null,tech('friend'),null,null,null,null)
      if (['one','multiple','short-energy','wrong-phase'].includes(mode)) field[4]=pathogen('eligible')
      if (mode==='multiple') field[0]=pathogen('earlier')
      const cost = mode==='short-energy' ? 4 : 5
      await setup({activeSide:side,phase:mode==='wrong-phase'?'battle':'main',energy:cost,
        [side]:mode==='empty' ? six() : field, [foe]:six(pathogen('enemy'))})
      let result
      const random = Math.random
      try { Math.random = () => 0.99; await perform(() => { result=current().playEventCard(event(),{},side) }) }
      finally { Math.random = random }
      const legal = mode!=='short-energy' && mode!=='wrong-phase'
      record('resistance.'+side+'.'+mode, [legal,legal ? 0 : cost,legal ? 1 : 0,['one','multiple'].includes(mode)? ['eligible'] : [],false],
        [result.ok,current()[side+'Energy'],current()[side+'Discard'].filter(c=>c.id===event().id).length,
          board(side).filter(protectedByEvent).map(c=>c.uid),board(foe).some(protectedByEvent)])
    }

    for (const mode of ['eligible','too-early','full']) {
      const sp = [unit('sp_world_tree','six'),unit('sp_crispr','seven')]
      const field = mode==='full' ? six(...Array.from({length:6},(_,i) => pathogen('p'+i))) : six(pathogen('ally'))
      await setup({activeSide:side,energy:5,turn:mode==='too-early' ? 3 : 6,[side]:field,engine:{[side+'SpDeck']:sp}})
      let result
      await perform(() => { result=current().playEventCard(event(),{},side) })
      record('resistance.'+side+'.sp-'+mode,[mode==='eligible' ? ['six'] : [],1],
        [result.spCandidates.map(c => c.uid),board(side).filter(protectedByEvent).length])
    }

    // A full cycle: own attack receives tech counter, next opposing play/attack, expiry at next own start.
    await setup({activeSide:side,energy:7,[side]:six(null,pathogen('p')),
      [foe]:six(tech('counter'),target('nature',{faction:'nature',atk:500}))})
    await perform(() => current().playEventCard(event(),{},side))
    await perform(() => current().endMainPhase(side))
    const hp = () => board(side)[1]?.currentHp
    const initial = hp()
    const immuneAtTarget = cues => cues.some(c => c.side === side && c.slot === 1 && c.name === 'immune')
    const counterCues = await perform(() => current().attack(1,0,{},side))
    record('resistance.'+side+'.tech-counter',[initial,true,true],[hp(),protectedByEvent(board(side)[1]),immuneAtTarget(counterCues)])
    await perform(() => finish(side))
    if (foe==='enemy') await perform(() => start(foe))
    const skillCues = await perform(() => current().playToField(unit('hand_sanitizer','sanitizer'),4,foe))
    record('resistance.'+side+'.tech-skill',[initial,true,true],[hp(),protectedByEvent(board(side)[1]),immuneAtTarget(skillCues)])
    await perform(() => current().endMainPhase(foe))
    const attackCues = await perform(() => current().attack(0,1,{},foe))
    record('resistance.'+side+'.tech-attack',[initial,true],[hp(),immuneAtTarget(attackCues)])
    const otherCues = await perform(() => current().attack(1,1,{},foe))
    record('resistance.'+side+'.other-faction',[true,false],[hp()<initial,immuneAtTarget(otherCues)])
    await perform(() => finish(foe))
    if (side==='enemy') await perform(() => start(side))
    record('resistance.'+side+'.expired',false,protectedByEvent(board(side)[1]))
    const remaining = hp()
    await perform(() => current().endMainPhase(side))
    await perform(() => current().attack(1,0,{},side))
    record('resistance.'+side+'.damage-after-expiry',true,hp()<remaining)

    // Refresh the same ally without stacking or removing its independent, longer immunity.
    const ally = pathogen('protected')
    ally.statuses = [{type:'immune_tech',turnsLeft:99}]
    await setup({activeSide:side,energy:10,[side]:six(null,ally)})
    for (let i=0; i<2; i++) await perform(() => current().playEventCard(event(),{},side))
    const sources = () => board(side)[1].statuses.filter(s => s.type==='immune_tech').map(s => s.source ?? 'innate')
    record('resistance.'+side+'.refresh',['innate','event_drug_resistance'],sources())
    await perform(() => current().endMainPhase(side))
    await perform(() => finish(side))
    if (foe==='enemy') await perform(() => start(foe))
    await perform(() => current().endMainPhase(foe))
    await perform(() => finish(foe))
    if (side==='enemy') await perform(() => start(side))
    record('resistance.'+side+'.independent-protection',['innate'],sources())

    // A removal effect has no incoming damage to prevent.
    await setup({activeSide:side,energy:5,[side]:six({...pathogen('low'),currentHp:3000})})
    await perform(() => current().playEventCard(event(),{},side))
    await perform(() => current().endMainPhase(side))
    await perform(() => finish(side))
    if (foe==='enemy') await perform(() => start(foe))
    await perform(() => current().playEventCard(unit('event_emergency_surgery','surgery'),{},foe))
    record('resistance.'+side+'.direct-removal',null,board(side)[0]?.uid ?? null)
  }
}
