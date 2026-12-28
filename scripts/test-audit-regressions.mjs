// React 集成回归。挂载实际 App、战斗和客人回调，以内存代替玩家存档。
// 不需要浏览器或中继。断言覆盖账户、选靶、答题、续局、弃牌、SP 和日历。
import assert from 'node:assert/strict'
import { cavityOpening } from '../src/data/campaignEnemies.js'
import { LEVEL_2 } from '../src/data/tutorialData.js'
import { resolveTutorialCombat } from '../src/engine/tutorialCombat.js'
import { previewAttack } from '../src/engine/attack.js'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
import { runInThisContext } from 'node:vm'
const require = createRequire(resolve('package.json'))
const { buildSync } = require('esbuild')
const React = require('react')
const { createRoot } = require('react-dom/client')
const { flushSync } = require('react-dom')
const app = readFileSync('src/App.jsx', 'utf8')
const part = (from, to) => {
  const start = app.indexOf(from),
    end = app.indexOf(to, start)
  if (start < 0 || end < 0) throw Error('App 结构有变化，请重新核对审计脚本')
  return app.slice(start, end)
}
// 保留 state、hooks、实际选关/选牌与结算代码，仅移除画面和懒加载。
const code = part('import React', 'const HostBattleScreen = lazy').replace(/^import .* from '(?:framer-motion|\.\/(?:appearance|components|i18n)\/[^']+)'$/gm, '') +
  part('const allCards =', '  const [showIntro,').replace('const Home = campHome ? CampHome : TitleScreen', '') +
  ' globalThis.screenApi = { handleCampaignBattle, handleSelectDeck, handleExitBattle, settleBattle, handleTutorialGraduate, economy, pendingAchievements }; return null }\n' +
  "export { campaignData, loadCampaignProgress } from './data/campaignData.js'; export { applySaveData, collectSaveData } from './utils/saveManager.js'"
function compile(contents) {
  const built = buildSync({
    stdin: {
      contents,
      loader: 'jsx',
      resolveDir: resolve('src')
    },
    write: false,
    platform: 'node',
    bundle: true,
    packages: 'external',
    define: {
      'import.meta.env.DEV': 'false'
    },
    format: 'cjs'
  })
  const mod = {
    exports: {}
  }
  const run = runInThisContext('(function(require, module, exports){' + built.outputFiles[0].text + '\n})')
  run(require, mod, mod.exports)
  return mod.exports
}
const store = new Map()
const storage = {
  getItem: k => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k)
}
Object.defineProperty(globalThis, 'localStorage', {
  value: storage
})
globalThis.document = {
  nodeType: 9,
  addEventListener() {},
  getElementById() {
    return null
  }
}
globalThis.window = {
  document,
  location: {
    search: ''
  },
  HTMLIFrameElement: class {}
}
document.defaultView = window
const {
  default: App,
  campaignData,
  collectSaveData,
  applySaveData,
  loadCampaignProgress
} = compile(code)
const configDiamonds = campaignData.chapters.reduce((total, ch) => total + (ch.completionReward?.diamonds || 0) + ch.stages.reduce((a, s) => a + (s.rewards?.firstClear?.diamonds || 0) + (s.rewards?.threeStars?.diamonds || 0), 0), 10)
assert.equal(configDiamonds, 80)
let sequence = 0
async function finish(result, exit = true) {
  const attempt = 'regression-' + ++sequence
  let pending
  flushSync(() => { pending = screenApi.settleBattle(result, attempt) })
  const receipt = await pending
  await new Promise(resolve => setImmediate(resolve))
  if (exit) flushSync(() => { screenApi.handleExitBattle() })
  return receipt
}
const mount = (Component = App, props) => {
  const root = createRoot({
    nodeType: 1,
    tagName: 'DIV',
    ownerDocument: document,
    addEventListener() {}
  })
  flushSync(() => root.render(React.createElement(Component, props)))
  return root
}
const wallet = () => JSON.parse(storage.getItem('bio-heroes-economy'))
const win = {
  won: true,
  turnsPlayed: 8,
  leaderHPPercent: 100,
  quizCorrect: 1,
  quizTotal: 1
}
const start = stage => {
  const config = {
    stageId: stage.id,
    stageName: stage.name,
    stageType: stage.type,
    enemyConfig: stage.enemyConfig,
    playerConfig: stage.playerConfig,
    dialogue: stage.dialogue,
    rewards: stage.rewards,
    starConditions: stage.starConditions,
    conundrum: stage.conundrum
  }
  flushSync(() => screenApi.handleCampaignBattle(config))
  flushSync(() => screenApi.handleSelectDeck(null))
}
// 首战星数、到账、徽章和下一关来自同一次结算，下一关不再叠首战徽章弹窗。
{
  store.clear()
  const root = mount()
  const stage = campaignData.chapters[1].stages[0]
  start(stage)
  const first = await finish(win)
  assert.equal(first.next.stage.id, 'stage_2_2')
  assert.equal(first.coins, 450)
  assert(first.badges.some(a => a.id === 'first_victory'))
  assert.deepEqual(first.badges.map(a => a.id), wallet().unlockedAchievements)
  assert.deepEqual(screenApi.pendingAchievements, [])
  start(stage)
  const replay = await finish(win)
  assert.deepEqual(replay.badges, [])
  assert.equal(replay.coins, 0)
  assert.equal(replay.next.stage.id, 'stage_2_2')
  root.unmount()
}
// 独立对照，每关均为首次解锁，随后在同一存档重打一遍。
for (const id of ['stage_2_7', 'stage_2_8', 'stage_3_8', 'stage_4_8']) {
  store.clear()
  const stage = campaignData.chapters.flatMap(ch => ch.stages).find(s => s.id === id)
  const root = mount()
  const before = wallet()
  start(stage)
  await finish(win)
  const first = wallet(),
    progress = loadCampaignProgress()
  const shown = screenApi.pendingAchievements.map(a => a.id)
  start(stage)
  await finish(win)
  const again = wallet()
  const expected = {
    stage_2_7: [750, 0, 0], stage_2_8: [1400, 10, 0],
    stage_3_8: [1700, 20, 0], stage_4_8: [2400, 20, 49],
  }[id]
  assert.deepEqual([first.coins - before.coins, first.diamonds - before.diamonds, first.pityCounter], expected, id)
  assert.equal(first.unlockedSPs.length, stage.type === 'boss' ? 1 : 0)
  for (const sp of first.unlockedSPs) assert.equal(first.collection[sp], 1)
  assert(shown.length > 0)
  assert.deepEqual(shown, first.unlockedAchievements)
  assert.equal(progress.stageStars[id], 3)
  assert(progress.claimedRewards[id + '_first'] && progress.claimedRewards[id + '_three'])
  assert.equal(again.coins, first.coins)
  assert.equal(again.diamonds, first.diamonds)
  root.unmount()
}
// 首胜后不退出就重玩，第二局输了再返回。两局应分别保存。
store.clear()
let root = mount()
start(campaignData.chapters[1].stages.find(stage => stage.id === 'stage_2_7'))
await finish(win, false)
assert.equal(wallet().coins, 3750)
await finish({ ...win, won: false })
assert.deepEqual([wallet().battlesTotal, wallet().battlesWon, wallet().coins], [2, 1, 3750])
assert.equal(loadCampaignProgress().stageStars.stage_2_7, 3)
root.unmount()
store.clear()
root = mount()
await finish(win, false)
await finish({ ...win, won: false })
assert.deepEqual([wallet().battlesTotal, wallet().coins], [2, 3155])
root.unmount()
store.clear()
root = mount()
const fresh = JSON.parse(JSON.stringify(collectSaveData()))
await screenApi.handleTutorialGraduate()
assert.equal(wallet().coins, 4400)
root.unmount()
applySaveData(fresh)
root = mount()
const restored = wallet().coins
await screenApi.handleTutorialGraduate()
assert.equal(restored, 3000)
assert.equal(wallet().coins, 4400)
assert.equal(storage.getItem('bio-heroes-tutorial-reward-claimed'), '1')
root.unmount()

