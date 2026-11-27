#!/usr/bin/env node
// 守护判定、全卡库的守护单位和敌我双方选靶回归
// 跟 test-sp-gaia 同款：不 import useBattle/BattleScreen(避免 ESM 路径解析)
// 只 import 纯逻辑模块 + 卡数据 + grep 源码确认接线
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

import {
  GUARD_SKILL_NAMES, isGuardSkill, cardHasGuard, fieldHasGuard, attackerBypassesGuard,
} from '../src/utils/guardSkill.js'
import cards from '../src/data/cards.js'
import spCards from '../src/data/spCards.js'
import { canTargetSlot } from '../src/engine/rules.js'
import { pickAiTarget } from '../src/engine/aiTarget.js'

let pass = 0, fail = 0
const ok = (name, cond) => { if (cond) pass++; else { fail++; console.error(`❌ ${name}`) } }

// ============ 1. isGuardSkill ============
ok('GUARD_SKILL_NAMES 含全部 5 个守护别名（含 Filter-Feed Guard 鲸鲨）',
  ['Guard', 'Shell Defense', 'Physical Barrier', 'Luring Lantern', 'Filter-Feed Guard'].every(n => GUARD_SKILL_NAMES.includes(n)))
ok('isGuardSkill: Filter-Feed Guard 识别（鲸鲨守护，task_e96cb667 ③ 修复）', isGuardSkill({ nameEn: 'Filter-Feed Guard' }) === true)
ok('数据一致性: 鲸鲨·深海巨墙 description 写"守护" → cardHasGuard 必须 true',
  cardHasGuard(cards.find(c => c.id === 'whale_shark_wall')) === true)

// ============ 1b. attackerBypassesGuard 无视守护谓词（决策C）============
const _pe = { skills: [{ nameEn: 'Precision Excision' }] }       // 手术刀·精准切除：无条件
const _al = { skills: [{ nameEn: 'Antigen Lock-on' }] }          // 抗体·抗原锁定：仅打标记目标
const _plain = { skills: [{ nameEn: 'Guard' }] }
const _marked = { statuses: [{ type: 'marked' }] }
const _unmarked = { statuses: [] }
ok('C 精准切除：无条件无视守护（打卡）', attackerBypassesGuard(_pe, _unmarked) === true)
ok('C 精准切除：直攻主人也无视守护（defender=null）', attackerBypassesGuard(_pe, null) === true)
ok('C 抗原锁定：对被标记目标无视守护', attackerBypassesGuard(_al, _marked) === true)
ok('C 抗原锁定：未标记目标不无视守护', attackerBypassesGuard(_al, _unmarked) === false)
ok('C 抗原锁定：直攻主人(无标记)不无视守护', attackerBypassesGuard(_al, null) === false)
ok('C 普通卡不无视守护', attackerBypassesGuard(_plain, _marked) === false)
ok('C 无 skills / null 安全返回 false', attackerBypassesGuard({}, _marked) === false && attackerBypassesGuard(null, null) === false)
// 数据一致性：真实卡 scalpel_blade / antibody_precision_ssr 确实带这两个技能（防未来改名断头）
ok('C scalpel_blade 真带 Precision Excision', attackerBypassesGuard(cards.find(c => c.id === 'scalpel_blade'), null) === true)
ok('C antibody_precision_ssr 真带 Antigen Lock-on（对标记）',
  attackerBypassesGuard(cards.find(c => c.id === 'antibody_precision_ssr'), _marked) === true)
// 通用一致性：凡技能 description 以"守护"开头（= 本卡拥有守护机制），其 nameEn 必须在白名单。
// 根治"写了守护但不生效"——海龟/睫毛/鲸鲨/骨骼巨人/生物膜同款。用"开头"精确排除"给友方加守护"(创可贴)、
// "对敌方守护卡造成伤害"(X光) 这类与守护交互但本卡并不拥有守护的技能。
const _guardClaimers = [...cards, ...spCards].flatMap(c => (c.skills || [])
  .filter(s => /^守护/.test((s.description || '').trim()))
  .filter(s => !GUARD_SKILL_NAMES.includes(s.nameEn))
  .map(s => `${c.name}/${s.nameEn || s.name}`))
ok(`数据一致性: 所有"守护"开头的技能都在白名单 —— 违规: ${_guardClaimers.join('、') || '无'}`, _guardClaimers.length === 0)
ok('isGuardSkill: Guard 识别', isGuardSkill({ nameEn: 'Guard' }) === true)
ok('isGuardSkill: Shell Defense 识别', isGuardSkill({ nameEn: 'Shell Defense' }) === true)
ok('isGuardSkill: Physical Barrier 识别', isGuardSkill({ nameEn: 'Physical Barrier' }) === true)
ok('isGuardSkill: 其他 nameEn 不识别', isGuardSkill({ nameEn: 'Swift Attack' }) === false)
ok('isGuardSkill: null 守卫', isGuardSkill(null) === false)
ok('isGuardSkill: undefined 守卫', isGuardSkill(undefined) === false)
ok('isGuardSkill: 无 nameEn 字段', isGuardSkill({ name: '守护' }) === false)

