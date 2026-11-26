#!/usr/bin/env node
// 用真实卡库、组牌常量和抽卡权重核对玩法手册。
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import cards from '../src/data/cards.js'
import eventCards from '../src/data/eventCards.js'
import spCards from '../src/data/spCards.js'
import { DECK_SIZE, SP_DECK_SIZE, MAX_SAME_CARD, MAX_SAME_SP, MAX_FIELD_SLOTS, LEADER_HP, FACTION_ADVANTAGE_BONUS } from '../src/data/deckRules.js'
import { campaignData } from '../src/data/campaignData.js'
import { BASIC_LEVELS, ADVANCED_LEVELS, TUTORIAL_LEVELS } from '../src/data/tutorialData.js'
import { RARITY_WEIGHTS } from '../src/hooks/useGacha.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
let pass = 0, fail = 0
const ok = (name, cond) => { if (cond) pass++; else { fail++; console.error(`❌ ${name}`) } }
const read = (p) => readFileSync(join(ROOT, p), 'utf8')

const stageCount = campaignData.chapters.reduce((n, ch) => n + ch.stages.length, 0)
const bySet = (set) => cards.filter((c) => c.set === set).length

const rules = read('docs/game-rules.md')
const rows = rules.split('\n').filter(line => line.startsWith('|'))
  .map(line => line.slice(1, -1).split('|').map(cell => cell.trim()))
const facts = {
  '生物卡': cards.length,
  '生物卡 · BASE': bySet('BASE'),
  '生物卡 · OCEAN': bySet('OCEAN'),
  '生物卡 · MICRO': bySet('MICRO'),
  '事件卡': eventCards.length,
  'SP 觉醒卡': spCards.length,
  '战役章节': campaignData.chapters.length,
  '战役关卡': stageCount,
  '基础教学关': BASIC_LEVELS.length,
  '进阶教学关': ADVANCED_LEVELS.length,
  '主卡组张数': DECK_SIZE,
  'SP 卡组上限': SP_DECK_SIZE,
  '同名主卡上限': MAX_SAME_CARD,
  '同名 SP 上限': MAX_SAME_SP,
  '每方战场格数': MAX_FIELD_SLOTS,
  '标准对局主将初始生命': LEADER_HP,
  '克制伤害加成（%）': FACTION_ADVANTAGE_BONUS * 100,
}
for (const [rank, percent] of Object.entries(RARITY_WEIGHTS)) facts[rank] = percent + '%'
const documentedRanks = rows.filter(([, value]) => value?.endsWith('%')).map(([rank]) => rank)
ok('手册列出的基础档位与抽卡池一致',
  documentedRanks.sort().join(',') === Object.keys(RARITY_WEIGHTS).sort().join(','))
for (const [label, expected] of Object.entries(facts)) {
  const matching = rows.filter(([key]) => key === label)
  ok(`玩法手册的「${label}」应恰有一行，值为 ${expected}`,
    matching.length === 1 && matching[0][1] === String(expected))
}
ok('教学分类覆盖全部关卡', BASIC_LEVELS.length + ADVANCED_LEVELS.length === TUTORIAL_LEVELS.length)
ok('基础抽卡概率合计为 100%', Object.values(RARITY_WEIGHTS).reduce((a, b) => a + b, 0) === 100)

// 旧手册在正确的表格旁边写了不同的组牌数量；正文和旧格式表格里的每次重复也要一致。
for (const [description, pattern, expected] of [
  ['主卡组', /主卡组[ \t|（(]*?(?:需满|为|最多)?\s*(\d+)\s*张/g, DECK_SIZE],
  ['SP 卡组', /SP\s*卡组[ \t|（(]*?(?:上限|为|最多)?\s*(\d+)\s*张/g, SP_DECK_SIZE],
  ['主卡组', /(\d+)\s*张主卡组/g, DECK_SIZE],
  ['同名 SP', /(?:同名|同一张)\s*SP\s*(?:卡\s*)?(?:最多|上限为?)\s*(\d+)\s*张/g, MAX_SAME_SP],
  ['同名 SP', /^\|[ \t]*SP 卡组[ \t]*\|[^|\n]*\|[ \t]*同一张卡[ \t]*最多[ \t]*(\d+)[ \t]*张/gm, MAX_SAME_SP],
]) {
  for (const match of rules.matchAll(pattern)) {
    ok(`正文「${match[0]}」应与${description}数量 ${expected} 一致`, Number(match[1]) === expected)
  }
}

// ============ ④ 进度条动画必须写 initial（顺手钉死的一类小病） ============
// ☠️ framer 的 `animate={{ width }}` 不写 initial 时，会从元素的**自然宽度**动画过去 ——
//    进度条的自然宽度是 100%，于是每次挂载都「从满格缩到真实值」。
//    实测：抽卡的图鉴进度条 9/157 却先闪一下满格（Card.jsx 的血条和 Collection 的四条都写了 initial，
//    只有它漏了）。对 7 岁的玩家那半秒是「我图鉴满了？」。
{
  // ☠️ 必须先去注释。本次写守卫时的原话注释里就有「initial={false} 不能省」，
  //    结果把 initial 删掉都不变红 —— 变异测试当场抓到。
  //    这是本项目**第三次**被自己写的注释骗（前两次见 test-tutorial-solvable ③-0 / test-copy-truth）。
  //    结论已成铁律：**任何 grep 型断言一律跑在去注释的源码上**。
  const stripJs = (src) => src
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:"'`\\])\/\/[^\n]*/gm, '$1')
  const files = ['GachaScreen', 'Card', 'Collection', 'BattleScreen', 'TutorialScreen']
  let missing = []
  for (const f of files) {
    const src = stripJs(read(`src/components/${f}.jsx`))
    for (const m of src.matchAll(/<motion\.div[\s\S]{0,400}?animate=\{\{\s*width:/g)) {
      const start = src.lastIndexOf('<motion.div', m.index + 12)
      const tag = src.slice(start, m.index + m[0].length)
      if (!/initial=/.test(tag)) missing.push(`${f}.jsx:${src.slice(0, start).split('\n').length}`)
    }
  }
  ok(`④ ★ 所有宽度动画的进度条都写了 initial（漏的会「从满格缩到真实值」）——`
    + (missing.length ? ` 漏了 ${missing.join(', ')}` : ' 全部合规'),
    missing.length === 0)
}

console.log(`\n${fail === 0 ? '✅' : '⚠️'} test-docs-truth: 通过 ${pass} / ${pass + fail}`)
process.exit(fail === 0 ? 0 : 1)