// 战斗部分使用项目的真实攻击、选靶、判卷、快照、重放函数。省去声音、浮字与布局。
const ui = readFileSync('src/components/BattleScreen.jsx', 'utf8')
const host = readFileSync('src/hooks/usePvpHost.js', 'utf8')
const callbacks = ui.slice(ui.indexOf('const handlePlayCard ='), ui.indexOf('const toggleMulliganCard ='))
const phaseControls = ui.slice(ui.indexOf('const confirmingSkip ='), ui.indexOf('const columns = layout?.fieldColumns()'))
const guidance = ui.slice(ui.indexOf('const hasEnemyGuard ='), ui.indexOf('const boardRef ='))
const battleCode = `
  import {useCallback, useState, useRef, useLayoutEffect} from 'react'
  import {canCardAttack} from './engine/combat.js'
  import {previewAttack} from './engine/attack.js'
  import {attackTargetBlocker, cardHasGuard, fieldHasGuard} from './utils/guardSkill.js'
  import {canPlayWithMarkers} from './utils/factionMarkers.js'
  import {loadCampaignProgress} from './data/campaignData.js'
  import {useHand} from './hooks/useHand.js'
  export {default as events} from './data/eventCards.js'
  import {useBattle} from './hooks/useBattle.js'
  import {PLAYER,ENEMY} from './engine/sides.js'
  export {initialBattleState} from './engine/battleReducer.js'
  export {packMatch, readSnapshot} from './engine/matchSnapshot.js'
  export {default as cards} from './data/cards.js'
  const playSound = () => {}, showDamageFloat = playSound, showSkillFloats = playSound, showFloat = playSound, t = x => x
  ${host.slice(host.indexOf('function replayIntent('))}
  export function Probe({remoteEnemy = true, campaignConfig}) {
    const battle = useBattle({remoteEnemy})
    const playerHand = useHand([], 'player'), enemyHand = useHand([], 'enemy')
    const [selectedHandIdx, setSelectedHandIdx] = useState(0), rallyChoice = null
    const [selectedAtkSlot, setSelectedAtkSlot] = useState(null)
    const [, setAwakenText] = useState(null)
    const pendingAttackRef = useRef(null)
    ${callbacks}
    ${ui.slice(ui.indexOf('const [pendingSkip,'), ui.indexOf('const [selectedHandIdx,'))}
    const useDialogFocus = () => null, lang = 'zh', selectedHand = playerHand.hand[selectedHandIdx]
    const isMainPhase = battle.phase === 'main', isBattlePhase = battle.phase === 'battle'
    ${ui.slice(ui.indexOf('const playable ='), ui.indexOf('const previewCost ='))}
    ${ui.slice(ui.indexOf('const firstCampaign ='), ui.indexOf('const canRepairBank ='))}
    ${ui.slice(ui.indexOf('const fullField ='), ui.indexOf('const partner = usePartnerGuide'))}
    ${phaseControls}
    ${ui.slice(ui.indexOf('const placingUnit ='), ui.indexOf('const reportProps ='))}
    const cardName = card => card.name
    ${guidance}
    globalThis.turnApi = {battle, playerHand, enemyHand, handlePlayCard,
      advancePhase, confirmingSkip, endPlayLabel, restHint, explainTap, setSelectedHandIdx, setPendingSkip,
      guestEvent:uid => replayIntent({kind:'playEvent',uid},{battle,enemyHand}),
      handleSelectAttacker, handleAttackLeader, handleQuizSelect,
      handleQuizAnswer, handleSelectTarget,
      guestAnswer: (qid, choice) => replayIntent({kind:'answer', qid, choice}, {battle, pendingAttackRef}),
      guestAttack: defSlot => replayIntent({kind:'attack', atkSlot:0, defSlot}, {battle,pendingAttackRef})}
    return null
  }`