// ============ 2. cardHasGuard ============
ok('cardHasGuard: 单守护技能', cardHasGuard({ skills: [{ nameEn: 'Guard' }] }) === true)
ok('cardHasGuard: 多技能含守护', cardHasGuard({ skills: [{ nameEn: 'Swift Attack' }, { nameEn: 'Shell Defense' }] }) === true)
ok('cardHasGuard: 多技能不含守护', cardHasGuard({ skills: [{ nameEn: 'Swift Attack' }, { nameEn: 'Overpower' }] }) === false)
ok('cardHasGuard: 空 skills', cardHasGuard({ skills: [] }) === false)
ok('cardHasGuard: 无 skills 字段', cardHasGuard({}) === false)
ok('cardHasGuard: null 卡', cardHasGuard(null) === false)
ok('cardHasGuard: undefined 卡', cardHasGuard(undefined) === false)

// ============ 3. fieldHasGuard ============
ok('fieldHasGuard: 空数组', fieldHasGuard([]) === false)
ok('fieldHasGuard: 全 null', fieldHasGuard([null, null, null]) === false)
ok('fieldHasGuard: 守护卡 currentHp=0(死了)', fieldHasGuard([{ currentHp: 0, skills: [{ nameEn: 'Guard' }] }]) === false)
ok('fieldHasGuard: 一活守护 + 其他', fieldHasGuard([
  null,
  { currentHp: 100, skills: [{ nameEn: 'Swift Attack' }] },
  { currentHp: 500, skills: [{ nameEn: 'Guard' }] },
]) === true)
ok('fieldHasGuard: 海龟在场也算守护(Shell Defense)', fieldHasGuard([
  { currentHp: 1000, skills: [{ nameEn: 'Shell Defense' }] },
]) === true)
ok('fieldHasGuard: 睫毛在场也算守护(Physical Barrier)', fieldHasGuard([
  { currentHp: 1000, skills: [{ nameEn: 'Physical Barrier' }] },
]) === true)
ok('fieldHasGuard: 非数组 守卫', fieldHasGuard(null) === false && fieldHasGuard(undefined) === false && fieldHasGuard('x') === false)

// ============ 4. 全部自带守护的卡，逐张验证选靶 ============
const allCards = [...cards, ...spCards]
const findById = (id) => allCards.find(c => c.id === id)

const GUARD_CARD_IDS = [
  { id: 'skin_barrier',          expectedSkillEn: 'Guard' },
  { id: 'skeleton_frame',        expectedSkillEn: 'Guard' },
  { id: 'blue_whale_titan',      expectedSkillEn: 'Guard' },
  { id: 'sp_world_tree',         expectedSkillEn: 'Guard' },
  { id: 'sea_turtle_navigator',  expectedSkillEn: 'Shell Defense' },
  { id: 'eyelash_interceptor',   expectedSkillEn: 'Physical Barrier' },
  { id: 'whale_shark_wall',      expectedSkillEn: 'Filter-Feed Guard' },
  { id: 'anglerfish',            expectedSkillEn: 'Luring Lantern' },
  { id: 'sp_bone_titan',         expectedSkillEn: 'Calcified Armor' },
  { id: 'sp_biofilm_fortress',   expectedSkillEn: 'Biofilm Shield' },
]

const unit = (id, statuses = []) => {
  const card = findById(id)
  return { ...card, currentHp: card.hp, maxHp: card.hp, statuses }
}
const ordinary = unit('red_blood_cell')
const scalpel = unit('scalpel_blade')
const antibody = unit('antibody_precision_ssr')
const marked = unit('red_blood_cell', [{ type: 'marked' }])
ok('逐张走查覆盖卡库内所有守护', allCards.filter(cardHasGuard).length === GUARD_CARD_IDS.length)

