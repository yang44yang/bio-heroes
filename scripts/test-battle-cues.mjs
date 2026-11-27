import assert from 'node:assert/strict'
import { boardCues, captureBoard, outcomeSounds } from '../src/appearance/battleCues.js'
import { triggerSkills } from '../src/engine/skillTriggers.js'
import cards from '../src/data/cards.js'

const unit = (id, uid, props = {}) => {
  const c = cards.find(c => c.id === id)
  return { ...c, uid, maxHp: c.hp, currentHp: c.hp, statuses: [], ...props }
}
const cavity = unit('cavity_bacteria','c')
const body = unit('red_blood_cell','b')
const cat = unit('cheetah_sprinter','n')
const bare = [null,null,null,null,null,null]
const snap = (player, enemy) => captureBoard({ playerField: player, enemyField: enemy, playerLeaderHp: 30, enemyLeaderHp: 30 })
for (const reverse of [false,true]) {
  const enemy = reverse ? 'player' : 'enemy'
  const owner = reverse ? 'enemy' : 'player'
  const board = (a,b) => reverse ? snap(b,a) : snap(a,b)
  const attack = defender => triggerSkills('onAttack', { attacker:cavity, defender, target:'card' })
  const positions = (cues,type) => cues.filter(c=>c.name===type).map(c=>[c.side,c.slot])
  for (const victim of [body,cat]) {
    const before = board([cavity],[victim])
    const events = attack(victim)
    const after = board([cavity],[{ ...victim, maxHp:victim.maxHp - (victim===body?500:0),currentHp:1300 }])
    assert.deepEqual(positions(boardCues(before,after,events),'corrosion'),victim===body?[[enemy,0]]:[])
  }
  const spreader = unit('covid_invader','v'), b2={...body,uid:'b2'}
  const field=[null,body,cat,b2,null,null]
  const spread = triggerSkills('onKill',{attacker:spreader,defender:cat,defSlot:2,enemyField:field,target:'card'})
  const before=board([spreader],field)
  const after=board([spreader],[null,{...body,currentHp:1000},null,{...b2,currentHp:1000},null,null])
  assert.deepEqual(positions(boardCues(before,after,spread),'spread'),[[enemy,1],[enemy,3]])
  assert.deepEqual(positions(boardCues(before,before,spread),'spread'),[])
  const clone = unit('ecoli_thug','new',{id:'ecoli_clone',currentHp:500,maxHp:500})
  const summon={type:'SUMMON_CARD',skillKey:'Rapid Fission',card:clone,slot:1}
  const empty=board(bare,bare), occupied=board([null,null,null,null,clone,null],bare)
  assert.deepEqual(positions(boardCues(empty,occupied,[summon]),'fission'),[[owner,4]])
  assert.deepEqual(boardCues(empty,empty,[summon]),[])
  assert.deepEqual(boardCues(empty,occupied,[]),[])
  const shielded={...body,statuses:[{type:'shield',amount:800}]}
  const shield=board([cavity],[shielded]), normal=board([cavity],[body])
  assert.deepEqual(positions(boardCues(normal,shield,[]),'shield'),[[enemy,0]])
  const shieldHit=[{type:'CARD_IMPACT',targetUid:body.uid,damage:0,absorbed:800}]
  assert.deepEqual(boardCues(shield,normal,shieldHit),[{side:enemy,slot:0,name:'shieldBreak'}])
  const partial = board([cavity],[{...body,statuses:[{type:'shield',amount:250}]}])
  assert.deepEqual(positions(boardCues(shield,partial,shieldHit),'shieldLoss'),[[enemy,0]])
  assert.deepEqual(outcomeSounds(boardCues(shield,partial,shieldHit)),[])
  assert.deepEqual(outcomeSounds(boardCues(shield,normal,[{type:'REMOVE_SHIELD',targetUid:body.uid}])),['shieldBreak'])
  assert.deepEqual(outcomeSounds(boardCues(shield,board([cavity],[null]),[])),[])
  const injured = board([cavity],[{ ...body, currentHp: body.maxHp - 600 }, { ...b2, currentHp: b2.maxHp - 500 }])
  const recovered = board([cavity],[shielded,b2])
  assert.deepEqual(outcomeSounds(boardCues(injured,recovered,[])),['shield','heal'])
  assert.deepEqual(outcomeSounds(boardCues(recovered,recovered,[{type:'HEAL',targetUid:body.uid,amount:500}])),[])
  const grown = board([cavity],[{ ...body, maxHp:body.maxHp+500, currentHp:body.currentHp+500 }])
  assert.deepEqual(outcomeSounds(boardCues(normal,grown,[])),[])
  const sideHp = enemy+'Hp', sideShield = enemy+'Shield'
  const leaderBefore = { ...normal, [sideHp]:20, [sideShield]:500 }
  assert.deepEqual(outcomeSounds(boardCues(leaderBefore,normal,[])),['shieldBreak','heal'])
  assert.deepEqual(outcomeSounds(boardCues(normal,leaderBefore,[])),['shield'])
  const hit = {type:'CARD_IMPACT',targetUid:body.uid,damage:500}
  const lost = board([cavity],[{...body,currentHp:body.currentHp-500}])
  assert.deepEqual(boardCues(normal,lost,[{...hit,guarded:true}]),[{side:enemy,slot:0,name:'guard'}])
  assert.deepEqual(boardCues(normal,lost,[{...hit,bypassedGuard:true}]),[{side:enemy,slot:0,name:'bypass'}])
  assert.deepEqual(boardCues(normal,lost,[hit]),[{side:enemy,slot:0,name:'strike'}])
  const fatal = board([cavity],[null])
  assert.deepEqual(boardCues(normal,fatal,[{...hit,guarded:true}]),[{side:enemy,slot:0,name:'guard'}])
  assert.deepEqual(boardCues(fatal,fatal,[]),[])
  const leaderHit = {...normal,[enemy+'Hp']:20}
  assert.deepEqual(boardCues(normal,leaderHit,[{type:'GUARD_BYPASS_LEADER',targetSide:enemy}]),[{side:enemy,slot:-1,name:'bypass'}])
  assert.deepEqual(boardCues(normal,leaderHit,[]),[{side:enemy,slot:-1,name:'strike'}])
  const dash = {sourceUid:cavity.uid,skillKey:'Hyperspeed Dash',mods:{damageMultiplier:1.5}}
  assert.deepEqual(positions(boardCues(normal,normal,[dash]),'dash'),[[owner,0]])
  assert.deepEqual(positions(boardCues(normal,normal,[{type:'CARD_IMPACT',targetUid:body.uid,dodged:true}]),'dodge'),[[enemy,0]])
  assert.deepEqual(boardCues(normal,normal,[]),[])
}
console.log('✓ mirrored settled effects, real skill conditions, empty and occupied destinations, shields and dodge')