const turnModule = compile(battleCode)
const {
  Probe,
  initialBattleState,
  packMatch,
  readSnapshot,
  cards
} = turnModule
const mountBattle = () => mount(Probe)

// 从首战就能存能。前四关特意连存四回合，验证第五回合可一次突破基础上限。
for (const [stageId, environment, remoteEnemy = false] of [
  ['stage_2_1', false], ['stage_2_2', false], ['stage_2_3', false], ['stage_2_4', false],
  ['stage_2_5', true], ['stage_3_1', true], ['daily_1', true],
  [undefined, true], ['stage_2_1', true, true],
]) {
  const root = mount(Probe, { remoteEnemy })
  const act = fn => flushSync(() => fn(turnApi.battle))
  const campaignConfig = stageId ? { stageId } : undefined
  act(b => b.startBattle({ campaignConfig }))
  act(b => b.endMulligan())
  const deposits = environment ? [1, 3] : [1, 3, 6, 10]
  for (let turn = 1; turn <= deposits.length; turn++) {
    assert.equal(turnApi.battle.pendingEnvEvent, null)
    act(b => b.endMainPhase())
    act(b => b.endBattlePhase())
    act(b => b.beginEnemyTurn())
    act(b => b.endMainPhase('enemy'))
    act(b => b.startPlayerTurn())
    const { battle } = turnApi
    assert.equal(battle.turn, turn + 1)
    assert.equal(battle.playerEnergy, turn + 1)
    for (const side of ['player', 'enemy']) {
      assert.equal(battle.battleState[side].powerBank.stored, deposits[turn - 1], stageId)
    }
  }
  assert.equal(!!turnApi.battle.pendingEnvEvent, environment, stageId)
  const savedEnergy = deposits.at(-1)
  act(b => assert.equal(b.breakPowerBank('player'), savedEnergy))
  act(b => assert.equal(b.breakPowerBank('player'), 0))
  assert.equal(turnApi.battle.playerEnergy, environment ? 6 : 15)
  assert.deepEqual(turnApi.battle.playerPowerBank, { stored: 0, intact: false })
  act(b => b.endMainPhase())
  act(b => b.endBattlePhase())
  assert.equal(turnApi.battle.playerPowerBank.stored, 0)
  assert.equal(turnApi.battle.enemyPowerBank.stored, savedEnergy)
  root.unmount()
}

// 科技革命的 5 点存入蓄能槽，首战也遵循相同的卡面说明。
for (const stageId of ['stage_2_1', 'stage_2_2', 'stage_2_3']) {
  const root = mount(Probe, { remoteEnemy: false })
  const tech = turnModule.events.find(c => c.id === 'event_tech_revolution')
  const ally = cards.find(c => c.id === 'red_blood_cell')
  flushSync(() => turnApi.battle.startBattle({ campaignConfig: { stageId }, playerStartEnergy: tech.cost }))
  flushSync(() => turnApi.battle.endMulligan())
  flushSync(() => turnApi.battle.preplaceCard('player', ally, 0, { fatigued: false, triggerOnPlay: false }))
  flushSync(() => assert(turnApi.battle.playEventCard(tech).ok))
  assert.equal(turnApi.battle.playerField[0].atk, ally.atk + tech.effectValue)
  assert.equal(turnApi.battle.playerPowerBank.stored, 5)
  assert.equal(turnApi.battle.playerEnergy, 0)
  assert.match(turnApi.battle.battleLog.join(' '), /蓄能槽增加 5 点/)
  root.unmount()
}

const setup = (side, active) => {
  const other = side === 'player' ? 'enemy' : 'player'
  const state = structuredClone(initialBattleState)
  state.turn = 8
  state.activeSide = side
  state[side].phase = 'battle'
  state[other].phase = 'ended'
  if (active) {
    state[side].scientistMode = {
      active: true,
      turnsLeft: 1
    }
    state[side].quizStreak = 3
  }
  const r = mountBattle()
  flushSync(() => turnApi.battle.hydrateEngine({
    battleState: state,
    quizGate: active ? {
      [side]: {
        fired: true,
        lastTurn: 7
      }
    } : undefined
  }))
  const opts = {
    fatigued: false,
    triggerOnPlay: false
  }
  flushSync(() => {
    turnApi.battle.preplaceCard(side, cards.find(c => c.id === 'ant_soldier'), 0, opts)
    turnApi.battle.preplaceCard(other, cards.find(c => c.id === 'sunflower_charger'), 0, opts)
  })
  return r
}
const selectLeader = () => {
  flushSync(() => turnApi.handleSelectAttacker(0))
  flushSync(() => turnApi.handleAttackLeader())
}
for (const side of ['player', 'enemy']) {
  const other = side === 'player' ? 'enemy' : 'player'
  for (const target of [-1, 0]) {
    const r = setup(side, true)
    const health = () => {
      const team = turnApi.battle.battleState[other]
      return target === -1 ? team.leaderHp : team.field[0].currentHp
    }
    const before = health()
    if (side === 'enemy') flushSync(() => turnApi.guestAttack(target));else if (target === -1) selectLeader();else {
      flushSync(() => turnApi.handleSelectAttacker(0))
      flushSync(() => turnApi.handleSelectTarget(0))
    }
    assert.equal(before - health(), 1800, side + ':' + target)
    r.unmount()
  }
}
for (const when of ['不打断', '出题后续局', '判卷后续局', '觉醒演出内结束回合']) {
  let r = setup('player', false)
  const before = turnApi.battle.enemyLeaderHp
  const reload = () => {
    const snapshot = readSnapshot(JSON.stringify(packMatch({
      engine: turnApi.battle.snapshotEngine(),
      meta: {
        room: 'test',
        token: 'local',
        at: Date.now()
      }
    })))
    r.unmount()
    r = mountBattle()
    flushSync(() => turnApi.battle.hydrateEngine(snapshot.engine))
  }
  selectLeader()
  if (when === '出题后续局') reload()
  flushSync(() => turnApi.handleQuizSelect(turnApi.battle.snapshotEngine().quizKeyRef.player.correct))
  if (when === '判卷后续局') reload()
  flushSync(() => turnApi.handleQuizAnswer())
  if (when === '觉醒演出内结束回合') flushSync(() => turnApi.battle.endBattlePhase())
  flushSync(() => turnApi.handleQuizAnswer()) // 双击「继续」不能再扣一次
  assert.equal(turnApi.battle.latest.battleStats.quizCorrect, 1, when)
  assert.equal(before - turnApi.battle.enemyLeaderHp, 3000, when)
  assert.equal(turnApi.battle.battleState.player.attacked.length, 1, when)
  r.unmount()
}