for (const { id, expectedSkillEn } of GUARD_CARD_IDS) {
  const c = findById(id)
  ok(`守护卡 ${id} 存在于数据`, !!c)
  if (!c) continue
  ok(`守护卡 ${id} cardHasGuard === true (统一识别)`, cardHasGuard(c) === true)
  ok(`守护卡 ${id} 技能含 nameEn='${expectedSkillEn}'`,
    c.skills?.some(s => s.nameEn === expectedSkillEn))
  for (const side of ['player', 'enemy']) {
    const field = [ordinary, unit(id), marked, null, null, null]
    const state = { [side === 'player' ? 'enemy' : 'player']: { field } }
    const allowed = (attacker, slot) => canTargetSlot(state, side, attacker, slot).ok
    ok(`${id}/${side} 普攻只能打守护，不能打主将、队友或空位`,
      allowed(ordinary, 1) && [-1, 0, 2, 3].every(slot => !allowed(ordinary, slot)))
    ok(`${id}/${side} 精准切除与抗原锁定逐目标判定`,
      [-1, 0, 1, 2].every(slot => allowed(scalpel, slot))
      && [-1, 0].every(slot => !allowed(antibody, slot)) && [1, 2].every(slot => allowed(antibody, slot)))
    const ai = (attacker, roll) => pickAiTarget({ atkCard: attacker, playerField: field,
      aiPersonality: 'aggressive', leaderHp: 1, rng: () => roll })
    ok(`${id}/${side} 主将可一击击杀时，AI 普攻与标记攻击都选合法目标`,
      [0, 0.1, 0.99].every(roll => ai(ordinary, roll) === 1 && [1, 2].includes(ai(antibody, roll))))
    field[2] = unit('skin_barrier')
    ok(`${id}/${side} 两名守护都可选择`, allowed(ordinary, 1) && allowed(ordinary, 2) && !allowed(ordinary, -1))
    field[1].currentHp = 0
    ok(`${id}/${side} 另一名守护仍在拦截`, !allowed(ordinary, -1) && ai(ordinary, 0) === 2)
    field[2].currentHp = 0
    ok(`${id}/${side} 最后一名守护倒下后开放主将`, allowed(ordinary, -1) && allowed(ordinary, 0))
  }
}

const hiddenGuardField = [ordinary, unit('eyelash_interceptor', [{ type: 'stealth' }])]
ok('睫毛同时有隐身时，AI 与普通攻击选靶仍一致',
  pickAiTarget({ atkCard: ordinary, playerField: hiddenGuardField, leaderHp: 1, rng: () => 0 }) === 1)

// ============ 5. 反向断言: 非守护卡不被误识别 ============
for (const id of ['red_blood_cell', 'flu_virus', 'mrna_vaccine', 'cheetah_sprinter']) {
  const c = findById(id)
  ok(`非守护卡 ${id} cardHasGuard === false`, c && cardHasGuard(c) === false)
}

// ============ 6. 接线: 三个调用点都走 helper ============
const ub = readFileSync(join(ROOT, 'src/hooks/useBattle.js'), 'utf8')
const bs = readFileSync(join(ROOT, 'src/components/BattleScreen.jsx'), 'utf8')
const aiTarget = readFileSync(join(ROOT, 'src/engine/aiTarget.js'), 'utf8') // AI 选靶已从 useAITurn 抽到纯函数 aiTarget（执行式覆盖见 test-ai-target）
const cardJsx = readFileSync(join(ROOT, 'src/components/Card.jsx'), 'utf8')

ok('useBattle import fieldHasGuard + cardHasGuard',
  /import\s*\{[^}]*\bcardHasGuard\b[^}]*\bfieldHasGuard\b[^}]*\}\s*from\s*['"]\.\.\/utils\/guardSkill/.test(ub))
ok('useBattle hasGuard 委托给 fieldHasGuard', /const\s+hasGuard\s*=\s*fieldHasGuard/.test(ub))
ok('useBattle isGuardCard 委托给 cardHasGuard', /const\s+isGuardCard\s*=\s*cardHasGuard/.test(ub))
ok('useBattle 已删除内联 nameEn === Guard 硬编码', !/skills\?\.some\(s\s*=>\s*s\.nameEn\s*===\s*['"]Guard['"]\)/.test(ub))

ok('BattleScreen import cardHasGuard',
  /import\s*\{[^}]*\bcardHasGuard\b[^}]*\}\s*from\s*['"]\.\.\/utils\/guardSkill/.test(bs))
ok('AI 选靶使用战场目标规则', /import\s*\{[^}]*\battackTargetBlocker\b[^}]*\}\s*from/.test(aiTarget))
ok('BattleScreen 已删除内联 nameEn === Guard 硬编码',
  !/c\.skills\?\.some\(s\s*=>\s*s\.nameEn\s*===\s*['"]Guard['"]\)/.test(bs))

ok('Card.jsx import cardHasGuard',
  /import\s*\{\s*cardHasGuard\s*\}\s*from\s*['"]\.\.\/utils\/guardSkill/.test(cardJsx))
ok('Card.jsx 视效条件含 cardHasGuard(card)', /cardHasGuard\(card\)/.test(cardJsx))
ok('Card.jsx 视效含"守护中"文字', /守护中/.test(cardJsx))
ok('Card.jsx 视效含 🛡️ emoji', /🛡️/.test(cardJsx))
ok('Card.jsx 视效仅活体显示(!isDead 守卫)', /!isDead\s*&&\s*cardHasGuard/.test(cardJsx))

console.log(`\n${fail === 0 ? '✅' : '⚠️'} 通过 ${pass} / ${pass + fail}`)
process.exit(fail === 0 ? 0 : 1)
