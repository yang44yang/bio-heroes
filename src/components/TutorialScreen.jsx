import FeedbackButton from './FeedbackButton'
import React, { useState, useCallback, useRef, useEffect, useLayoutEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import BattleCard from './Card'
import AntTurnBadge from './AntTurnBadge'
import LessonSpotlight from './LessonSpotlight'
import TurnEnergy from './TurnEnergy'
import './ant-turn.css'
import { useAppearance } from '../appearance/Appearance'
import { FACTIONS, STARTING_HAND, MAX_FIELD_SLOTS, ENERGY_CAP, FACTION_ADVANTAGE_BONUS } from '../data/deckRules'
import {
  TUTORIAL_LEVELS, BASIC_LEVELS, ADVANCED_LEVELS,
  hasClaimedGraduationReward, loadTutorialProgress, saveTutorialProgress,
} from '../data/tutorialData'
import { useLanguage } from '../i18n/LanguageContext'
// ☠️ 守护判定必须用主战场那个**单一真相源**（按 nameEn 白名单），不能在教学里另写一套
//    `s.type === 'guard'` —— guardSkill.js 的注释记着「三处硬编码 nameEn 导致两张卡守护失效」
//    的历史坑，教学再分叉一次就是第四处。教学守卫兵的 nameEn 正是 'Guard'，天然被认出。
import { canCardAttack } from '../engine/combat'
import { resolveTutorialCombat } from '../engine/tutorialCombat'
import { cardHasGuard, fieldHasGuard } from '../utils/guardSkill'

// 提示气泡的指向箭头。方向**不写在关卡数据里**，由渲染后量出来的相对位置决定（见 useLayoutEffect）。
const ARROW_GLYPH = { up: '▲', down: '▼', left: '◀', right: '▶' }
const ARROW_POS = {
  up: { top: '-1.15rem', transform: 'translateX(-50%)' },
  down: { bottom: '-1.15rem', transform: 'translateX(-50%)' },
  left: { left: '-1.15rem', transform: 'translateY(-50%)' },
  right: { right: '-1.15rem', transform: 'translateY(-50%)' },
}
// 箭头沿气泡那条边**滑到目标中心的正上/正下方**（不是永远居中）——
// 守卫兵在屏幕最左、气泡在正中时，居中的箭头看着像在指中间那张普通兵。
// 夹在 [12%, 88%] 内，免得滑出圆角。
const ARROW_ALIGN = (dir, offset) => ({
  ...ARROW_POS[dir],
  [dir === 'up' || dir === 'down' ? 'left' : 'top']: offset,
})
// 轻微来回浮动，指向感更强。⚠️ 位移交给**内层** motion，外层只做定位 ——
// framer 动 x/y 时会接管 transform，写在同一个元素上会把 translateX(-50%) 顶掉（箭头当场跑偏）。
const ARROW_BOUNCE = { up: { y: [0, -4, 0] }, down: { y: [0, 4, 0] }, left: { x: [0, -4, 0] }, right: { x: [0, 4, 0] } }

// ================================================================
//  TutorialScreen — 教学模块
//  5 个渐进式教学关卡，预设手牌和场面
// ================================================================

export default function TutorialScreen({ onExit, onExitToCampaign, onGraduate, onFirstBattle, economy, initialLevel, onRememberStage }) {
  const { t, lang } = useLanguage()
  const { theme } = useAppearance()
  const layout = theme.battleLayout
  const graduationLabel = t('tutorial.viewGraduationRewards')
  // 英文时优先取 xxxEn 字段
  const loc = (obj, field) => (lang === 'en' && obj[field + 'En']) ? obj[field + 'En'] : obj[field]
  const shortName = card => loc(card, 'name').replace(/^SP[·:]\s*/, '').split(/[·:]/)[0]
  // 是否从闯关进入（有 initialLevel）
  const fromCampaign = initialLevel != null
  // === 教学进度 ===
  const [progress, setProgress] = useState(() => loadTutorialProgress())
  const [currentLevelIdx, setCurrentLevelIdx] = useState(null) // null = 关卡选择界面
  const [phase, setPhase] = useState('intro') // intro | battle | summary | graduation

  // === 当前关卡的战斗状态 ===
  const [stepIdx, setStepIdx] = useState(0)
  const [playerHand, setPlayerHand] = useState([])
  // 教学关是**完全独立的一套棋盘**（不走 useBattle / battleReducer），所以必须自己跟随常量。
  // 旧版这里是写死的 5 元素字面量 → 对 MAX_FIELD_SLOTS 完全免疫，改常量它纹丝不动。
  // lazy initializer：避免每次 render 重建数组。
  const [playerField, setPlayerField] = useState(() => Array(MAX_FIELD_SLOTS).fill(null))
  const [enemyField, setEnemyField] = useState(() => Array(MAX_FIELD_SLOTS).fill(null))
  const [playerEnergy, setPlayerEnergy] = useState(0)
  const [maxEnergy, setMaxEnergy] = useState(0)
  const [playerLeaderHp, setPlayerLeaderHp] = useState(30000)
  const [enemyLeaderHp, setEnemyLeaderHp] = useState(30000)
  const [powerBank, setPowerBank] = useState({ stored: 0, intact: true })
  const [playerDiscard, setPlayerDiscard] = useState([])
  const [playerSpDeck, setPlayerSpDeck] = useState([])
  const [summonedThisTurn, setSummonedThisTurn] = useState(new Set())
  const [attackedThisTurn, setAttackedThisTurn] = useState(new Set())
  const [selectedHandIdx, setSelectedHandIdx] = useState(null)
  const [selectedAtkSlot, setSelectedAtkSlot] = useState(null)
  const [turn, setTurn] = useState(1)

  // Floating damage text
  const [floatingDmgs, setFloatingDmgs] = useState([])
  const floatIdRef = useRef(0)
  const showFloat = useCallback((side, slot, text, color = 'text-red-400', cue, replyTo) => {
    const id = ++floatIdRef.current
    setFloatingDmgs(prev => [...prev, { id, side, slot, text, color, cue, replyTo }])
    setTimeout(() => setFloatingDmgs(prev => prev.filter(f => f.id !== id)), 1200)
  }, [])

  const level = currentLevelIdx !== null ? TUTORIAL_LEVELS[currentLevelIdx] : null
  const currentStep = level ? level.steps[stepIdx] : null

  const canStrike = useCallback(card => !!card && card.currentHp > 0
    && (!currentStep?.attackerId || card.id === currentStep.attackerId)
    && canCardAttack(card, { summonedThisTurn, attackedThisTurn }).ok,
  [currentStep, summonedThisTurn, attackedThisTurn])
  const placing = selectedHandIdx !== null && !!playerHand[selectedHandIdx]
  const enteringAttack = currentStep?.waitFor === 'enter_attack'
  const waitingForAnt = currentStep?.id === 'explain_turn' && phase === 'battle'
  const endedTurn = useRef(null)
  const [showLanding, setShowLanding] = useState(false)
  const [reminded, setReminded] = useState(false)
  const handRect = useRef(null)
  const landingSpot = waitingForAnt && showLanding
  useLayoutEffect(() => {
    if (!waitingForAnt) return
    const card = document.querySelector('[data-first-ant]')
    const from = handRect.current
    handRect.current = null
    if (!card || !from || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const to = card.getBoundingClientRect()
    const animation = card.animate([
      { translate: (from.left - to.left) + 'px ' + (from.top - to.top) + 'px' },
      { translate: '0 0' },
    ], { duration: 390, easing: 'ease-out' })
    return () => animation.cancel()
  }, [waitingForAnt])
  useEffect(() => {
    if (!landingSpot) return
    const timeout = setTimeout(() => setShowLanding(false), 1400)
    return () => clearTimeout(timeout)
  }, [landingSpot])
  function checkAnt() {
    setReminded(true)
    setShowLanding(false)
  }

  // ☠️ 这三个 hook 必须待在**所有早期 return 之前**（phase==='menu'/'intro'/'summary'/'graduation'
  //    各有一处 return）。第一版把它们写在战斗渲染段里 —— 那已经在早期 return 之后，
  //    进关卡时 hook 数量突变，React 当场抛 #310「Rendered more hooks than during the previous render」，
  //    整个教学被 ErrorBoundary 接管（守卫 grep 不到这种事，是 preview 走查抓出来的）。
  // 气泡的指向箭头：量「被高亮的元素」和气泡的相对位置，取不重叠的那个轴。
  // ☠️ 别改回读数据里的方向（见 litAttr 上方注释）。也别只比中心点差值：
  //    energy/SP 那一行和底部气泡在竖直方向是**重叠**的，只比 dy 会得到一个指向自己身上的箭头。
  const bubbleRef = useRef(null)
  const [arrow, setArrow] = useState(null)      // { dir, offset } —— offset = 沿气泡边的百分比位置
  // 气泡的纵向位置也是量出来的（相对定位父元素的 top，px）；null = 没量到目标，退回二元 top/bottom。
  // ☠️ 别改回固定 top 8% / bottom 8rem：那套只在横屏 iPad 上"够近"。竖屏手机屏很高，
  //    手牌步的气泡在顶、目标在底，中间隔着整个战场，朝下的箭头视觉上就落在正下方的敌方卡上
  //    （真机截图：L1「点击这张蚂蚁卡」箭头指着敌方训练假人）。贴着目标放，任何屏高都指对。
  const [bubblePos, setBubblePos] = useState(null)
  // 旋转 / 改窗口尺寸后目标位置全变 —— 竖屏量好的 top 横过来就错，所以要重量一次。
  const [resizeTick, setResizeTick] = useState(0)
  useLayoutEffect(() => {
    const onResize = () => setResizeTick(t => t + 1)
    window.addEventListener('resize', onResize)
    window.addEventListener('orientationchange', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('orientationchange', onResize)
    }
  }, [])
  useLayoutEffect(() => {
    const bubble = bubbleRef.current
    const lit = bubble ? [...document.querySelectorAll('[data-tut-lit="true"]')]
      .map(el => el.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0) : []
    if (!bubble || lit.length === 0) { setArrow(null); setBubblePos(null); return }
    const b0 = bubble.getBoundingClientRect()
    // 多个元素（如整只手牌被高亮）取并集
    const u = lit.reduce((a, r) => ({
      l: Math.min(a.l, r.left), t: Math.min(a.t, r.top),
      r: Math.max(a.r, r.right), b: Math.max(a.b, r.bottom),
    }), { l: Infinity, t: Infinity, r: -Infinity, b: -Infinity })
    // 选择手牌时保留能量条，选位置时把气泡放在空格上方，给费用预览留出空间。
    const energy = bubble.closest('[data-classic-lesson]')?.querySelector('.turn-energy[data-focus-lesson]')
    if (energy && !placing) u.t = Math.min(u.t, energy.getBoundingClientRect().top)
    // —— 纵向位置：目标在下半屏 → 气泡放目标上方；上半屏 → 放目标下方；放不下就换边，再钳进可视区 ——
    const vh = window.innerHeight
    const GAP = 14
    const targetMidY = (u.t + u.b) / 2
    let top = targetMidY > vh / 2 ? u.t - b0.height - GAP : u.b + GAP
    if (placing) top = u.t - b0.height - GAP
    if (top < 8) top = u.b + GAP
    if (top + b0.height > vh - 8) top = u.t - b0.height - GAP
    top = Math.max(8, Math.min(top, vh - b0.height - 8))
    // —— 横向位置：气泡跟着目标横移，再钳进可视区。箭头沿气泡边只能夹在 12%~88%，气泡钉死在屏幕正中时，
    //    窄屏上偏在一侧的目标够不着（375px 竖屏实测：L4「先出一张低费蚂蚁」五张手牌最左那张、
    //    L5「看到 SP 区域」左下角的徽章，▼ 都落在右边邻居身上）。
    const vw = window.innerWidth
    let left = (u.l + u.r) / 2 - b0.width / 2
    left = Math.max(8, Math.min(left, vw - b0.width - 8))
    // 气泡 wrapper 是 absolute，top/left 要换算到它定位父元素的坐标系（两者都用视口坐标相减即可）
    const parentTop = bubble.parentElement?.offsetParent?.getBoundingClientRect().top ?? 0
    const parentLeft = bubble.parentElement?.offsetParent?.getBoundingClientRect().left ?? 0
    setBubblePos({ top: top - parentTop, left: left - parentLeft })
    // 箭头按「搬过去之后」的气泡矩形算（同一帧的 layout effect 会把它搬到 top/left）
    const b = { left, right: left + b0.width, width: b0.width, height: b0.height, top, bottom: top + b0.height }
    const dy = (u.t + u.b) / 2 - (b.top + b.bottom) / 2
    const dx = (u.l + u.r) / 2 - (b.left + b.right) / 2
    // 两个轴上「不重叠」的间距：谁更大就沿谁指（都为 0 = 目标压在气泡上，退回比中心差）
    const vGap = u.b < b.top ? b.top - u.b : (u.t > b.bottom ? u.t - b.bottom : 0)
    const hGap = u.r < b.left ? b.left - u.r : (u.l > b.right ? u.l - b.right : 0)
    let dir
    if (vGap > 0 && vGap >= hGap) dir = dy < 0 ? 'up' : 'down'
    else if (hGap > 0) dir = dx < 0 ? 'left' : 'right'
    else dir = Math.abs(dy) >= Math.abs(dx) ? (dy < 0 ? 'up' : 'down') : (dx < 0 ? 'left' : 'right')
    const clamp = (v) => Math.max(12, Math.min(88, v))
    const offset = (dir === 'up' || dir === 'down')
      ? clamp(((u.l + u.r) / 2 - b.left) / b.width * 100)
      : clamp(((u.t + u.b) / 2 - b.top) / b.height * 100)
    setArrow({ dir, offset: `${offset.toFixed(1)}%` })
  }, [currentStep, phase, layout, playerHand.length, playerField, enemyField, playerSpDeck.length,
    powerBank.intact, powerBank.stored, landingSpot, selectedHandIdx, selectedAtkSlot, reminded, playerDiscard.length, resizeTick])


  // === 初始化关卡 ===
  const startLevel = useCallback((idx) => {
    const lv = TUTORIAL_LEVELS[idx]
    onRememberStage(`stage_1_${lv.id}`)
    setCurrentLevelIdx(idx)
    setStepIdx(0)
    setPlayerHand(lv.getPlayerHand())
    setPlayerField(lv.playerField())
    setEnemyField(lv.getEnemyField())
    setPlayerEnergy(lv.playerEnergy)
    setMaxEnergy(lv.playerEnergy)
    setPlayerLeaderHp(lv.playerLeaderHp)
    setEnemyLeaderHp(lv.enemyLeaderHp)
    setPowerBank({ stored: 0, intact: true })
    setPlayerDiscard([])
    setPlayerSpDeck(lv.getPlayerSpDeck ? lv.getPlayerSpDeck() : [])
    setSummonedThisTurn(new Set())
    setAttackedThisTurn(new Set())
    setSelectedHandIdx(null)
    setSelectedAtkSlot(null)
    endedTurn.current = null
    setTurn(1)
    setFloatingDmgs([])
    setShowLanding(false)
    setReminded(false)
    handRect.current = null
    setPhase(BASIC_LEVELS.some(item => item.id === lv.id) ? 'battle' : 'intro')
  }, [onRememberStage])

  // === 从闯关跳转时自动开始指定关卡 ===
  const initialLevelHandled = useRef(false)
  useEffect(() => {
    if (initialLevel != null && !initialLevelHandled.current) {
      initialLevelHandled.current = true
      // initialLevel 是 1-5，转为数组索引 0-4
      const idx = TUTORIAL_LEVELS.findIndex(lv => lv.id === initialLevel)
      if (idx >= 0) startLevel(idx)
    }
  }, [initialLevel, startLevel])

  // === 步骤推进 ===
  const advanceStep = useCallback(() => {
    if (!level) return
    const nextIdx = stepIdx + 1
    if (nextIdx >= level.steps.length) {
      // 关卡完成
      setPhase('summary')
      const newProgress = { ...progress }
      if (!newProgress.completedLevels.includes(level.id)) {
        newProgress.completedLevels = [...newProgress.completedLevels, level.id]
      }
      // 全部完成？
      if (newProgress.completedLevels.length >= TUTORIAL_LEVELS.length) {
        newProgress.graduated = true
      }
      setProgress(newProgress)
      saveTutorialProgress(newProgress)
      onRememberStage(`stage_1_${level.id}`, true)
    } else {
      setStepIdx(nextIdx)
    }
  }, [level, stepIdx, progress, onRememberStage])

  // === 玩家操作：出牌 ===
  const handlePlayCard = useCallback((handIdx, emptySlot) => {
    if (!currentStep) return
    const card = playerHand[handIdx]
    if (!card) return

    // 检查能量
    if (card.cost > playerEnergy) return

    // 事件卡处理
    if (card.type === 'event') {
      setPlayerEnergy(e => e - card.cost)
      setPlayerHand(h => h.filter((_, i) => i !== handIdx))
      setPlayerDiscard(d => [...d, card])
      // 事件效果：给自然系 ATK +1500
      if (card.id === 'event_food_chain_burst') {
        setPlayerField(prev => prev.map(c => {
          if (c && c.faction === 'nature') {
            showFloat('player', prev.indexOf(c), t('tutorial.attackGain', { n: 1500 }), 'text-yellow-300')
            return { ...c, atk: c.atk + 1500 }
          }
          return c
        }))
      }
      setSelectedHandIdx(null)
      // ☠️ play_all 要「把剩余卡全铺上场」，绝不能出一张就推进步骤 —— 否则玩家一次出一张时
      //    出完第一张就跳到「结束回合」，剩下的牌卡在手里、下一步清场时卡数不够 → 卡死。
      //    play_all 由「手牌空」的 useEffect 推进。
      if (currentStep.waitFor !== 'play_all' && !currentStep.optionalPlay) advanceStep()
      return
    }

    // 选牌时不扣费。只在玩家点中仍为空的格子后提交。
    if (playerField[emptySlot] !== null) return

    // 检查阵营标记（关卡5虎鲸）
    if (card.factionRequirement) {
      const markers = {}
      playerDiscard.forEach(c => {
        if (c.faction) markers[c.faction] = (markers[c.faction] || 0) + 1
      })
      const reqFaction = card.factionRequirement.faction
      const reqCount = card.factionRequirement.count
      if ((markers[reqFaction] || 0) < reqCount) return // 标记不够
    }

    setPlayerEnergy(e => e - card.cost)
    setPlayerHand(h => h.filter((_, i) => i !== handIdx))
    if (currentStep.id === 'play_card_1') {
      handRect.current = document.querySelector('[data-ant-hand]')?.getBoundingClientRect()
      setShowLanding(true)
    }
    setPlayerField(prev => {
      const next = [...prev]
      next[emptySlot] = card
      return next
    })
    setSummonedThisTurn(prev => new Set([...prev, card.uid]))
    setSelectedHandIdx(null)
    // play_all：出一张不推进（见上方事件卡分支的注释），由「手牌空」的 useEffect 推进。
    if (currentStep.waitFor !== 'play_all' && !currentStep.optionalPlay) advanceStep()
  }, [currentStep, playerHand, playerEnergy, playerField, playerDiscard, advanceStep, showFloat])

  // === 玩家操作：攻击 ===
  const handleAttack = useCallback((atkSlot, defSlot) => {
    const atkCard = playerField[atkSlot]
    const defCard = enemyField[defSlot]
    if (!atkCard || !defCard) return
    if (!canStrike(atkCard)) return

    const hit = resolveTutorialCombat(atkCard, defCard)
    showFloat('enemy', defSlot, `-${hit.damage}`, 'text-red-400', cardHasGuard(defCard) ? 'guard' : undefined,
      hit.counterDamage > 0 ? atkSlot : undefined)
    if (hit.atkFactionBonus) showFloat('enemy', defSlot, t('battle.float.superEffective'), 'text-yellow-300')
    if (hit.counterDamage > 0) showFloat('player', atkSlot, `-${hit.counterDamage}`, 'text-red-400')
    if (hit.attackGain > 0) showFloat('player', atkSlot, t('tutorial.attackGain', { n: hit.attackGain }), 'text-yellow-300', 'buff')

    setEnemyField(prev => prev.map((card, i) => i === defSlot ? hit.defender : card))
    setPlayerField(prev => prev.map((card, i) => i === atkSlot ? hit.attacker : card))
    if (!hit.attacker) setPlayerDiscard(d => [...d, atkCard])
    setAttackedThisTurn(prev => new Set([...prev, atkCard.uid]))
    setSelectedAtkSlot(null)
    // ☠️ clear_field 要「清光敌方全场」，打一张就推进会让提示在还剩敌人时就喊「场上清空了」，
    //    然后停在直攻主人步 —— 而那一步点敌方卡不会再攻击，剩下的敌人永远清不掉 → 卡死。
    //    与 play_all 同款：由「敌方场空」的 useEffect 推进。
    if (currentStep?.waitFor !== 'clear_field') advanceStep()
  }, [currentStep, playerField, enemyField, canStrike, showFloat, advanceStep, t])

  // === 玩家操作：直攻主人 ===
  const handleDirectAttack = useCallback((atkSlot) => {
    const atkCard = playerField[atkSlot]
    if (!canStrike(atkCard) || fieldHasGuard(enemyField)) return

    const dmg = atkCard.atk
    setEnemyLeaderHp(prev => Math.max(0, prev - dmg))
    showFloat('enemy', -1, `-${dmg}`, 'text-red-400')
    setAttackedThisTurn(prev => new Set([...prev, atkCard.uid]))
    setSelectedAtkSlot(null)
    advanceStep()
  }, [playerField, enemyField, canStrike, showFloat, advanceStep])

  // === 结束回合 ===
  const handleEndTurn = useCallback(() => {
    if (currentStep?.waitFor !== 'end_turn' || endedTurn.current === turn) return
    endedTurn.current = turn
    // 存入Power Bank
    if (powerBank.intact && playerEnergy > 0) {
      setPowerBank(prev => ({ ...prev, stored: prev.stored + playerEnergy }))
    }

    setTurn(t => t + 1)
    const newEnergy = Math.min(maxEnergy + 1, ENERGY_CAP)
    setMaxEnergy(newEnergy)
    setPlayerEnergy(newEnergy)
    setSummonedThisTurn(new Set())
    setAttackedThisTurn(new Set())
    setSelectedHandIdx(null)
    setSelectedAtkSlot(null)
    advanceStep()
  }, [currentStep, turn, playerEnergy, powerBank, maxEnergy, advanceStep])

  // === 打破Power Bank ===
  const handleBreakPowerBank = useCallback(() => {
    if (!powerBank.intact || powerBank.stored <= 0) return
    setPlayerEnergy(e => e + powerBank.stored)
    setPowerBank({ stored: 0, intact: false })
    advanceStep()
  }, [powerBank, advanceStep])

  // === SP召唤 ===
  const handleSummonSp = useCallback(() => {
    if (playerSpDeck.length === 0) return
    const spCard = playerSpDeck[0]
    const emptySlot = playerField.findIndex(s => s === null)
    if (emptySlot < 0) return

    setPlayerField(prev => {
      const next = [...prev]
      next[emptySlot] = { ...spCard, currentHp: spCard.hp, maxHp: spCard.hp, statuses: [] }
      return next
    })
    setPlayerSpDeck([])

    // 灭世咆哮只伤害场上的敌方卡，和实战一致。
    if (spCard.id === 'sp_trex') {
      setEnemyField(enemyField.map((card, i) => {
        if (!card) return null
        const hp = Math.max(0, card.currentHp - 3000)
        showFloat('enemy', i, '-3000', 'text-orange-400')
        return hp > 0 ? { ...card, currentHp: hp } : null
      }))
    }

    setSummonedThisTurn(prev => new Set([...prev, spCard.uid]))
    advanceStep()
  }, [playerSpDeck, playerField, enemyField, showFloat, advanceStep])

  // === 点击处理路由 ===
  const handleHandCardClick = useCallback((idx) => {
    if (!currentStep) return
    if (playerHand[idx]?.type === 'event') handlePlayCard(idx)
    else setSelectedHandIdx(prev => prev === idx ? null : idx)
  }, [currentStep, playerHand, handlePlayCard])

  const handleFieldCardClick = useCallback((side, slot) => {
    if (!currentStep) return
    const w = currentStep.waitFor
    if (side === 'player') {
      if (placing && playerField[slot] === null) {
        handlePlayCard(selectedHandIdx, slot)
      } else if (['attack', 'direct_attack', 'clear_field'].includes(w) && canStrike(playerField[slot])) {
        setSelectedAtkSlot(prev => prev === slot ? null : slot)
      }
    } else {
      // 点击敌方卡 — 如果已选中攻击者，执行攻击
      if (selectedAtkSlot !== null && (w === 'attack' || w === 'clear_field')) {
        // 守护强制：场上有存活守护卡时只能先打它（关卡3教这个机制）。
        // 无守护关卡 guardIdx=-1，不受影响。不做的话玩家能绕过守护打普通兵，
        // 而 guard_down 步骤会误报「守护被打倒」。
        // 判定走 cardHasGuard（主战场同一真相源），不自己认 type:'guard'。
        const guardIdx = enemyField.findIndex(c => c && c.currentHp > 0 && cardHasGuard(c))
        if (guardIdx >= 0 && slot !== guardIdx) return
        handleAttack(selectedAtkSlot, slot)
      }
    }
  }, [currentStep, playerField, enemyField, selectedAtkSlot, handleAttack, placing, handlePlayCard, selectedHandIdx, canStrike])

  const handleLeaderClick = useCallback((side) => {
    if (!currentStep) return
    // clear_field 故意不受理（见 isClickable 的 'enemy_leader' 注释）：那一步只能靠打完敌方卡推进
    if (side === 'enemy' && selectedAtkSlot !== null && currentStep.waitFor === 'direct_attack') {
      handleDirectAttack(selectedAtkSlot)
    }
  }, [currentStep, selectedAtkSlot, handleDirectAttack])

  const handleAcknowledge = useCallback(() => {
    if (!currentStep) return
    if (currentStep.waitFor === 'acknowledge' || (enteringAttack && !placing)) {
      advanceStep()
    }
  }, [currentStep, enteringAttack, placing, advanceStep])

  // === play_all: 自动检测是否所有可出的牌都出了 ===
  useEffect(() => {
    if (currentStep?.waitFor === 'play_all' && playerHand.length === 0) {
      advanceStep()
    }
  }, [currentStep, playerHand.length, advanceStep])

  // === play_card: 无牌可出（能量不足/战场满）时自动跳过 ===
  // ☠️ 关卡2 的卡死点：先出 2 费白细胞 → 0 能量 → play_second 等的是 'play_card'，
  //    但手里剩的都出不起、这一步又没有「结束回合」按钮 → 永久卡住。
  //    文案本就写「能量不够就结束回合」，这里把那个意图兑现（能出就等玩家，出不了才跳）。
  useEffect(() => {
    if (currentStep?.waitFor !== 'play_card') return
    const hasEmptySlot = playerField.some(s => s === null)
    const canPlayAny = playerHand.some(c => c.cost <= playerEnergy && (c.type === 'event' || hasEmptySlot))
    if (!canPlayAny) advanceStep()
  }, [currentStep, playerHand, playerEnergy, playerField, advanceStep])

  // === clear_field: 自动检测敌方场上是否清空 ===
  useEffect(() => {
    if (currentStep?.waitFor === 'clear_field' && enemyField.every(c => c === null)) {
      advanceStep()
    }
  }, [currentStep, enemyField, advanceStep])

  // === 兜底逃生阀（2026-07-25）===
  // ☠️ 除 play_card 外，其余「要求一个具体动作」的步骤原本**都没有兜底**：一旦资源不足
  //    （能量 / 空位 / 可攻击的卡 / bank 存量），屏幕上就没有任何能推进的可点目标，
  //    而「结束回合」按钮只在 end_turn 步可点（isClickable），孩子唯一出口是「跳过教学」= 本关报废。
  //    历史上 4 处卡死（7ba8cb7）与本次查出的 L3 step7 / L5 step5 全是这个形状。
  // ⚠️ 这是**安全网，不是「数据可以不可解」的许可**：scripts/test-tutorial-solvable.mjs 仍然要求
  //    每关在**不依赖本逃生阀**的前提下怎么点都能通关（它只建模 play_card 那个原生阀）。
  //    别因为「反正有兜底」就把这里加进模拟器 —— 那等于把守卫自我阉割成永远绿。
  // ⚠️ 两处**故意不在这里处理**，避免同一次提交里两个 effect 都调 advanceStep 而一次跳两步：
  //    play_all 的「手牌空」与 clear_field 的「敌方场空」已由上面各自的 effect 负责。
  useEffect(() => {
    const w = currentStep?.waitFor
    if (!w) return
    const emptySlot = playerField.some(s => s === null)
    const alive = enemyField.some(c => c && c.currentHp > 0)
    const canAttack = playerField.some(canStrike)
    const canPlayAny = playerHand.some(c => c.cost <= playerEnergy && (c.type === 'event' || emptySlot))

    let stuck = false
    if (w === 'play_event') stuck = !canPlayAny
    else if (w === 'attack') stuck = !canAttack || !alive
    else if (w === 'clear_field') stuck = !canAttack && alive        // 场空那半交给上面的 effect
    else if (w === 'direct_attack') stuck = !canAttack
    else if (w === 'summon_sp') stuck = playerSpDeck.length === 0 || !emptySlot
    else if (w === 'break_power_bank') stuck = !powerBank.intact || powerBank.stored <= 0
    if (stuck) advanceStep()
  }, [currentStep, playerField, enemyField, playerHand, playerEnergy, playerSpDeck,
    powerBank, canStrike, advanceStep])

  // === 检测胜利 ===
  useEffect(() => {
    if (enemyLeaderHp <= 0 && phase === 'battle' && currentStep?.waitFor !== 'acknowledge') {
      // 跳到最后一步（胜利）
      const lastStep = level.steps.length - 1
      if (stepIdx < lastStep) setStepIdx(lastStep)
    }
  }, [enemyLeaderHp, phase, level, stepIdx, currentStep])

  // 退出到正确的界面（闯关来的回闯关，否则回主菜单）
  const exitBack = useCallback(() => {
    if (fromCampaign && onExitToCampaign) onExitToCampaign()
    else onExit()
  }, [fromCampaign, onExitToCampaign, onExit])

  // === 毕业 ===
  const handleGraduate = useCallback(() => {
    if (onGraduate) onGraduate()
    exitBack()
  }, [onGraduate, exitBack])

  // === 跳过教学 ===
  const handleSkip = useCallback(() => {
    if (!window.confirm(t('tutorial.confirmSkipAll'))) return
    const p = { ...progress, completedLevels: TUTORIAL_LEVELS.map(l => l.id), graduated: true }
    setProgress(p)
    saveTutorialProgress(p)
    onRememberStage(`stage_1_${TUTORIAL_LEVELS.at(-1).id}`, true)
    exitBack()
  }, [exitBack, progress, t, onRememberStage])

  // ================================================================
  // 渲染：关卡选择
  // ================================================================
  if (currentLevelIdx === null) {
    const basicDone = BASIC_LEVELS.every(lv => progress.completedLevels.includes(lv.id))
    const allDone = progress.completedLevels.length >= TUTORIAL_LEVELS.length

    const renderLevelBtn = (lv, idx, unlocked) => {
      const done = progress.completedLevels.includes(lv.id)
      const isAdv = lv.category === 'advanced'
      return (
        <motion.button
          key={lv.id}
          className={`w-full py-3 px-4 rounded-xl text-left flex items-center gap-3 border transition-all ${
            done
              ? 'bg-green-900/30 border-green-700 text-green-300'
              : unlocked
              ? isAdv ? 'bg-purple-900/30 border-purple-700 hover:border-purple-400 text-white' : 'bg-gray-800 border-gray-600 hover:border-yellow-500 text-white'
              : 'bg-gray-900 border-gray-800 text-gray-600 cursor-not-allowed'
          }`}
          whileHover={unlocked ? { scale: 1.02 } : {}}
          whileTap={unlocked ? { scale: 0.98 } : {}}
          onClick={() => unlocked && startLevel(TUTORIAL_LEVELS.indexOf(lv))}
          disabled={!unlocked}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: idx * 0.1 }}
        >
          <span className="text-2xl">{unlocked && layout?.LessonIllustration ? <layout.LessonIllustration level={lv} art={theme.art}/> : done ? '✅' : unlocked ? lv.icon : '🔒'}</span>
          <div>
            <div className="font-bold text-sm">{loc(lv, 'title')}</div>
            {done && <div className="text-xs text-green-500">{t('tutorial.completed')}</div>}
          </div>
        </motion.button>
      )
    }

    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8">
        <motion.h1
          className="text-3xl font-black mb-2"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {t('tutorial.title')}
        </motion.h1>
        <p className="text-gray-400 text-sm mb-6">{t('tutorial.subtitle')}</p>

        <div className="space-y-2 w-72">
          {/* 📗 基础教学 */}
          <div className="text-xs font-bold text-green-400 px-1">📗 {lang === 'en' ? 'Basic Training' : '基础教学'}</div>
          {BASIC_LEVELS.map((lv, idx) => {
            const unlocked = idx === 0 || progress.completedLevels.includes(BASIC_LEVELS[idx - 1].id)
            return renderLevelBtn(lv, idx, unlocked)
          })}

          {/* 📙 进阶教学 */}
          <div className="text-xs font-bold text-purple-400 px-1 pt-3">📙 {lang === 'en' ? 'Advanced (Optional)' : '进阶教学（可选）'}</div>
          {ADVANCED_LEVELS.map((lv, idx) => {
            const unlocked = basicDone && (idx === 0 || progress.completedLevels.includes(ADVANCED_LEVELS[idx - 1].id))
            return renderLevelBtn(lv, BASIC_LEVELS.length + idx, unlocked)
          })}
        </div>

        {basicDone && !hasClaimedGraduationReward() && (
          <motion.button
            className="mt-6 px-6 py-3 bg-yellow-500 text-black font-black rounded-xl"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              const p = { ...progress, graduated: true }
              setProgress(p)
              saveTutorialProgress(p)
              setPhase('graduation')
              setCurrentLevelIdx(-1) // 特殊值表示毕业画面
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {graduationLabel}
          </motion.button>
        )}

        <div className="flex gap-3 mt-6">
          <button
            className="text-gray-500 text-sm hover:text-gray-300"
            onClick={exitBack}
          >
            {t('tutorial.back')}
          </button>
          {!progress.graduated && (
            <button
              className="text-gray-600 text-xs hover:text-gray-400"
              onClick={handleSkip}
            >
              {t('tutorial.skip')}
            </button>
          )}
        </div>
      </div>
    )
  }

  // ================================================================
  // 渲染：毕业画面
  // ================================================================
  if (phase === 'graduation') {
    const claimed = hasClaimedGraduationReward()
    const GraduationPage = theme.GraduationPage
    if (GraduationPage) {
      return <GraduationPage artwork={theme.chapterArt.ch1} claimed={claimed}
        returnToCampaign={Boolean(fromCampaign && onExitToCampaign)} onFinish={handleGraduate} />
    }
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4">
        <motion.div
          className="text-center"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', damping: 10 }}
        >
          {theme.chapterArt?.ch1 ? <img className="graduation-panorama" src={theme.chapterArt.ch1} alt="" /> :
            <div className="text-6xl mb-4">🎉</div>}
          <h1 className="text-3xl font-black text-yellow-400 mb-2">{t('tutorial.congrats')}</h1>
          <p className="text-gray-300 mb-6">{t('tutorial.congratsMsg')}</p>

          <motion.div
            className="bg-gray-800 rounded-xl p-4 mb-6 border border-yellow-600/30 inline-block"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <div className="text-sm text-gray-400 mb-2">{t('tutorial.reward')}{claimed && ' · ' + t('tutorial.rewardReceived')}</div>
            <div className="flex gap-6 justify-center">
              <div className="text-center">
                <div className="text-2xl">🪙</div>
                <div className="text-yellow-400 font-bold">{t('tutorial.rewardCoins')}</div>
              </div>
              <div className="text-center">
                <div className="text-2xl">🎰</div>
                <div className="text-purple-400 font-bold">900 {t('tutorial.coinUnit')} · {t('tutorial.drawBonus')}</div>
              </div>
            </div>
          </motion.div>

          <motion.button
            className="px-8 py-4 bg-red-600 hover:bg-red-500 text-white text-xl font-black rounded-2xl"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
            onClick={handleGraduate}
          >
            {t(fromCampaign && onExitToCampaign
              ? (claimed ? 'tutorial.returnCampaign' : 'tutorial.claimAndReturnCampaign')
              : (claimed ? 'tutorial.returnHome' : 'tutorial.claimAndReturnHome'))}
          </motion.button>
        </motion.div>
      </div>
    )
  }

  // ================================================================
  // 渲染：关卡介绍
  // ================================================================
  if (phase === 'intro') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4">
        <motion.div
          className="text-center max-w-sm"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="lesson-intro-art text-5xl mb-4">{layout?.LessonIllustration ? <layout.LessonIllustration level={level} art={theme.art}/> : level.icon}</div>
          <h2 className="text-2xl font-black mb-4">
            {t('tutorial.levelTitle', { id: level.id, title: loc(level, 'title') })}
          </h2>
          <div className="space-y-2 text-gray-300 text-sm mb-8">
            {(lang === 'en' && level.introEn ? level.introEn : level.intro).map((line, i) => (
              <motion.p
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.2 }}
              >
                {line}
              </motion.p>
            ))}
          </div>
          <motion.button
            className="px-8 py-3 bg-yellow-500 text-black font-black rounded-xl text-lg"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            onClick={() => setPhase('battle')}
          >
            {t('tutorial.start')}
          </motion.button>
        </motion.div>

        <FeedbackButton lang={lang} screen="tutorial" stage={'1-' + level.id} phase="intro" className="mt-4 text-sm"/>
        <button
          className="mt-8 text-gray-600 text-xs hover:text-gray-400"
          onClick={exitBack}
        >
          {t('tutorial.leaveLesson')}
        </button>
      </div>
    )
  }

  // ================================================================
  // 渲染：关卡总结
  // ================================================================
  if (phase === 'summary') {
    const basicComplete = level.id === BASIC_LEVELS.at(-1).id
      && BASIC_LEVELS.every(l => progress.completedLevels.includes(l.id))
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4">
        <motion.div
          className="text-center max-w-sm"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring' }}
        >
          <div className="lesson-intro-art text-5xl mb-4">{layout?.LessonIllustration ?
            <layout.LessonIllustration level={level} art={theme.art} /> : '🏆'}</div>
          <h2 className="text-2xl font-black text-green-400 mb-2">
            {t('tutorial.summaryTitle', { id: level.id })}
          </h2>
          <div className="bg-gray-800/80 rounded-xl p-4 text-sm text-gray-300 mb-6 border border-green-700/30">
            {loc(level, 'summary')}
          </div>
          {basicComplete && <div className="lesson-bridge">
            <p>{t('tutorial.firstBattleNote', { practice: level.playerEnergy, hand: STARTING_HAND })}</p>
            <button type="button" onClick={onFirstBattle}>{t('tutorial.firstBattle')}</button>
          </div>}
          <div className="flex gap-3 justify-center flex-wrap">
            <motion.button
              className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                // 下一关或返回选择
                const nextIdx = currentLevelIdx + 1
                if (nextIdx < TUTORIAL_LEVELS.length) {
                  startLevel(nextIdx)
                } else {
                  // 全部完成
                  const p = { ...progress, graduated: true }
                  setProgress(p)
                  saveTutorialProgress(p)
                  setPhase('graduation')
                }
              }}
            >
              {basicComplete ? t('tutorial.optionalLessons') : currentLevelIdx + 1 < TUTORIAL_LEVELS.length ? t('tutorial.nextLevel') : graduationLabel}
            </motion.button>
            <button
              className="px-4 py-3 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-xl text-sm"
              onClick={() => fromCampaign ? exitBack() : setCurrentLevelIdx(null)}
            >
              {fromCampaign ? t('tutorial.back') : t('tutorial.backToSelect')}
            </button>
          </div>
          <FeedbackButton lang={lang} screen="tutorial" stage={'1-' + level.id} turn={turn} phase="result" className="mt-4 text-sm"/>
        </motion.div>
      </div>
    )
  }

  // ================================================================
  // 渲染：战斗界面 + 引导覆盖层
  // ================================================================

  // 判断某个区域是否被高亮
  const reportProps = { lang, screen: 'tutorial', stage: '1-' + level.id, turn,
    phase: placing ? 'place' : selectedAtkSlot !== null ? 'target' : 'play' }
  const firstLesson = level.id === 1
  const showBank = level.category === 'advanced'
  const exchange = floatingDmgs.findLast(f => f.replyTo != null)
  const boosted = currentStep.id === 'victory_2' && playerField.find(card =>
    card?.id === 'white_blood_cell' && card.atk > card.baseAtk)
  const firstAttack = currentStep?.id === 'your_attack'
  const choosingAnt = firstLesson && ['attack', 'direct_attack'].includes(currentStep.waitFor) && selectedAtkSlot === null
  const ant = firstLesson && playerField.find(card => card?.id === 'ant_soldier')
  let antState = null
  if (ant && waitingForAnt && summonedThisTurn.has(ant.uid)) antState = 'joined'
  if (ant && choosingAnt && !summonedThisTurn.has(ant.uid) && !attackedThisTurn.has(ant.uid)) antState = 'ready'
  const antSpot = landingSpot ? 'landing' : antState === 'ready' ? 'ready' : undefined
  const endSpot = firstLesson && (enteringAttack || currentStep.waitFor === 'end_turn') && !landingSpot
  const showingPlayPhase = enteringAttack || (playerField.some(canStrike)
    && ['play_card', 'play_all', 'play_event', 'break_power_bank', 'summon_sp'].includes(currentStep.waitFor))
  // 蓄能练习中有两次只收起手牌，下一步直接过回合，不会让玩家选伙伴。
  const finishPlay = enteringAttack && level.steps[stepIdx + 1]?.waitFor === 'end_turn'
  const meetCaptains = currentStep.id === 'meet_captains'
  const energyFocus = ['play_card', 'play_all', 'play_event'].includes(currentStep.waitFor)
    || ['explain_turn', 'ant_ready', 'ant_finish', 'energy_to_attack', 'enemy_turn_2', 'pb_broken'].includes(currentStep.id)
  const previewCost = placing ? playerHand[selectedHandIdx].cost : undefined
  const targetInstruction = currentStep.waitFor === 'direct_attack'
    ? (lang === 'en' ? 'Now tap the opposing captain at the top.' : '再点上方的「对方队长」。')
    : loc(currentStep, 'targetText')
  const instruction = placing ? t('tutorial.chooseSlot')
    : firstAttack && selectedAtkSlot !== null && ant ? t('tutorial.antPower', { n: ant.atk })
    : currentStep.id === 'rest_after_dummy' && ant ? t('tutorial.antHP', {
      before: ant.maxHp, damage: ant.maxHp - ant.currentHp, after: ant.currentHp,
    })
    : currentStep.id === 'attack_enemies' && selectedAtkSlot !== null && playerField[selectedAtkSlot]?.faction === 'body'
      ? t('tutorial.crossfire', { percent: Math.round(FACTION_ADVANTAGE_BONUS * 100) })
    : selectedAtkSlot !== null && targetInstruction ? targetInstruction
    : boosted ? t('tutorial.phagocytosis', { before: boosted.baseAtk, gain: boosted.atk - boosted.baseAtk, after: boosted.atk })
    : currentStep.optionalPlay && !playerHand.length ? t('tutorial.handPlayed')
    : currentStep.optionalPlay && playerEnergy < maxEnergy ? t('tutorial.playRemaining', { n: playerEnergy })
    : currentStep.id === 'pb_broken' ? t('tutorial.bankUsed', { energy: playerEnergy })
    : loc(currentStep, 'text')
  const isHighlighted = (area) => {
    if (!currentStep) return false
    if (placing) return false
    if (currentStep.id === 'victory') return area === 'enemy_leader'
    if (waitingForAnt && area === 'end_turn_btn') return !landingSpot
    if (currentStep.waitFor === 'direct_attack') return area === 'enemy_leader' && selectedAtkSlot !== null
    // 选好伙伴后，气泡要从我方移向可攻击的目标，避免挡住守卫兵。
    if (currentStep.waitFor === 'attack' || currentStep.waitFor === 'clear_field') return false
    return currentStep.highlight === area
  }

  // 是否允许点击某个区域
  const isClickable = (area) => {
    if (!currentStep) return false
    const w = currentStep.waitFor
    switch (area) {
      case 'hand': return !!currentStep.optionalPlay || ['play_card', 'play_all', 'play_event'].includes(w)
      case 'player_field': return ['attack', 'direct_attack', 'clear_field'].includes(w)
      case 'enemy_field': return ['attack', 'clear_field'].includes(w)
      // ☠️ 这里曾经也放行 clear_field —— 于是「清光敌方全场」那一步，孩子点一下敌方主人就能绕过去：
      //    下一步文案是「场上清空了！」而敌人还站着（教学当场说谎），且下一步 waitFor 是 direct_attack、
      //    点敌方卡不再攻击 → 剩下的敌人永远清不掉。清场就老老实实清（守卫 ③-8 钉死）。
      case 'enemy_leader': return w === 'direct_attack'
      case 'end_turn_btn': return w === 'end_turn' || (enteringAttack && !placing)
      case 'power_bank_break': return w === 'break_power_bank'
      case 'sp_area': return w === 'summon_sp'
      default: return false
    }
  }

  // 让**被高亮的那个元素**自己带上可量到的标记 —— 气泡的箭头靠量它来决定指哪边。
  // ☠️ 方向绝不能写在关卡数据里：数据里原本有 54 个手写 arrow（且 hand_card_0 标的是 'up'，
  //    而那一步气泡在屏幕顶部、手牌在最底部 —— 指反的）。改布局时没人会去同步 54 个值，
  //    必然漂移。现在方向由「量出来的相对位置」决定，改布局自动跟着对。
  // ⚠️ 纪律：**每一处 ring-yellow-400 都必须同时摊开 litAttr(该区域)**，否则那个区域一被高亮，
  //    箭头就找不到目标而整个消失（守卫 ③-10 用「两者出现次数必须相等」钉死）。
  const litAttr = (area) => (isHighlighted(area) ? { 'data-tut-lit': 'true' } : {})

  // 敌方主人此刻是不是**合法目标** —— 红框与闪烁的 TAP 都由它决定。
  // ☠️ 以前只看 selectedAtkSlot !== null：attack / clear_field 步选中攻击者后，主人面板照样亮红框、
  //    闪 TAP，屏幕在邀请孩子点一个「点了没反应」（修复前更糟：能绕过清场）的地方。堵住点击还不够，
  //    邀请也要一起撤掉，否则孩子只会觉得游戏坏了。
  const leaderTargetable = selectedAtkSlot !== null && isClickable('enemy_leader') && !fieldHasGuard(enemyField)

  // 敌方战场既能整片高亮（enemy_field），也能点名某一个槽位（enemy_slot_N，如 L3 的守卫兵）
  const anyEnemySlotLit = enemyField.some((_, i) => isHighlighted(`enemy_slot_${i}`))

  // 阵营标记计算（关卡5用）
  const factionMarkers = {}
  playerDiscard.forEach(c => {
    if (c.faction) factionMarkers[c.faction] = (factionMarkers[c.faction] || 0) + 1
  })

  // 检查卡牌是否因阵营标记不足而锁定
  const isCardLocked = (card) => {
    if (!card.factionRequirement) return false
    const reqFaction = card.factionRequirement.faction
    const reqCount = card.factionRequirement.count
    return (factionMarkers[reqFaction] || 0) < reqCount
  }

  // Both presentations use the same named-card restriction and its affordability fallback.
  const anyHandHighlighted = isHighlighted('hand') || playerHand.some((_, i) => isHighlighted(`hand_card_${i}`))
  const targetHandIdx = playerHand.findIndex((_, i) => currentStep.highlight === `hand_card_${i}`)
  const tgt = playerHand[targetHandIdx]
  const hasRoom = playerField.some(slot => slot === null)
  const targetPlayable = !!tgt && !isCardLocked(tgt) && tgt.cost <= playerEnergy
    && (tgt.type === 'event' || hasRoom)
  const handState = playerHand.map((card, idx) => {
    const locked = isCardLocked(card)
    const canClick = isClickable('hand') && !locked && card.cost <= playerEnergy
      && (card.type === 'event' || hasRoom) && (!targetPlayable || idx === targetHandIdx)
    const highlighted = isClickable('hand') ? !placing && canClick
      : isHighlighted('hand') || isHighlighted(`hand_card_${idx}`)
    const dimmed = anyHandHighlighted && !highlighted && (!isClickable('hand') || targetPlayable)
    return { card, locked, highlighted, canClick, dimmed, chosen: selectedHandIdx === idx }
  })
  // 第二课允许再放伙伴。沿用真实可点的手牌，选中后只引导点空格。
  const optionalPlay = enteringAttack && !finishPlay && !placing && handState.some(item => item.canClick)
  const action = t(finishPlay ? 'battle.finishPlay' : showingPlayPhase ? 'battle.enterAttack' : 'tutorial.endTurn')
  const phaseLabel = optionalPlay ? t('battle.stopPlaying') + '\n' + action : action
  const highlightPhase = !optionalPlay && isHighlighted('end_turn_btn')

  function classicAction(enabled, label) {
    if (!enabled) return {}
    return { role: 'button', tabIndex: 0, 'aria-label': label, onKeyDown: event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        event.currentTarget.click()
      }
    } }
  }

  if (layout?.LessonBoard) {
    return <layout.LessonBoard layout={layout} level={level} title={loc(level, 'title')} turn={turn}
      step={currentStep} stepIndex={stepIdx} instruction={instruction} phaseLabel={phaseLabel} optionalPlay={optionalPlay}
      antState={antState} antSpot={antSpot} endSpot={endSpot} reminded={reminded} onCheckAnt={checkAnt}
      enemyField={enemyField} playerField={playerField} hand={handState} energy={playerEnergy} capacity={maxEnergy} previewCost={previewCost} energyFocus={energyFocus}
      enemyHp={enemyLeaderHp} playerHp={playerLeaderHp} bank={showBank ? powerBank : null} exchange={exchange} spCount={playerSpDeck.length}
      discard={playerDiscard.length} markers={factionMarkers} floating={floatingDmgs}
      selected={selectedAtkSlot} placing={placing} canStrike={canStrike} summoned={summonedThisTurn} attacked={attackedThisTurn}
      isClickable={isClickable} leaderTargetable={leaderTargetable} onSkip={exitBack}
      reportButton={<FeedbackButton {...reportProps} compact/>}
      onPlay={handleHandCardClick} onField={handleFieldCardClick} onLeader={() => handleLeaderClick('enemy')}
      onEndTurn={handleEndTurn} onContinue={handleAcknowledge} onBreak={handleBreakPowerBank} onSummon={handleSummonSp} />
  }

  return (
    <div data-classic-lesson={level.id} data-tutorial-step={currentStep?.id} className="h-screen-d max-w-3xl mx-auto bg-gray-900 flex flex-col relative overflow-hidden">
      <LessonSpotlight exchange={exchange}/>
      <FeedbackButton {...reportProps} compact className="feedback-classic feedback-lesson"/>
      {/* 跳过教学按钮 */}
      <button
        className="absolute top-1 right-2 z-50 text-gray-200 text-xs hover:text-white bg-gray-800/80 px-2 py-1 rounded"
        onClick={exitBack}
      >
        {t('tutorial.leaveLesson')}
      </button>

      {/* 关卡标题 */}
      <div className="classic-lesson-title" data-focus-lesson>
        {t('tutorial.battleHeader', { id: level.id, title: loc(level, 'title'), turn })}
      </div>

      {/* === 敌方主人面板 === */}
      <div
        className={`px-2 ${isHighlighted('enemy_leader') ? 'relative z-30' : ''}`}
        data-attack-target={leaderTargetable || undefined} data-focus-lesson={enemyLeaderHp === 0 || undefined}
        {...classicAction(leaderTargetable, t('battle.enemy'))}
        onClick={() => handleLeaderClick('enemy')}
      >
        <div className={`flex items-center gap-2 sm:gap-3 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl border-[1.5px] bg-[#151c30] border-[#3a2020] ${
          leaderTargetable ? 'border-red-500 bg-[#2a1515] cursor-pointer' : ''
        } ${isHighlighted('enemy_leader') ? 'ring-2 ring-yellow-400' : ''}`}
          style={isHighlighted('enemy_leader') ? { boxShadow: '0 0 16px rgba(250,204,21,0.5)' } : {}}
          {...litAttr('enemy_leader')}
        >
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 bg-red-900/60 border-red-700 flex items-center justify-center text-lg sm:text-xl shrink-0">👹</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-xs sm:text-sm font-medium text-red-400">{t('battle.enemy')}</span>
              <span className="text-xs sm:text-sm text-white font-medium font-mono">
                {enemyLeaderHp.toLocaleString()}
                <span className="text-gray-500 text-[10px] sm:text-xs"> / {(level?.enemyLeaderHp || 30000).toLocaleString()}</span>
              </span>
            </div>
            <div className="h-3.5 sm:h-[18px] bg-[#1a1a2e] rounded-lg overflow-hidden">
              <motion.div
                className="h-full bg-red-500 rounded-lg"
                initial={false}
                animate={{ width: `${Math.max(0, (enemyLeaderHp / (level?.enemyLeaderHp || 30000)) * 100)}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </div>
          {leaderTargetable && (
            <motion.span
              className="text-[10px] sm:text-xs text-red-400 border border-red-500 px-1.5 sm:px-2 py-0.5 rounded-md shrink-0 font-bold"
              animate={{ opacity: [1, 0.5, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
            >{t('battle.tapTarget')}</motion.span>
          )}
        </div>
      </div>

      {/* === 敌方战场 === */}
      <div className={`flex-1 px-2 py-1 min-h-0 ${
        isHighlighted('enemy_field') ? 'ring-2 ring-yellow-400 rounded-lg relative z-30'
          : anyEnemySlotLit ? 'relative z-30' : ''
      }`} {...litAttr('enemy_field')}>
        <div
          className="grid gap-1 h-full"
          style={{ gridTemplateColumns: `repeat(${MAX_FIELD_SLOTS}, minmax(0, 1fr))` }}
          data-field-area="true"
        >
          {enemyField.map((card, slot) => {
            // 守护可视化（齐齐反馈：第三关"守护看不出来" —— 教学的迷你卡此前只画
            // 名字/⚔️/❤️/阵营，skills 一个字都不显示，守卫兵和普通兵**长得一模一样**，
            // 而提示却说"敌方有一张守护卡🛡️"，孩子根本无从分辨是哪张）。
            const isGuard = cardHasGuard(card)
            // 被守护挡住 = 这一刻打不了：变灰 + 不给可点样式，让"只能先打守护卡"看得见而不是撞墙。
            const blockedByGuard = !!card && !isGuard && fieldHasGuard(enemyField)
            const targetable = isClickable('enemy_field') && selectedAtkSlot !== null && card && !blockedByGuard
            // 点名某一个槽位（highlight: 'enemy_slot_N'）。☠️ 以前组件只认 enemy_field / enemy_leader，
            // L3 step0 一边说「敌方有一张守护卡 🛡️——你只能先攻击它」一边点名 enemy_slot_1，
            // 屏幕上却什么都不亮 = 高亮打在空气上，孩子无从知道说的是哪张（守卫 ③-6 钉死）。
            const slotLit = isHighlighted(`enemy_slot_${slot}`)
            return (
            <div
              key={`ef-${slot}`}
              {...classicAction(targetable, loc(card || {}, 'name'))}
              data-ant-spot={firstAttack && targetable ? 'target' : undefined}
              {...(targetable ? { 'data-tut-lit': 'true' } : {})}
              className={`rounded-lg border relative transition-all ${
                card ? 'border-red-700/50 bg-red-950/30' : 'border-gray-800 bg-gray-900/50'
              } ${isGuard ? 'border-cyan-400 bg-cyan-950/30' : ''} ${targetable ? 'cursor-pointer border-red-500' : ''} ${
                blockedByGuard ? 'opacity-40' : ''
              } ${slotLit ? 'ring-2 ring-yellow-400 z-30' : ''}`}
              style={slotLit ? { boxShadow: '0 0 16px rgba(250,204,21,0.5)' } : {}}
              {...(slotLit ? { 'data-tut-lit': 'true' } : {})}
              {...(targetable ? { 'data-attack-target': 'true' } : {})}
              onClick={() => card && handleFieldCardClick('enemy', slot)}
            >
              {card && (
                <div className="w-full h-full flex flex-col items-center justify-center p-0.5">
                  {isGuard && (
                    <div className="text-[9px] font-bold text-cyan-300 leading-none flex items-center gap-0.5">
                      🛡️<span>{t('tutorial.guarding')}</span>
                    </div>
                  )}
                  <div className="text-xs font-bold text-center w-full lesson-unit-name">{shortName(card)}</div>
                  <div className="text-[10px] text-red-300">⚔️{card.atk}</div>
                  <div className="text-[10px] text-green-300">❤️{card.currentHp}</div>
                  {card.faction && <div className="text-xs">{FACTIONS[card.faction]?.icon}</div>}
                </div>
              )}
              {/* 浮字 */}
              <AnimatePresence>
                {floatingDmgs.filter(f => f.side === 'enemy' && f.slot === slot).map(f => (
                  <motion.div
                    key={f.id}
                    className={`absolute inset-0 flex items-center justify-center whitespace-nowrap font-black ${f.color} z-40 pointer-events-none ${f.color === 'text-yellow-300' ? 'translate-y-6 text-[11px]' : 'text-base'}`}
                    initial={{ opacity: 1, y: 0 }}
                    animate={{ opacity: 0, y: -30 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.2 }}
                  >
                    {f.text}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            )
          })}
        </div>
      </div>

      {/* 敌方主人浮字 */}
      <AnimatePresence>
        {floatingDmgs.filter(f => f.side === 'enemy' && f.slot === -1).map(f => (
          <motion.div
            key={f.id}
            className={`absolute top-8 left-1/2 -translate-x-1/2 text-2xl font-black ${f.color} z-40 pointer-events-none`}
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 0, y: -30 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2 }}
          >
            {f.text}
          </motion.div>
        ))}
      </AnimatePresence>

      {/* === VS 分隔线 === */}
      <div className="text-center text-gray-600 text-xs py-0.5">── VS ──</div>

      {/* === 玩家战场 === */}
      {/* 教学引导框：战斗阶段时不包围整个己方区域（让攻击高亮自己引导） */}
      <div className={`flex-1 px-2 py-1 min-h-0 ${
        isHighlighted('player_field') && !['attack', 'direct_attack', 'clear_field'].includes(currentStep?.waitFor)
          ? 'ring-2 ring-yellow-400 rounded-lg relative z-30' : ''
      }`} {...litAttr('player_field')}>
        <div
          className="grid gap-1 h-full"
          style={{ gridTemplateColumns: `repeat(${MAX_FIELD_SLOTS}, minmax(0, 1fr))` }}
          data-field-area="true"
        >
          {playerField.map((card, slot) => {
            const isAttacker = selectedAtkSlot === slot
            const canAct = canStrike(card)
            const isWaitingForAttacker = selectedAtkSlot === null && ['attack', 'direct_attack', 'clear_field'].includes(currentStep?.waitFor)
            const isDimmed = selectedAtkSlot !== null && !isAttacker && card
            const hasFatigue = card && !canAct && (summonedThisTurn.has(card?.uid) || attackedThisTurn.has(card?.uid))
            return (
            <div
              key={`pf-${slot}`}
              {...classicAction(isWaitingForAttacker && canAct, choosingAnt ? t('tutorial.ant') : card && loc(card, 'name'))}
              data-first-ant={antState && card?.id === 'ant_soldier' ? true : undefined}
              data-focus-lesson={isAttacker || (card && card === boosted) || (card && isClickable('end_turn_btn')) || undefined}
              data-ant-spot={card?.id === 'ant_soldier' ? antSpot : undefined}
              {...((isWaitingForAttacker && canAct) || (antSpot && card?.id === 'ant_soldier') ? { 'data-tut-lit': 'true' } : {})}
              className={`rounded-lg border relative transition-all ${
                card ? 'border-blue-700/50 bg-blue-950/30' : 'border-gray-800 bg-gray-900/50'
              } ${canAct ? 'cursor-pointer' : ''} ${isDimmed ? 'opacity-60' : ''} ${
                hasFatigue && !waitingForAnt ? 'opacity-50' : ''
              }`}
              style={isAttacker ? {
                transform: 'translateY(-10px)',
                boxShadow: '0 0 0 3px #f1c40f, 0 0 15px rgba(241, 196, 15, 0.5)',
                borderColor: '#f1c40f',
              } : isWaitingForAttacker && canAct ? {
                boxShadow: '0 0 0 2px #f1c40f, 0 0 10px rgba(241, 196, 15, 0.3)',
                borderColor: 'rgba(241, 196, 15, 0.7)',
                transform: 'scale(1.02)',
              } : {}}
              onClick={() => card && handleFieldCardClick('player', slot)}
            >
              {placing && !card && <button type="button" data-tut-lit="true" className="lesson-slot"
                aria-label={t('battle.empty') + ' · ' + (slot + 1)}
                onClick={() => handleFieldCardClick('player', slot)}>＋</button>}
              {card?.id === 'ant_soldier' && <AntTurnBadge state={antState} reminded={reminded} onCheck={checkAnt}/>}
              {(isAttacker || (isWaitingForAttacker && canAct && !choosingAnt)) && (
                <span className="absolute -top-2 -right-1 z-10 text-[8px] font-bold bg-yellow-500 text-gray-900 px-1 py-0.5 rounded-full leading-none">
                  {t(isAttacker ? 'battle.attackerSelected' : 'tutorial.attacker')}
                </span>
              )}
              {card && (
                <div className="w-full h-full flex flex-col items-center justify-center p-0.5">
                  {/* 我方守护同样要显示：第三关手牌里的骨骼就有守护，只在敌方画标识会让
                      "守护是什么"只学到一半。 */}
                  {cardHasGuard(card) && (
                    <div className="text-[9px] font-bold text-cyan-300 leading-none flex items-center gap-0.5">
                      🛡️<span>{t('tutorial.guarding')}</span>
                    </div>
                  )}
                  <div className="text-xs font-bold text-center w-full lesson-unit-name">{shortName(card)}</div>
                  <div className="text-[10px] text-red-300">⚔️{card.atk}</div>
                  <div className="text-[10px] text-green-300">❤️{card.currentHp}</div>
                  {card.faction && <div className="text-xs">{FACTIONS[card.faction]?.icon}</div>}
                  {hasFatigue && !waitingForAnt && (
                    <div className="text-[8px] text-yellow-500">{t(attackedThisTurn.has(card.uid) ? 'tutorial.acted' : 'tutorial.fatigue')}</div>
                  )}
                </div>
              )}
              {/* 浮字 */}
              <AnimatePresence>
                {floatingDmgs.filter(f => f.side === 'player' && f.slot === slot).map(f => (
                  <motion.div
                    key={f.id}
                    className={`absolute inset-0 flex items-center justify-center whitespace-nowrap font-black ${f.color} z-40 pointer-events-none ${f.color === 'text-yellow-300' ? 'translate-y-6 text-[11px]' : 'text-base'}`}
                    initial={{ opacity: 1, y: 0 }}
                    animate={{ opacity: 0, y: -30 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.2 }}
                  >
                    {f.text}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )})}
        </div>
      </div>

      {/* === 玩家主人面板 === */}
      <div className="px-2" data-focus-lesson={meetCaptains || undefined}>
        <div className="flex items-center gap-2 sm:gap-3 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl border-[1.5px] bg-[#0c1a2a] border-[#1a3a5a]">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 bg-blue-900/60 border-blue-700 flex items-center justify-center text-lg sm:text-xl shrink-0">👦</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-xs sm:text-sm font-medium text-blue-400">{t('battle.you')}</span>
              <span className="text-xs sm:text-sm text-white font-medium font-mono">
                {playerLeaderHp.toLocaleString()}
                <span className="text-gray-500 text-[10px] sm:text-xs"> / {(level?.playerLeaderHp || 30000).toLocaleString()}</span>
              </span>
            </div>
            <div className="h-3.5 sm:h-[18px] bg-[#1a1a2e] rounded-lg overflow-hidden">
              <motion.div
                className="h-full bg-blue-500 rounded-lg"
                initial={false}
                animate={{ width: `${Math.max(0, (playerLeaderHp / (level?.playerLeaderHp || 30000)) * 100)}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* === 能量 & Power Bank === */}
      <div className={`px-2 py-1 flex flex-wrap items-center gap-1 ${
        isHighlighted('energy_display') || isHighlighted('power_bank') || isHighlighted('power_bank_break')
          ? 'ring-2 ring-yellow-400 rounded-lg relative z-30' : ''
      }`} {...litAttr('energy_display')} {...litAttr('power_bank')}>
        <TurnEnergy energy={playerEnergy} capacity={maxEnergy} cost={previewCost} data-focus-lesson={energyFocus || undefined}/>

        {/* SP区域 */}
        {playerSpDeck.length > 0 && (
          <div
            className={`flex items-center gap-1 cursor-pointer ${isHighlighted('sp_area') ? 'ring-2 ring-yellow-400 rounded px-1 animate-bounce relative z-30' : ''}`}
            style={isHighlighted('sp_area') ? { boxShadow: '0 0 16px rgba(250,204,21,0.5)' } : {}}
            {...litAttr('sp_area')}
            onClick={() => isClickable('sp_area') && handleSummonSp()}
          >
            <span className="text-xs text-purple-400">🌟{t('tutorial.reserve')}</span>
            <span className="text-xs text-purple-300">×{playerSpDeck.length}</span>
          </div>
        )}

        {/* 前三课先学本回合能量，第四课再引入蓄能槽。 */}
        {showBank && <div className="flex items-center gap-1" data-bank-state={powerBank.intact ? 'ready' : 'broken'}>
          <span className="text-xs text-cyan-400">🔋{t('battle.pb.player')} {powerBank.stored}</span>
          {isClickable('power_bank_break') && powerBank.intact && powerBank.stored > 0 && (
            <button
              className={`text-xs px-2 py-0.5 rounded bg-cyan-700 hover:bg-cyan-600 text-white ${
                isHighlighted('power_bank_break') ? 'ring-2 ring-yellow-400 animate-bounce relative z-30' : ''
              }`}
              style={isHighlighted('power_bank_break') ? { boxShadow: '0 0 16px rgba(250,204,21,0.5)' } : {}}
              {...litAttr('power_bank_break')}
              onClick={() => isClickable('power_bank_break') && handleBreakPowerBank()}
            >
              {t('battle.pb.break')} +{powerBank.stored}
            </button>
          )}
          {!powerBank.intact && <span className="text-[10px] text-gray-600">{t('tutorial.pbBroken')}</span>}
        </div>}

        {/* 弃牌堆标记 */}
        {playerDiscard.length > 0 && (
          <div className={`text-xs text-gray-400 ${isHighlighted('discard_area') ? 'ring-2 ring-yellow-400 rounded px-1' : ''}`}
            {...litAttr('discard_area')}>
            {t('tutorial.discardPile')}{playerDiscard.length}
            {Object.entries(factionMarkers).map(([f, n]) => (
              <span key={f} className="ml-1">{FACTIONS[f]?.icon}×{n}</span>
            ))}
          </div>
        )}
      </div>

      {/* === 手牌区 === */}
      <div className={`px-2 py-1 flex-none ${anyHandHighlighted ? 'relative z-30' : ''}`}>
        <div className="flex gap-1 justify-center flex-wrap">
          {playerHand.map((card, idx) => {
            const { locked, highlighted, canClick, dimmed } = handState[idx]
            return (
              <motion.div
                key={card.uid}
                {...classicAction(canClick, loc(card, 'name'))}
                data-focus-lesson={selectedHandIdx === idx || undefined}
                data-ant-hand={currentStep.id === 'play_card_1' && canClick || undefined}
                data-ant-spot={currentStep.id === 'play_card_1' && canClick && !placing ? 'hand' : undefined}
                className={`w-16 rounded-lg border p-1 text-center cursor-pointer transition-all ${
                  highlighted ? 'ring-2 ring-yellow-400 bg-gray-800' : 'bg-gray-850 border-gray-700'
                } ${locked || dimmed ? 'opacity-30 grayscale' : ''} ${
                  card.type === 'event' ? 'border-amber-600/50' : 'border-gray-600'
                } ${selectedHandIdx === idx ? 'ring-2 ring-blue-400' : ''}`}
                style={highlighted ? { boxShadow: '0 0 16px rgba(250,204,21,0.5)' } : {}}
                whileHover={canClick ? { scale: 1.08, y: -4 } : {}}
                whileTap={canClick ? { scale: 0.95 } : {}}
                {...(highlighted ? { 'data-tut-lit': 'true' } : {})}
                onClick={() => canClick && handleHandCardClick(idx)}
              >
                <div className="classic-lesson-cost">{card.cost}⚡</div>
                <div className="text-xs font-bold truncate">{shortName(card)}</div>
                {card.type === 'event' ? (
                  <div className="text-[10px] text-amber-400">{t('tutorial.eventLabel')}</div>
                ) : (
                  <>
                    <div className="text-[10px] text-red-300">⚔️{card.atk}</div>
                    <div className="text-[10px] text-green-300">❤️{card.hp}</div>
                  </>
                )}
                <div className="text-xs">{energyFocus && card.cost > playerEnergy
                  ? t('battle.shortBy', { n: card.cost - playerEnergy }) : FACTIONS[card.faction]?.icon}</div>
                {locked && <div className="text-[8px] text-red-400">🔒</div>}
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* === 操作按钮 === */}
      <div className={`px-4 py-2 flex justify-center gap-3 ${highlightPhase ? 'relative z-30' : ''}`}>
        <button
          className={`px-5 py-2.5 rounded-lg text-sm font-bold whitespace-pre-line transition-all ${
            optionalPlay ? 'border border-green-300 text-green-100' : isClickable('end_turn_btn')
              ? 'bg-green-600 hover:bg-green-500 text-white'
              : 'bg-gray-800 text-gray-600 cursor-not-allowed'
          } ${highlightPhase ? 'ring-2 ring-yellow-400' : ''}`}
          style={highlightPhase ? { boxShadow: '0 0 20px rgba(250,204,21,0.6)' } : {}}
          {...(!optionalPlay && litAttr('end_turn_btn'))}
          data-focus-lesson={isClickable('end_turn_btn') || undefined}
          aria-label={phaseLabel} data-ant-spot={endSpot ? 'end' : undefined}
          onClick={enteringAttack ? handleAcknowledge : handleEndTurn}
          disabled={!isClickable('end_turn_btn')}
        >
          {phaseLabel}
        </button>
      </div>

      {/* ================================================================ */}
      {/* 引导覆盖层：半透明遮罩 + 提示框 */}
      {/* ================================================================ */}
      {currentStep && (
        <>
          {/* 提示框定位规则：
              - enemy_leader/enemy_field/enemy_slot_N 高亮 → 气泡放底部 (bottom-32 避开手牌区, 又不挡敌方目标)
                ☠️ enemy_slot_N 漏进这张表的话，气泡会停在 top 8% 正好压住刚点亮的那张敌方卡
                （实测：L3 守卫兵在 y=83，气泡 top 8% 覆盖 y=65~194）
              - player_field/sp_area 高亮 → 气泡放底部 bottom-32 (Sprint 31a Bug #2)
                关键: 上次试过 top 8% 但 iPad 实测仍会挡到 SP·霸王龙
              - 其它情况(none, hand, energy, end_turn_btn) → 顶部 top 8%
              */}
          {(() => {
            // 量到高亮目标时气泡贴着目标放（bubblePos，见上方 useLayoutEffect）。
            // 下面这套二元 top/bottom 只剩「兜底」用：highlight:'none' 或目标还没渲染出来。
            const lowerHandledAreas = ['enemy_leader', 'enemy_field', 'enemy_slot', 'player_field', 'sp_area']
            const useBottom = lowerHandledAreas.some(a => currentStep.highlight?.startsWith(a))
            const fallback = useBottom ? { bottom: '8rem', top: 'auto' } : { top: '8%', bottom: 'auto' }
            return (
              <motion.div
                // 量到位置后不再用 left-1/2 居中（inline left 会和 translate(-50%) 叠加、偏掉半个气泡）。
                // 宽度与 left 解耦（max-content + 上限）：贴右边时 shrink-to-fit 会把气泡挤窄，预测矩形就失真；
                // 上限取 min(20rem, 78vw) = 居中时代的可用宽度，视觉宽度不变。
                className={`absolute z-50 max-w-xs ${currentStep.waitFor === 'acknowledge' ? '' : 'pointer-events-none'} ${bubblePos ? '' : 'left-1/2 -translate-x-1/2'}`}
                style={bubblePos
                  ? { top: bubblePos.top, left: bubblePos.left, bottom: 'auto', width: 'max-content', maxWidth: 'min(20rem, 78vw)' }
                  : { ...fallback, width: 'max-content', maxWidth: 'min(20rem, 78vw)' }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={currentStep.id}
              >
                <div ref={bubbleRef} data-lesson-hint className="relative bg-yellow-900/95 border-2 border-yellow-500 rounded-xl p-3 shadow-lg shadow-yellow-500/20">
                  {arrow && (
                    <div className="absolute pointer-events-none" style={ARROW_ALIGN(arrow.dir, arrow.offset)}>
                      <motion.div
                        className="text-2xl leading-none text-yellow-400"
                        style={{ filter: 'drop-shadow(0 0 6px rgba(250,204,21,0.9))' }}
                        animate={ARROW_BOUNCE[arrow.dir]}
                        transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
                      >{ARROW_GLYPH[arrow.dir]}</motion.div>
                    </div>
                  )}
                  <p className="text-sm text-yellow-100 leading-relaxed">{instruction}</p>

                  {currentStep.waitFor === 'acknowledge' && (
                    <button
                      className="w-full mt-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer transition-colors hover:bg-yellow-500/30"
                      style={{
                        background: 'rgba(241, 196, 15, 0.2)',
                        border: '1.5px solid #f1c40f',
                        color: '#f1c40f',
                      }}
                      onClick={(e) => { e.stopPropagation(); handleAcknowledge() }}
                    >
                      {t('tutorial.continue')}
                    </button>
                  )}
                </div>
              </motion.div>
            )
          })()}
        </>
      )}
    </div>
  )
}