// 测试客人的两张回手事件及复活后的第二次死亡。
const gameEvent = id => ({
  ...turnModule.events.find(e => e.id === id),
  uid: 'test_' + id
})
const settle = async action => {
  flushSync(action)
  await new Promise(resolve => setTimeout(resolve, 30))
}
for (const [cardId, eventId] of [['ant_soldier', 'event_ecosystem_recovery'], ['red_blood_cell', 'event_antigen_presentation']]) {
  for (const side of ['player', 'enemy']) {
    const r = mountBattle()
    const state = structuredClone(initialBattleState)
    const other = side === 'player' ? 'enemy' : 'player'
    state.turn = 5
    state.activeSide = side
    state[side].phase = 'main'
    state[side].energy = 5
    state[other].phase = 'ended'
    const base = cards.find(c => c.id === cardId)
    const ev = gameEvent(eventId)
    state[side].discard = [{
      ...base,
      uid: 'old_' + cardId,
      currentHp: 0,
      maxHp: base.hp,
      statuses: []
    }]
    flushSync(() => {
      turnApi.battle.hydrateEngine({
        battleState: state
      })
      turnApi[side + 'Hand'].hydrate({
        hand: [ev]
      })
    })
    flushSync(() => {
      if (side === 'player') turnApi.handlePlayCard(0);else turnApi.guestEvent(ev.uid)
    })
    const team = turnApi.battle.battleState[side]
    assert.equal(team.energy, 3)
    assert.deepEqual(turnApi[side + 'Hand'].hand.map(c => c.id), [cardId])
    assert.deepEqual(team.discard.map(c => c.id), [eventId])
    r.unmount()
  }
}
{
  const r = mountBattle()
  const state = structuredClone(initialBattleState)
  state.turn = 6
  state.activeSide = 'enemy'
  state.enemy.phase = 'battle'
  state.player.phase = 'ended'
  const opts = {
    fatigued: false,
    triggerOnPlay: false
  }
  const ev = gameEvent('event_stem_cell_diff')
  flushSync(() => {
    turnApi.battle.hydrateEngine({
      battleState: state
    })
    turnApi.playerHand.hydrate({
      hand: [ev]
    })
  })
  flushSync(() => {
    turnApi.battle.preplaceCard('player', cards.find(c => c.id === 'red_blood_cell'), 0, opts)
    turnApi.battle.preplaceCard('enemy', cards.find(c => c.id === 'blue_whale_titan'), 0, opts)
  })
  const hit = () => turnApi.battle.attack(0, 0, {}, 'enemy')
  const original = turnApi.battle.playerField[0].uid
  await settle(hit)
  assert(!turnApi.battle.playerField[0])
  await settle(() => turnApi.battle.startPlayerTurn())
  await settle(() => turnApi.handlePlayCard(0))
  const revived = turnApi.battle.playerField[0]
  assert.equal(revived.currentHp, 1250)
  assert.notEqual(revived.uid, original)
  assert(turnApi.battle.battleState.player.summoned.includes(revived.uid))
  await settle(() => turnApi.battle.endMainPhase())
  await settle(() => turnApi.battle.endBattlePhase())
  await settle(() => turnApi.battle.beginEnemyTurn())
  await settle(() => turnApi.battle.endMainPhase('enemy'))
  await settle(hit)
  assert(!turnApi.battle.playerField[0])
  assert.deepEqual(turnApi.battle.playerDiscard.filter(c => c.id === 'red_blood_cell').map(c => c.uid), [revived.uid])
  r.unmount()
}

// 第二课和首战使用相同的反击伤害。普通攻击必须先清守卫，活下来的白细胞获益。
{
  const lesson = LEVEL_2
  const white = lesson.getPlayerHand().find(card => card.id === 'white_blood_cell')
  const taught = resolveTutorialCombat(white, lesson.getEnemyField().find(Boolean))
  assert.equal(taught.attacker.currentHp, 1040)
  assert.equal(taught.attacker.atk, 3500)
  const root = mount(Probe, { remoteEnemy: false })
  const state = structuredClone(initialBattleState)
  state.turn = 3
  state.activeSide = 'player'
  state.player.phase = 'battle'
  state.enemy.phase = 'ended'
  state.player.field[0] = white
  for (const [index, card] of cavityOpening.entries()) {
    state.enemy.field[index] = { ...card, uid: card.id, currentHp: card.hp, maxHp: card.hp, statuses: [] }
  }
  flushSync(() => turnApi.battle.hydrateEngine({ battleState: state }))
  assert.equal(previewAttack(turnApi.battle, 0, -1), null)
  assert.equal(previewAttack(turnApi.battle, 0, 0), null)
  const preview = previewAttack(turnApi.battle, 0, 1)
  assert.deepEqual([preview.lethal, preview.loss, preview.remaining], [true, 1500, taught.attacker.currentHp])
  const before = structuredClone(turnApi.battle.battleState)
  assert.equal(turnApi.explainTap('enemy', -1), 'battle.chooseAttacker')
  assert.match(turnApi.explainTap('hand'), /^battle\.handCannotAttack.*battle\.chooseAttacker$/)
  flushSync(() => turnApi.handleSelectAttacker(0))
  assert.equal(turnApi.explainTap('enemy', -1), 'battle.targetGuard')
  assert.equal(turnApi.explainTap('enemy', 0), 'battle.targetGuard')
  assert.deepEqual(turnApi.battle.battleState, before)
  let hit
  await settle(() => { hit = turnApi.battle.attack(0, 1) })
  assert.equal(hit.defActualDmg, preview.loss)
  assert.equal(hit.atkActualDmg, white.currentHp - preview.remaining)
  assert(!turnApi.battle.enemyField[1])
  assert.equal(turnApi.battle.playerField[0].currentHp, preview.remaining)
  assert.equal(turnApi.battle.playerField[0].atk, taught.attacker.atk)
  assert.match(turnApi.explainTap('partner', 0), /^battle\.alreadyAttacked.*battle\.noAttacks$/)
  assert(previewAttack(turnApi.battle, 0, -1))
  root.unmount()
}

// 实际 React 战局与选靶预报比较，覆盖附加伤害、回血、护盾、免疫、守护和队长。
for (const [name, own, foe, slot, expected] of [
  ['红细胞打蛀牙菌', {}, {}, 3, [1200, 100]],
  ['护盾', { statuses: [{ type: 'shield', amount: 700 }] }, { statuses: [{ type: 'shield', amount: 900 }] }, 3, [300, 800]],
  ['免疫反击', { statuses: [{ type: 'immune' }] }, { statuses: [{ type: 'immune' }] }, 3, [0, 2500]],
  ['免疫并反弹', { faction: 'tech' }, { skills: [{ nameEn: 'Antibiotic Resistance' }], atk: 500 }, 3, [0, 1500]],
  ['守护和铠甲', {}, { skills: [{ nameEn: 'Calcified Armor' }] }, 3, [840, 100]],
  ['无视护盾', { skills: [{ nameEn: 'Spike Protein' }] }, { faction: 'body', statuses: [{ type: 'shield', amount: 900 }] }, 3, [1000, 500]],
  ['首击加成', { skills: [{ nameEn: 'Silent Dive' }] }, {}, 3, [1500, 100]],
  ['自伤和免死', { skills: [{ nameEn: 'Venom Sting' }], statuses: [{ type: 'herd_immunity', uses: 1 }] }, {}, 3, [1200, 1]],
  ['击倒后回血', { skills: [{ nameEn: 'Cell Recycling' }], atk: 2000, currentHp: 1500 }, { atk: 500 }, 3, [1500, 1900]],
  ['队长护盾和突进', { skills: [{ nameEn: 'Rush' }] }, {}, -1, [1600, 2500]],
]) {
  const r = mountBattle()
  const state = structuredClone(initialBattleState)
  state.turn = 8
  state.activeSide = 'player'
  state.player.phase = 'battle'
  state.enemy.phase = 'ended'
  state.enemy.leaderShield = 400
  for (const [side, index, id, extra] of [['player', 4, 'red_blood_cell', own], ['enemy', 3, 'cavity_bacteria', foe]]) {
    const c = cards.find(card => card.id === id)
    state[side].field[index] = { ...c, uid: side, currentHp: c.hp, maxHp: c.hp, statuses: [], ...extra }
  }
  flushSync(() => turnApi.battle.hydrateEngine({ battleState: state }))
  const before = structuredClone(turnApi.battle.battleState)
  const forecast = previewAttack(turnApi.battle, 4, slot)
  assert.deepEqual([forecast.loss, forecast.remaining], expected, name)
  assert.deepEqual(previewAttack(turnApi.battle, 4, slot), forecast)
  assert.deepEqual(turnApi.battle.battleState, before)
  if (name === '守护和铠甲') assert.equal(previewAttack(turnApi.battle, 4, -1), null)
  await settle(() => turnApi.battle.attack(4, slot))
  const loss = slot === -1 ? before.enemy.leaderHp - turnApi.battle.enemyLeaderHp :
    before.enemy.field[slot].currentHp - (turnApi.battle.enemyField[slot]?.currentHp ?? 0)
  assert.deepEqual([loss, turnApi.battle.playerField[4]?.currentHp ?? 0], expected, name)
  assert.equal(forecast.lethal, slot !== -1 && !turnApi.battle.enemyField[slot], name)
  r.unmount()
}

// 单机略过空攻击阶段的入口是玩家主动点按钮，不能跳过可行动的迅击卡或联机回合。
for (const { skill, status, fresh = true, empty, remoteEnemy = false, selected, lateSwift, end } of [
  { empty: true, end: true },
  { end: true },
  { selected: true, end: true },
  { status: 'sleep', fresh: false, end: true },
  { status: 'sleep', skill: 'Swift Attack', end: true },
  { skill: 'Swift Attack', end: false },
  { skill: 'Silent Dive', end: false },
  { status: 'swift_boost', end: false },
  { fresh: false, selected: true, end: false },
  { remoteEnemy: true, end: false },
  { remoteEnemy: true, empty: true, end: false },
  { remoteEnemy: true, fresh: false, end: false },
  { empty: true, lateSwift: true, end: false },
]) {
  const r = mount(Probe, { remoteEnemy })
  const state = structuredClone(initialBattleState)
  state.turn = 2
  state.player.phase = 'main'
  state.enemy.phase = 'ended'
  state.player.energy = 2
  if (!empty) {
    state.player.field[2] = { ...cards.find(c => c.id === 'ant_soldier'), uid: 'tested', currentHp: 1000, maxHp: 1000,
      skills: skill ? [{ nameEn: skill }] : [], statuses: status ? [{ type: status, turnsLeft: 2 }] : [] }
    if (fresh) state.player.summoned = ['tested']
  }
  flushSync(() => {
    turnApi.battle.hydrateEngine({ battleState: state })
    if (selected) turnApi.playerHand.hydrate({ hand: [gameEvent('event_immune_response')] })
  })
  const noRemoteAttacker = remoteEnemy && (empty || fresh)
  assert.equal(turnApi.endPlayLabel, end || lateSwift ? 'battle.endTurn' : noRemoteAttacker ? 'battle.finishPlay' : 'battle.enterAttack')
  assert.equal(turnApi.explainTap('enemy', -1), selected ? 'battle.useEvent'
    : end || lateSwift || noRemoteAttacker ? 'battle.passFirst' : 'battle.enterFirst')
  if (fresh && !empty && !selected && !status && end) assert.match(turnApi.restHint, /准备中.*下回合.*出击/)
  if (selected) {
    flushSync(() => turnApi.advancePhase())
    assert.equal(turnApi.confirmingSkip, true)
    assert.equal(turnApi.battle.phase, 'main')
  }
  flushSync(() => {
    // 本次渲染后、阶段交接前刚好出现一张可行动的卡，必须重新判定。
    if (lateSwift) turnApi.battle.preplaceCard('player', cards.find(c => c.id === 'cheetah_sprinter'), 0,
      { fatigued: true, triggerOnPlay: false })
    turnApi.advancePhase()
    if (end) turnApi.advancePhase()
  })
  assert.equal(turnApi.battle.phase, end ? 'enemyTurn' : 'battle')
  if (remoteEnemy && !empty && fresh) assert.match(turnApi.explainTap('partner', 2), /^battle\.preparing.*battle\.noAttacks$/)
  assert.equal(turnApi.battle.playerPowerBank.stored, end ? 2 : 0)
  assert.equal(turnApi.battle.battleLog.filter(line => line.includes('玩家回合结束')).length, end ? 1 : 0)
  if (selected) assert.equal(turnApi.playerHand.hand.length, 1)
  r.unmount()
}

// 漏放伙伴只提醒未通关 2-1 的玩家。点过手牌后取消、打开确认都不算出牌。
for (const { stageId = 'stage_2_1', cleared, remoteEnemy = false, full, spent, locks, eventOnly, empty, warn = false } of [
  { warn: true }, { warn: true, empty: true }, { stageId: 'stage_2_2' }, { cleared: true },
  { remoteEnemy: true }, { full: true }, { locks: 'energy' }, { locks: 'markers' }, { eventOnly: true },
  { spent: 'event' }, { spent: 'replace' }, { spent: 'place' },
]) {
  const r = mount(Probe, { remoteEnemy, campaignConfig: { stageId } })
  storage.setItem('bio-heroes-campaign', JSON.stringify({ stageStars: cleared ? { stage_2_1: 1 } : {}, _idMigrationVersion: 2 }))
  const state = structuredClone(initialBattleState)
  state.turn = 5
  state.player.phase = 'main'
  state.enemy.phase = 'ended'
  state.player.energy = locks === 'energy' ? 0 : 8
  const ant = cards.find(c => c.id === 'ant_soldier')
  const partner = locks === 'markers' ? cards.find(c => c.type === 'character' && c.factionRequirement && c.cost <= 8) : ant
  assert(partner)
  if (!empty) state.player.field = state.player.field.map((_, i) => full || i === 0
    ? { ...ant, uid: 'field' + i, currentHp: ant.hp, maxHp: ant.hp, statuses: [] } : null)
  const hand = eventOnly ? [gameEvent('event_immune_response')] : [{ ...partner, uid: 'remaining' }]
  if (spent) hand.unshift(spent === 'event' ? gameEvent('event_immune_response') : { ...ant, uid: 'first' })
  flushSync(() => {
    turnApi.battle.hydrateEngine({ battleState: state })
    turnApi.playerHand.hydrate({ hand })
    turnApi.setSelectedHandIdx(spent ? 0 : null)
  })
  if (spent) {
    flushSync(() => turnApi.handlePlayCard(spent === 'replace' ? 0 : 1))
    assert.deepEqual(turnApi.playerHand.hand.map(c => c.uid), ['remaining'])
  }
  flushSync(() => turnApi.advancePhase())
  assert.equal(turnApi.confirmingSkip, warn, JSON.stringify({ stageId, cleared, full, spent, locks, remoteEnemy }))
  if (warn) {
    assert.equal(turnApi.battle.phase, 'main')
    assert.equal(turnApi.battle.playerEnergy, 8)
    assert.equal(turnApi.playerHand.hand.length, 1)
    if (!empty) flushSync(() => turnApi.setPendingSkip(null))
    flushSync(() => turnApi.advancePhase())
  }
  // 换掉唯一的老伙伴后，新上场的蚂蚁这回合不能攻击。
  assert.equal(turnApi.battle.phase, empty || spent === 'replace' ? 'enemyTurn' : 'battle', spent || stageId)
  r.unmount()
}
storage.removeItem('bio-heroes-campaign')

// 续局时先预览，确认才扣攻击。整轮包括敌方行动，双方的临时减值同时到期。
for (const [id, cardId, duration, after] of [
  ['storm', 'red_blood_cell', 1, 900],
  ['global_warming', 'ant_soldier', 2, 800],
]) {
  const r = mountBattle()
  const state = structuredClone(initialBattleState)
  state.turn = 3
  state.activeSide = 'player'
  state.player.phase = 'main'
  state.enemy.phase = 'ended'
  for (const side of ['player', 'enemy']) {
    state[side].field[0] = { ...cards.find(c => c.id === cardId), uid: side, skills: [],
      atk: 1000, currentHp: 1500, maxHp: 1500, statuses: [] }
  }
  flushSync(() => turnApi.battle.hydrateEngine({ battleState: state, pendingEnvEvent: { id } }))
  const attacks = () => [turnApi.battle.playerField[0].atk, turnApi.battle.enemyField[0].atk]
  const { pendingEnvEvent, playerField, enemyField } = turnApi.battle
  assert.deepEqual(pendingEnvEvent.preview(playerField, enemyField).map(c => c.after), [after, after])
  assert.deepEqual(attacks(), [1000, 1000])
  flushSync(() => turnApi.battle.dismissEnvEvent())
  const log = turnApi.battle.battleLog.at(-1)
  assert(log.includes('我方1号位') && log.includes('对方1号位') && log.includes(`1000 → ${after}`))
  for (let left = duration; left > 0; left--) {
    assert.equal(turnApi.battle.activeEnvEvent.turnsLeft, left)
    flushSync(() => turnApi.battle.endMainPhase())
    flushSync(() => turnApi.battle.endBattlePhase())
    flushSync(() => turnApi.battle.beginEnemyTurn())
    flushSync(() => turnApi.battle.endMainPhase('enemy'))
    assert.deepEqual(attacks(), [after, after])
    flushSync(() => turnApi.battle.startPlayerTurn())
  }
  assert.deepEqual(attacks(), [1000, 1000])
  assert.equal(turnApi.battle.activeEnvEvent, null)
  r.unmount()
}

// 用成功战果按顺序结算，检查余额。这里不模拟玩家打完整局的操作。
store.clear()
root = mount()
const progress = loadCampaignProgress()
for (const stage of campaignData.chapters[0].stages) progress.stageStars[stage.id] = 3
storage.setItem('bio-heroes-campaign', JSON.stringify(progress))
await screenApi.handleTutorialGraduate()
for (const ch of campaignData.chapters.slice(1)) {
  for (const stage of ch.stages) {
    if (ch.id === 'ch5') {
      await screenApi.economy.settleCampaign(stage, win, 'audit-' + stage.id)
      await new Promise(resolve => setTimeout(resolve, 20))
    } else {
      start(stage)
      await finish(win)
    }
  }
}
assert.equal(wallet().diamonds, configDiamonds)
assert.equal(Object.values(loadCampaignProgress().stageStars).reduce((a, b) => a + b, 0), 102)
root.unmount()

// 第 7 回合结尾，双方满血，场地全空，各连对两次。
const {
  default: spCards
} = await import(pathToFileURL(resolve('src/data/spCards.js')))
for (const [cost, turn, streak, expected] of [
  [5, 8, 2, true], [10, 8, 2, true], [10, 9, 2, true], [5, 7, 2, false], [5, 8, 1, false],
]) {
  const r = mountBattle()
  const state = structuredClone(initialBattleState)
  state.turn = turn - 1
  state.activeSide = 'enemy'
  state.enemy.phase = 'battle'
  state.player.phase = 'ended'
  state.player.quizStreak = state.enemy.quizStreak = streak
  const sp = spCards.find(c => c.spCost === cost)
  flushSync(() => turnApi.battle.hydrateEngine({
    battleState: state,
    playerSpDeck: [{
      ...sp,
      uid: 'sp_p_0'
    }],
    enemySpDeck: [{
      ...sp,
      uid: 'sp_e_0'
    }]
  }))
  await settle(() => turnApi.battle.startPlayerTurn())
  const hostChoice = Boolean(turnApi.battle.pendingSpSummon)
  if (hostChoice) await settle(() => turnApi.battle.cancelSpSummon())
  await settle(() => turnApi.battle.endMainPhase())
  await settle(() => turnApi.battle.endBattlePhase())
  await settle(() => turnApi.battle.beginEnemyTurn())
  assert.equal(turnApi.battle.turn, turn)
  assert.equal(hostChoice, expected)
  assert.equal(Boolean(turnApi.battle.pendingEnemySpSummon), expected)
  r.unmount()
}

// 在同一个内存存档上挂两个独立的 App，模拟两个标签页先后完成不同操作。
store.clear()
const stale = mount(),
  oldWallet = screenApi.economy
root = mount()
await screenApi.handleTutorialGraduate()
const afterReward = wallet().coins
await oldWallet.transaction(() => {
  assert(oldWallet.spendCoins(oldWallet.SINGLE_COST))
  oldWallet.pullCards([cards.find(c => c.id === 'ant_soldier')])
})
assert.equal(afterReward, 4400)
assert.equal(wallet().coins, 4300)
assert.equal(wallet().totalPulls, 1)
assert.equal(await oldWallet.transaction(() => oldWallet.spendCoins(9999)), false)
assert.equal(wallet().coins, 4300)
const beforeRollback = wallet()
await assert.rejects(async () => oldWallet.transaction(() => {
  oldWallet.spendCoins(100)
  throw Error('cancel')
}), /cancel/)
assert.deepEqual(wallet(), beforeRollback)
stale.unmount()
root.unmount()

// 客人提交选项时网络不可用，重新连接后得到房主的同一题。只替换翻译和动画。
const quiz = readFileSync('src/components/QuizModal.jsx', 'utf8')
const guestCode = `
  import React, { useState } from 'react'
  import { useGuestBattle } from './hooks/useGuestBattle.js'
  export {buildSync, mintMatchId} from './engine/wire.js'
  const motion = {div:'div', button:'button'}, AnimatePresence = React.Fragment
  const useLanguage = () => ({t: key => key})
  ${quiz.slice(quiz.indexOf('export default function QuizModal'))}
  export function Guest({options}) {
    const {battle} = useGuestBattle(options)
    globalThis.quizTree = QuizModal({quiz:battle.currentQuiz,onSelect:battle.answerQuiz,onAnswer:battle.clearQuiz})
    return null
  }`
const {
  buildSync: makeSync,
  mintMatchId,
  Guest
} = compile(guestCode)
for (const right of [true, false]) {
  const hostRoot = setup('enemy', false)
  flushSync(() => turnApi.guestAttack(-1))
  const gameFrameRef = {
    current: null
  }
  const sync = () => makeSync({
    state: turnApi.battle.battleState,
    sources: {
      player: {
        hand: [],
        drawPileCount: 0,
        spChoice: null
      },
      enemy: {
        hand: [],
        drawPileCount: 0,
        spChoice: null
      }
    },
    ring: [],
    since: 0,
    ack: 1,
    to: 'enemy',
    g: mintMatchId(123)
  })
  let connected = false,
    sends = 0
  const options = {
    gameFrameRef,
    initialSyncRef: {
      current: sync()
    },
    client: {
      send() {
        sends++
        return connected
      }
    }
  }
  const guestRoot = mount(Guest, {
    options
  })
  const buttons = node => {
    if (!node) return []
    if (Array.isArray(node)) return node.flatMap(buttons)
    if (node.type === 'button') return [node.props]
    return buttons(node.props?.children)
  }
  const before = buttons(quizTree)
  if (!before.length || before.some(b => b.disabled)) throw Error('客人未收到可作答的题目')
  const textOf = node => {
    if (typeof node === 'string') return node
    if (Array.isArray(node)) return node.map(textOf).join(' ')
    return node?.props ? textOf(node.props.children) : ''
  }
  const quizText = () => textOf(quizTree)
  assert(quizText().includes('quiz.stakes'))
  assert.doesNotMatch(quizText(), /quiz\.(correct|wrong)/)
  flushSync(() => before[0].onClick())
  assert(quizText().includes('quiz.sendFailed'))
  assert.doesNotMatch(quizText(), /quiz\.(correct|wrong)/)
  connected = true
  flushSync(() => gameFrameRef.current(sync()))
  const after = buttons(quizTree)
  assert.equal(after.filter(b => !b.disabled).length, 4)
  const { qid, correct } = turnApi.battle.snapshotEngine().quizKeyRef.enemy
  const choice = right ? correct : (correct + 1) % after.length
  flushSync(() => after[choice].onClick())
  assert.equal(sends, 2)
  assert(buttons(quizTree).every(b => b.disabled))
  assert(quizText().includes('quiz.judging'))
  assert.doesNotMatch(quizText(), /quiz\.(correct|wrong)|✓|✗/)
  const hp = turnApi.battle.playerLeaderHp
  flushSync(() => turnApi.guestAnswer(qid, choice))
  flushSync(() => turnApi.guestAnswer(qid, choice))
  assert.equal(hp - turnApi.battle.playerLeaderHp, right ? 3000 : 1500)
  assert.equal(turnApi.battle.battleState.enemy.quizStreak, right ? 1 : 0)
  flushSync(() => gameFrameRef.current(sync()))
  assert(quizText().includes(right ? 'quiz.correct' : 'quiz.wrong'))
  assert(!quizText().includes('quiz.judging'))
  guestRoot.unmount()
  hostRoot.unmount()
}

// 固定时区只影响本次 Node 子进程。
const {
  computeStreakUpdate,
  prevDateStr,
  dayNumber
} = await import(pathToFileURL(resolve('src/data/dailyChallenges.js')))
for (const zone of ['America/New_York', 'Asia/Taipei']) {
  process.env.TZ = zone
  const {
    next
  } = computeStreakUpdate({
    currentStreak: 6,
    lastCompleteDate: '2026-03-08'
  }, '2026-03-09')
  assert.equal(prevDateStr('2026-03-09'), '2026-03-08')
  assert.equal(prevDateStr('2024-03-01'), '2024-02-29')
  assert.equal(prevDateStr('2026-01-01'), '2025-12-31')
  assert.equal(next.currentStreak, 7)
  assert.equal(dayNumber('2026-12-12'), 20799)
  const { readLeitner, recordQuizResult } = await import('../src/data/quizLeitner.js')
  const legacy = Math.floor(Date.parse('2026-12-12T00:00:00') / 86400000)
  storage.setItem('bio-heroes-quiz-leitner', JSON.stringify({ old: { box: 2, dueDay: legacy } }))
  assert.equal(readLeitner().old.dueDay, 20799)
  recordQuizResult('new', true, 20799)
  assert.equal(readLeitner().old.dueDay, 20799)
  assert.equal(readLeitner().new.dueDay, 20801)
}
console.log('PASS campaign, replay, save restore, quiz resume/retry, combat, SP, wallet and calendar regressions')
