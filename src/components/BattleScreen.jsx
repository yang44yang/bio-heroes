import OpeningHand from './OpeningHand'
import EnemyAttackCue, { EnemyAttackText } from './EnemyAttackCue'
import TurnEnergy from './TurnEnergy'
import FeedbackButton from './FeedbackButton'
import { usePartnerGuide } from './PartnerGuide'
import './battle-steps.css'
import { loadCampaignProgress } from '../data/campaignData.js'
import { campaignIntro } from '../engine/campaignIntro.js'
import ExpeditionBrief from './ExpeditionBrief'
import { expeditionVictoryNote } from '../data/oceanObservations'
import { damageTargetSlot } from '../utils/damage.js'
import { ALL_DEX_CARDS } from '../data/dexSets'
import CardPortrait from '../appearance/CardPortrait'
import { SlotFeedback, useBattleFeedback } from '../appearance/BattleFeedback'
import React, { useCallback, useState, useRef, useEffect, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import BattleCard from './Card'
import BattleCardInfo from './BattleCardInfo'
import { useDialogFocus } from '../hooks/useDialogFocus'
import CardDetailModal from './CardDetailModal'
import QuizModal from './QuizModal'
// ★ PvP 第 4b 步：useBattle / useHand 上移到 HostBattleScreen wrapper，battle/playerHand/enemyHand
//   改从 prop 收 —— 让 guest（4d）能换成 useGuestBattle 供同形状的 battle。
import { useAITurn } from '../hooks/useAITurn'
import AttackPreview from './AttackPreview'
import { previewAttack } from '../engine/attack'
import { canCardAttack } from '../engine/combat'
import { attackTargetBlocker, cardHasGuard, fieldHasGuard } from '../utils/guardSkill'
// MAX_FIELD_SLOTS 曾在此 import 但全文未使用（死 import）。删掉不是洁癖：
// 它是**伪装色** —— 任何按「有没有 import 常量」判断安全的审计都会把本文件误判为已覆盖，
// 而它恰恰是战场位写死值的重灾区（槽宽 calc + `|| 5` 兜底）。
import { FACTIONS, LEADER_HP, STARTING_HAND, DRAW_PER_TURN, EVENT_INTERVAL } from '../data/deckRules'
import { canPlayWithMarkers, getFactionMarkers } from '../utils/factionMarkers'
import { playSound, toggleMute, isMuted, initAudio } from '../audio/soundManager'
import { playerTestSpDeck, enemyTestSpDeck } from '../data/testDecks'
import DialogueBox from './DialogueBox'
import CampaignReceipt from './CampaignReceipt'
import BattleLogPanel from './BattleLogPanel'
import ConundrumModal from './ConundrumModal'
import { useBattleHints, BattleHintOverlay } from './BattleHints'
import cards from '../data/cards'
import { useAppearance } from '../appearance/Appearance'
import { useLanguage } from '../i18n/LanguageContext'

function getBattleResult(battle) {
  const { quizCorrect, quizTotal } = battle.latest.battleStats
  return {
    won: battle.winner === 'player',
    quizCorrect,
    quizTotal,
    turnsPlayed: battle.turn,
    leaderHPPercent: (battle.playerLeaderHp / LEADER_HP) * 100,
  }
}

export default function BattleScreen({ battle, playerHand, enemyHand, playerDeckCards, enemyDeckCards, playerSpDeckCards, enemySpDeckCards, campaignConfig, testArenaConfig, trialHistory, onExit, onBattleEnd, onRematch, dailyReward, oceanReceipt, onNextStage, remoteEnemy = false, floatBridgeRef = null, skipInit = false }) {
  const { t, lang, cardName, localName, gameText, rankName } = useLanguage()
  const intro = campaignIntro(remoteEnemy ? undefined : campaignConfig?.stageId)
  const env = intro.environment && battle.pendingEnvEvent
  const attackChanges = env?.preview?.(battle.playerField, battle.enemyField)
  const { theme } = useAppearance()
  const layout = theme.battleLayout
  const feedback = useBattleFeedback(battle, !!layout, playSound)
  // ★ 4b：battle / playerHand / enemyHand 现从 prop 收（HostBattleScreen 供）。playerDeckCards /
  //   enemyDeckCards 仍作 prop 保留（本组件别处可能用；HostBattleScreen 也用它们建手牌）。

  // 即时提示系统 (Sprint 21)
  const { showHint, activeHint, dismissHint } = useBattleHints(lang, trialHistory?.hints)

  // Sprint 27: 揭示手牌浮窗状态
  const [revealedCards, setRevealedCards] = useState(null)

  // Sprint 27: 把手牌引用注入 useBattle
  useEffect(() => {
    if (battle.setHandRefs) {
      battle.setHandRefs({
        playerHand: playerHand.hand,
        enemyHand: enemyHand.hand,
        drawCards: playerHand.draw,
        aiDrawCards: enemyHand.draw,
        // 决策D：手牌变更函数，供 onPlay 技能的 _removeFromHand / _reviveToHand 消费
        playerAddToHand: playerHand.addToHand,
        enemyAddToHand: enemyHand.addToHand,
        playerPlayCard: playerHand.playCard,
        enemyPlayCard: enemyHand.playCard,
      })
    }
  }, [playerHand.hand, enemyHand.hand, playerHand.draw, enemyHand.draw, battle.setHandRefs])

  // Sprint 27: 监听 skillEvents，遇到 REVEAL_HAND 时显示浮窗
  // Sprint 28 bugfix: 玩家触发的浮窗不自动消失（等用户点确认）；AI 触发的 3 秒自动消失
  const lastRevealRef = useRef(0)
  useEffect(() => {
    const events = battle.skillEvents || []
    for (let i = lastRevealRef.current; i < events.length; i++) {
      const evt = events[i]
      if (evt.type === 'REVEAL_HAND' && evt.cards && evt.cards.length > 0) {
        const normalized = evt.cards.map(c => typeof c === 'string' ? { name: c } : c)
        const initiator = evt._initiatorSide || 'player'
        setRevealedCards({ cards: normalized, source: evt.source, initiator })
        if (initiator === 'enemy') {
          // 敌方触发：玩家已知自己手牌，3 秒自动消失
          setTimeout(() => setRevealedCards(null), 3000)
        }
        // 玩家触发：等用户点击"我看好了 ✓"按钮
      }
    }
    lastRevealRef.current = events.length
  }, [battle.skillEvents])

  // 音效
  const [soundMuted, setSoundMuted] = useState(isMuted)
  const audioInitialized = useRef(false)
  const ensureAudio = useCallback(() => {
    if (!audioInitialized.current) {
      initAudio()
      audioInitialized.current = true
    }
  }, [])

  // 选中状态
  const [rallyChoice, setRallyChoice] = useState(null)
  const [pendingSkip, setPendingSkip] = useState(null)
  const lastPlayedTurn = useRef(null)
  const remindedToPlay = useRef(false)
  const [selectedHandIdx, setSelectedHandIdx] = useState(null)  // 手牌中选中的卡
  const [selectedAtkSlot, setSelectedAtkSlot] = useState(null)  // 战场中选中的攻击者
  const [showExitConfirm, setShowExitConfirm] = useState(false)
  const [showRestartConfirm, setShowRestartConfirm] = useState(false)
  const [detailCard, setDetailCard] = useState(null)
  const [showBattleLog, setShowBattleLog] = useState(false)
  // Conundrum：如果关卡有 conundrum 配置且尚未完成，先弹 modal 阻塞战斗初始化
  const [conundrumPending, setConundrumPending] = useState(campaignConfig?.conundrum || null)
  const [conundrumEffect, setConundrumEffect] = useState(null)
  const [playTip, setPlayTip] = useState(null)

  // === 换卡（Mulligan）===
  const [mulliganSelected, setMulliganSelected] = useState(new Set()) // 选中要换的卡 uid

  // === 浮字系统（伤害 + 技能效果）===
  const [floatingDmgs, setFloatingDmgs] = useState([])
  const floatIdRef = useRef(0)

  /**
   * 通用浮字显示
   * @param {'player'|'enemy'} side
   * @param {number} slot - 0-4 卡槽，-1 主人
   * @param {string} text - 显示文本
   * @param {string} color - tailwind 文字颜色
   */
  const showFloat = useCallback((side, slot, text, color = 'text-red-400') => {
    const id = ++floatIdRef.current
    setFloatingDmgs(prev => [...prev, { id, side, slot, text, color }])
    setTimeout(() => {
      setFloatingDmgs(prev => prev.filter(f => f.id !== id))
    }, 1200)
  }, [])

  /** 伤害浮字（红色 -数值）*/
  const showDamageFloat = useCallback((side, slot, dmg) => {
    showFloat(side, slot, `-${dmg}`, 'text-red-400')
  }, [showFloat])

  // ★ PvP 第 4e 步：把 showFloat 借给 PvP 适配器（host 给 guest 攻击放浮字 / guest 渲染事件环）。
  //   单机不传该 prop → 整段惰性。同 gameFrameRef 的稳定 ref 中转模式。
  useEffect(() => {
    if (!floatBridgeRef) return
    floatBridgeRef.current = { showFloat, showFeedback: feedback.show }
    return () => { floatBridgeRef.current = null }
  }, [floatBridgeRef, showFloat, feedback.show])

  /**
   * 显示技能事件浮字
   * 根据事件类型找到目标卡槽并显示对应颜色浮字
   */
  const showSkillFloats = useCallback((events, side) => {
    const pField = battle.latest.playerField
    const eField = battle.latest.enemyField
    const findSlot = (field, uid) => field.findIndex(c => c && c.uid === uid)

    for (const evt of events) {
      switch (evt.type) {
        case 'HEAL': {
          const slot = findSlot(side === 'player' ? pField : eField, evt.targetUid)
          if (slot >= 0) showFloat(side, slot, `+${evt.amount}`, 'text-green-400')
          break
        }
        case 'APPLY_SHIELD': {
          const slot = findSlot(side === 'player' ? pField : eField, evt.targetUid)
          if (slot >= 0) showFloat(side, slot, `🛡️+${evt.amount}`, 'text-blue-400')
          break
        }
        case 'BUFF': {
          const targetSide = evt._side === 'enemy' ? (side === 'player' ? 'enemy' : 'player') : side
          const slot = findSlot(targetSide === 'player' ? pField : eField, evt.targetUid)
          if (slot >= 0) showFloat(targetSide, slot, `${evt.stat?.toUpperCase() || 'ATK'} ${evt.amount > 0 ? '+' : ''}${evt.amount}`, 'text-yellow-300')
          break
        }
        case 'AOE_DAMAGE': {
          const targetSide = evt._side === 'attacker' ? side : (side === 'player' ? 'enemy' : 'player')
          const field = targetSide === 'player' ? pField : eField
          const slot = damageTargetSlot(field, evt)
          if (field[slot]) showFloat(targetSide, slot, `-${evt.damage}`, 'text-orange-400')
          break
        }
        case 'OVERFLOW_DAMAGE':
        case 'PIERCING_DAMAGE': {
          const leaderSide = side === 'player' ? 'enemy' : 'player'
          showFloat(leaderSide, -1, `-${evt.damage}`, 'text-yellow-400')
          break
        }
      }
    }
  }, [battle, showFloat])

  // 觉醒演出
  const [awakenText, setAwakenText] = useState(null)

  // 误点后就地说明，下一次操作时立即让开，不改变选牌或选靶。
  function showPlayTip(text) {
    setPlayTip({ text, phase: battle.phase })
  }
  useEffect(() => {
    if (!playTip) return
    const timer = setTimeout(() => setPlayTip(null), 4500)
    return () => clearTimeout(timer)
  }, [playTip])

  // 日志自动滚动
  const logRef = useRef(null)
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  }, [battle.battleLog])

  // 每场首次确定胜负时结算，再播放音效。
  const prevWinner = useRef(null)
  const formalOcean = !!campaignConfig?.opening && !trialHistory
  const [settlementError, setSettlementError] = useState(false)
  const [receipt, setReceipt] = useState(null)
  const attemptRef = useRef(null)
  const savingRef = useRef(false)
  function attemptId() {
    if (!attemptRef.current) attemptRef.current = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
    return attemptRef.current
  }
  async function reportBattleEnd() {
    if (!onBattleEnd || savingRef.current) return
    savingRef.current = true
    setSettlementError(false)
    try {
      const result = await onBattleEnd(getBattleResult(battle), attemptId())
      setReceipt(result || {})
    } catch {
      setSettlementError(true)
    } finally {
      savingRef.current = false
    }
  }
  const awaitingResult = !!onBattleEnd && !(formalOcean ? oceanReceipt : receipt)
  useEffect(() => {
    if (battle.winner && battle.winner !== prevWinner.current) {
      prevWinner.current = battle.winner
      reportBattleEnd()
      setTimeout(() => {
        playSound(battle.winner === 'player' ? 'victory' : 'defeat')
      }, 300)
    } else if (!battle.winner) {
      prevWinner.current = null
    }
  }, [battle, onBattleEnd])

  // 按实际结算播放取能反馈，联机客人等房主回传后再显示。
  const { stored, intact } = battle.playerPowerBank
  const prevPlayerBank = useRef({ stored: 0, intact: true })
  const [bankGain, setBankGain] = useState(0)
  useEffect(() => {
    const prev = prevPlayerBank.current
    if (intact && stored > prev.stored) playSound('bankCharge')
    if (!intact && prev.intact && prev.stored > 0) {
      playSound('bankBreak')
      setBankGain(prev.stored)
    }
    prevPlayerBank.current = { stored, intact }
  }, [stored, intact])
  useEffect(() => {
    if (!bankGain) return
    const timer = setTimeout(() => setBankGain(0), 1500)
    return () => clearTimeout(timer)
  }, [bankGain])

  // === 工具：延迟 ===
  const delay = (ms) => new Promise(r => setTimeout(r, ms))

  // === 初始化 ===
  // ☠️ `skipInit`（续局 / host 自恢复）：这个 effect 是**恢复路径的头号敌人** ——
  //    新页面挂载时 initialized 是 false，它会无条件 initHand()（重洗重抽）+ startBattle()（整局重置），
  //    把刚 hydrate 回来的棋盘当场清成新局。而症状是「恢复成功了但回到第 1 回合」，
  //    极易被误判成「快照没存对」，然后去改根本没错的序列化。
  //    传 skipInit 的是 PvpHostBattleScreen，它在装载完快照之后才渲染 BattleScreen。
  const initialized = useRef(false)
  useEffect(() => {
    if (initialized.current) return
    if (skipInit) { initialized.current = true; return }
    // Conundrum 未完成 → 等用户做完选择再初始化（modal onComplete 后再触发本 effect）
    if (conundrumPending) return
    initialized.current = true
    const opening = campaignConfig?.opening
    playerHand.initHand(opening && !campaignConfig.ownDeck ? 2 : 0, campaignConfig?.playerOpeningIds)
    enemyHand.initHand(0, campaignConfig?.enemyOpeningIds ?? opening?.enemyOpeningIds)
    const enemySp = enemySpDeckCards || campaignConfig?.spDeck || enemyTestSpDeck
    // 查找 bossPreplaced 卡牌数据
    let bossPreplacedCard = null
    if (campaignConfig?.bossPreplaced) {
      const found = cards.find(c => c.id === campaignConfig.bossPreplaced)
      if (found) {
        bossPreplacedCard = { ...found, uid: `boss_${found.id}_0` }
      }
    }
    // 应用 Conundrum effect（HP bonus + 预置敌方单位）到 startBattle 入参
    const eff = conundrumEffect || {}
    const supportIds = Array.isArray(eff.preplaceEnemyCards) ? [...eff.preplaceEnemyCards] : []
    if (opening?.enemySupport) supportIds.push(opening.enemySupport)
    const preplaceEnemyCards = supportIds.map(id => cards.find(c => c.id === id)).filter(Boolean)
    // Conundrum globalEffect: 字符串 → 数组（startBattle 接受数组）
    const globalEffects = eff.globalEffect ? [eff.globalEffect] : []
    battle.startBattle({
      player: playerSpDeckCards || playerTestSpDeck,
      enemy: enemySp,
      enemyLeaderHP: (campaignConfig?.leaderHP || 0) + (eff.enemyLeaderHpBonus || 0) || campaignConfig?.leaderHP,
      playerLeaderHP: eff.playerLeaderHpBonus ? LEADER_HP + eff.playerLeaderHpBonus : undefined,
      campaignConfig,
      enemyMulligan: remoteEnemy,   // PvP：敌方是真人 guest → 也进换牌相位（单机 remoteEnemy=false → 敌方 'ended'）
      bossPreplaced: bossPreplacedCard,
      preplaceEnemyCards,
      globalEffects,
      // 🧪 测试场：直接摆盘到双方战场 + 满能量开局（testArenaConfig 缺省时全 undefined → 普通对战零影响）
      testPlayerField: testArenaConfig?.playerField,
      testEnemyField: testArenaConfig?.enemyField,
      openingAlly: opening?.ally && cards.find(card => card.id === opening.ally),
      openingDiscard: opening?.discard?.map(id => cards.find(card => card.id === id)).filter(Boolean),
      playerStartEnergy: testArenaConfig?.startEnergy ?? opening?.energy,
      enemyStartEnergy: testArenaConfig?.startEnergy ?? opening?.enemyEnergy,
    })
    // Conundrum 起手手牌奖励：在 initHand 之后追加
    if (eff.playerStartingBonus?.card) {
      const found = cards.find(c => c.id === eff.playerStartingBonus.card)
      if (found) {
        const count = eff.playerStartingBonus.count || 1
        const extras = Array(count).fill(null).map(() => ({ ...found }))
        if (playerHand.addToHand) playerHand.addToHand(extras)
      }
    }
    if (eff.playerStartingHandBonus?.filter) {
      const { filter, count = 1 } = eff.playerStartingHandBonus
      // 从玩家卡库（playerDeckCards）里筛选指定阵营的卡，补到起手
      const candidates = (playerDeckCards || []).filter(c => c.faction === filter)
      if (candidates.length > 0) {
        const extras = Array(count).fill(null).map((_, i) => ({ ...candidates[i % candidates.length] }))
        if (playerHand.addToHand) playerHand.addToHand(extras)
      }
    }
  }, [conundrumPending, conundrumEffect, skipInit])

  // === 闯关对话 ===
  const [dialoguePhase, setDialoguePhase] = useState(campaignConfig?.dialogue?.before ? 'before' : null)
  const [dialogueIdx, setDialogueIdx] = useState(0)
  const [endingRead, setEndingRead] = useState(false)
  const [endingIdx, setEndingIdx] = useState(0)
  const showEnding = battle.winner === 'player' && campaignConfig?.dialogue?.after?.length > 0 && !endingRead
  const currentDialogues = showEnding ? campaignConfig.dialogue.after
    : dialoguePhase === 'before' ? campaignConfig?.dialogue?.before
    : dialoguePhase === 'bossHalfHP' ? campaignConfig?.dialogue?.bossHalfHP
    : null

  const handleDialogueSkip = useCallback(() => {
    if (showEnding) setEndingRead(true)
    setDialoguePhase(null)
    setDialogueIdx(0)
  }, [showEnding])

  const handleDialogueNext = useCallback(() => {
    if (!currentDialogues) return
    if ((showEnding ? endingIdx : dialogueIdx) + 1 < currentDialogues.length) {
      if (showEnding) setEndingIdx(i => i + 1)
      else setDialogueIdx(i => i + 1)
    } else {
      handleDialogueSkip()
    }
  }, [currentDialogues, dialogueIdx, endingIdx, showEnding, handleDialogueSkip])

  // === 重新开始 ===
  const handleRestart = useCallback(() => {
    if (savingRef.current || (battle.winner && awaitingResult)) return
    if (onRematch) return onRematch()
    attemptRef.current = null
    setReceipt(null)
    setSettlementError(false)
    setPendingSkip(null)
    lastPlayedTurn.current = null
    remindedToPlay.current = false
    setSelectedHandIdx(null)
    setSelectedAtkSlot(null)
    setMulliganSelected(new Set())
    setFloatingDmgs([])
    setAwakenText(null)
    floatIdRef.current = 0
    enemyPlaced.current = false
    setEndingRead(false)
    setEndingIdx(0)
    playerHand.initHand(0, campaignConfig?.playerOpeningIds)
    enemyHand.initHand(0, campaignConfig?.enemyOpeningIds)
    const enemySp = enemySpDeckCards || campaignConfig?.spDeck || enemyTestSpDeck
    let bossPreplacedCard = null
    if (campaignConfig?.bossPreplaced) {
      const found = cards.find(c => c.id === campaignConfig.bossPreplaced)
      if (found) bossPreplacedCard = { ...found, uid: `boss_${found.id}_0` }
    }
    battle.startBattle({
      player: playerSpDeckCards || playerTestSpDeck,
      enemy: enemySp,
      enemyLeaderHP: campaignConfig?.leaderHP,
      campaignConfig,
      enemyMulligan: remoteEnemy,   // PvP：敌方是真人 guest → 也进换牌相位（单机 remoteEnemy=false → 敌方 'ended'）
      bossPreplaced: bossPreplacedCard,
    })
    if (campaignConfig?.dialogue?.before) {
      setDialoguePhase('before')
      setDialogueIdx(0)
    }
  }, [playerHand, enemyHand, battle, onRematch, awaitingResult])

  // === Boss 机制事件消费（浮字 + 对话） ===
  useEffect(() => {
    if (battle.bossMechanicEvents.length === 0) return
    const events = [...battle.bossMechanicEvents]
    battle.setBossMechanicEvents([])

    for (const evt of events) {
      if (evt.type === 'BOSS_EVENT') {
        showFloat('enemy', -1, evt.text, evt.color || 'text-red-400')
      }
      if (evt.type === 'BOSS_AOE' && evt.slot !== undefined) {
        showDamageFloat('player', evt.slot, evt.damage)
      }
      if (evt.type === 'BOSS_DIALOGUE' && evt.dialogueKey && campaignConfig?.dialogue?.[evt.dialogueKey]) {
        setTimeout(() => {
          setDialoguePhase(evt.dialogueKey)
          setDialogueIdx(0)
        }, 800)
      }
      // 关卡特殊规则浮字（蚊虫/深海压力/隐身/孢子/警报）—— stageRules 发 STAGE_RULE 事件，此前无消费分支被静默丢弃
      if (evt.type === 'STAGE_RULE') {
        showFloat('enemy', -1, evt.text, evt.color || 'text-cyan-400')
      }
    }
  }, [battle.bossMechanicEvents])

  // 初始化后敌方放起手卡（遵守能量=1限制）
  // Boss 预置卡跳过正常出牌（已在 useBattle.startBattle 中放置）
  const enemyPlaced = useRef(false)
  useEffect(() => {
    // ★ PvP 第 4c 步：对手是远端真人时**不替他出牌**。这个 effect 是替 AI 摆起手卡的
    //   （preplaceCard 作弊者路径）—— PvP 里 host 替 guest 打出他手里的牌 = 偷走他的选择。
    if (remoteEnemy) return
    if (enemyHand.hand.length > 0 && !enemyPlaced.current) {
      enemyPlaced.current = true
      if (campaignConfig?.stageId === 'stage_2_1') return // 蛀牙菌在自己的回合出场，让首位伙伴有机会出击。
      if (campaignConfig?.opening?.enemyEnergy) return // Campaign opening units are separate from the main deck.

      // 如果有 bossPreplaced，从手牌中移除该卡（避免重复）
      if (campaignConfig?.bossPreplaced) {
        const bossInHand = enemyHand.hand.find(c => c.id === campaignConfig.bossPreplaced)
        if (bossInHand) {
          enemyHand.playCard(bossInHand.uid) // 从手牌移除
        }
        return // Boss 已预置，不再额外出牌
      }

      // Sprint 30b: 如果 Conundrum preplaceEnemyCards 已经放了敌方单位，跳过额外起手出牌
      if (Array.isArray(conundrumEffect?.preplaceEnemyCards) && conundrumEffect.preplaceEnemyCards.length > 0) {
        return
      }

      const hand = enemyHand.hand
      // 回合1能量=1，只能出费用≤1的卡，最多1张
      const affordable = hand.filter(c => c.type === 'character' && c.cost <= 1)
      const toPlace = affordable.slice(0, 1) // 最多1张（能量只够1）
      if (toPlace.length > 0) {
        // Sprint 30b: 不要覆盖已存在的 field card（preplaceEnemyCards 占了 0/1 slot）
        toPlace.forEach((c, i) => {
          // 找首个空 slot
          const enemyField = battle.latest.enemyField || []
          let slotIdx = i
          while (slotIdx < enemyField.length && enemyField[slotIdx]) slotIdx++
          if (slotIdx < enemyField.length) {
            // S4：aiPlayToField 已删（de-fork）。这里**不能**走统一的 playToField ——
            // 它跑在玩家的相位里（activeSide='player'、enemy.phase='ended'），
            // 会被 gate 正确地拒掉。它本就是个作弊者：绕过规则凭空摆一张卡。
            // ⚠️ triggerOnPlay:true 是为了**逐字节保持既有行为** —— 旧的 aiPlayToField
            //   会触发 onPlay，而 cost≤1 的生物卡 24 张里有 11 张带 onPlay 技能。
            // ⚠️ fatigued:true 同理（旧路径无条件 MARK_SUMMONED）。
            battle.preplaceCard('enemy', c, slotIdx, { fatigued: true, triggerOnPlay: true })
            // ⚠️ 日志由调用方负责（作弊者的叙述归调用方 —— 同 startBattle 里 Conundrum
            //   入侵者那句「🦠 等待期间…」的约定）。**逐字保持旧 aiPlayToField 的文案**：
            //   漏了它，这张卡就凭空出现在敌方场上、没有任何日志解释 —— 对七岁孩子就是
            //   「这卡哪来的」。实机验证时确实漏过一次，是看日志开头才发现的。
            battle.addLog(`🔴 敌方出牌：${c.name}（费用 ${c.cost}）→ 位置 ${slotIdx + 1}`)
            enemyHand.playCard(c.uid)
          }
        })
      }
    }
  }, [enemyHand.hand])

  // 敌方 AI 完整回合（出牌 → 攻击 → 结束）抽到 useAITurn（决策E4）。触发 battle.phase === "enemyTurn"。
  const enemyTurn = useAITurn({
    battle, enemyHand, playerHand, campaignConfig, disabled: remoteEnemy,
    paused: showExitConfirm || showRestartConfirm || !!detailCard || showBattleLog || !!revealedCards
      || !!env || !!battle.pendingSpSummon || !!currentDialogues?.length,
  })
  const enemyStep = enemyTurn.step
  function enemyRole(side, slot) {
    if (!enemyStep || battle.winner) return
    if (enemyStep.kind) {
      if (side !== enemyStep.side || !enemyStep.slots?.includes(slot)) return
      const unit = (side === 'player' ? battle.playerField : battle.enemyField)[slot]
      if (unit && enemyStep.target?.uid && unit.uid !== enemyStep.target.uid) return
      return enemyStep.kind === 'play' ? 'from' : 'to'
    }
    if (side === 'enemy' && enemyStep.from === slot) return 'from'
    if (enemyStep.confused && enemyStep.phase === 'aim') return
    if (side === (enemyStep.confused ? 'enemy' : 'player') && enemyStep.to === slot) return 'to'
  }

  // === 出牌（从手牌到战场位 or 事件卡直接打出）===
  const handlePlayCard = useCallback((slotIdx) => {
    if (battle.phase !== 'main' || selectedHandIdx === null) return
    const card = playerHand.hand[selectedHandIdx]
    if (!card) return

    // Event card: no field slot needed, play directly
    if (card.type === 'event') {
      const result = battle.playEventCard(card, {
        drawCards: (n) => playerHand.draw(n),
        addToHand: card => playerHand.addToHand([card]),
      })
      if (result.ok) {
        lastPlayedTurn.current = battle.turn
        playSound('cardPlay')
        playerHand.playCard(card.uid)
        setSelectedHandIdx(null)
      }
      return
    }

    // Character card: place on field
    const rallyUid = rallyChoice?.cardUid === card.uid ? rallyChoice.targetUid : undefined
    const result = battle.playToField(card, slotIdx, 'player', rallyUid)
    if (result.ok) {
      lastPlayedTurn.current = battle.turn
      playSound('cardPlay')
      playerHand.playCard(card.uid)
      if (result.replaced) playerHand.discardCard(result.replaced)
      setSelectedHandIdx(null)
      // 技能浮字（Oxygen Delivery, Clotting Shield 等）
      if (result.skillEvents?.length > 0) {
        showSkillFloats(result.skillEvents, 'player')
      }
    }
    return result
  }, [battle, playerHand, selectedHandIdx, rallyChoice, showSkillFloats])

  // === 选择攻击者 ===
  const handleSelectAttacker = useCallback((slotIdx) => {
    if (battle.phase !== 'battle') return
    if (!battle.canAttack(slotIdx)) return
    setSelectedAtkSlot(slotIdx)
  }, [battle])

  // === 玩家攻击（带伤害浮字 + 技能浮字）===
  const doPlayerAttack = useCallback((atkSlot, defSlot, opts = {}) => {
    // 科学家模式 ATK +20% bonus
    const result = battle.attack(atkSlot, defSlot, opts)
    if (!result) return
    if (result.leaderHit) {
      playSound('leaderHit')
      if (result.defActualDmg > 0) showDamageFloat('enemy', -1, result.defActualDmg)
    } else {
      playSound('attack')
      if (result.defActualDmg > 0) showDamageFloat('enemy', defSlot, result.defActualDmg)
      if (result.atkActualDmg > 0) showDamageFloat('player', atkSlot, result.atkActualDmg)
      if (result.atkFactionBonus) setTimeout(() => showFloat('enemy', defSlot, t('battle.float.superEffective'), 'text-green-400'), 200)
      if (result.defFactionBonus) setTimeout(() => showFloat('player', atkSlot, t('battle.float.resisted'), 'text-red-400'), 200)
      if (result.defKilled) setTimeout(() => playSound('cardKill'), 200)
      if (result.atkKilled) setTimeout(() => playSound('cardKill'), 300)
    }
    // 技能浮字（Overpower, Piercing, Phagocytosis, Discharge Strike 等）
    if (result.skillEvents?.length > 0) {
      showSkillFloats(result.skillEvents, 'player')
    }
  }, [battle, showDamageFloat, showSkillFloats])

  // === 选择攻击目标 ===
  const handleSelectTarget = useCallback((defSlot) => {
    if (selectedAtkSlot === null) return

    // 先检查问答觉醒
    const quiz = battle.tryQuiz(undefined, { atkSlot: selectedAtkSlot, defSlot })
    if (quiz) playSound('quizPopup')
    else doPlayerAttack(selectedAtkSlot, defSlot)
    setSelectedAtkSlot(null)
  }, [selectedAtkSlot, doPlayerAttack, battle])

  const handleAttackLeader = useCallback(() => handleSelectTarget(-1), [handleSelectTarget])

  const handleQuizSelect = useCallback((idx) => {
    const opts = battle.answerQuiz(idx)
    if (opts?.failed || opts?.pending || opts?.stale) return opts
    playSound(opts?.awakened ? 'quizCorrect' : 'quizWrong')
    return opts
  }, [battle])

  const handleQuizAnswer = useCallback(() => {
    const target = battle.takeQuizAttack?.()
    battle.clearQuiz?.()
    if (!target) return // 联机客人的攻击已由房主结算
    const { atkSlot, defSlot, awakened, scientistTriggered } = target
    // 同步提交攻击，结束回合不能打断伤害结算。
    doPlayerAttack(atkSlot, defSlot, { awakened, scientistTriggered })
    if (awakened) {
      playSound('awaken')
      if (scientistTriggered) setTimeout(() => playSound('scientistMode'), 600)
      setAwakenText(scientistTriggered ? t('battle.scientistAwaken') : t('battle.awaken'))
      setTimeout(() => setAwakenText(null), scientistTriggered ? 1200 : 800)
    }
  }, [doPlayerAttack, battle, t])

  const toggleMulliganCard = useCallback((uid) => {
    setMulliganSelected(prev => {
      const next = new Set(prev)
      if (next.has(uid)) next.delete(uid)
      else next.add(uid)
      return next
    })
  }, [])

  const confirmMulligan = useCallback((skip = false) => {
    ensureAudio()
    const uids = skip ? [] : Array.from(mulliganSelected)
    if (uids.length > 0) {
      const drawn = playerHand.mulligan(uids)
      battle.addLog(`🔄 换卡：换掉 ${uids.length} 张，重新抽了 ${drawn.length} 张`)
    } else {
      battle.addLog('🔄 不换卡，直接开始')
    }
    setMulliganSelected(new Set())
    battle.endMulligan()
    playSound('mulligan')
    setTimeout(() => playSound('turnStart'), 300)
  }, [mulliganSelected, playerHand, battle, ensureAudio])

  // 抽牌已整合到 AI 回合流程中（敌方回合结束时自动为双方抽牌）

  const isMulliganPhase = battle.phase === 'mulligan'
  const isMainPhase = battle.phase === 'main'
  const isBattlePhase = battle.phase === 'battle'
  // PvP：现在不是自己回合、在等远端真人。guest 等待轮派生为 'enemyTurn'（startBattle 把 enemy.phase
  //   设 'ended' → mirror 后 activeSide=enemy → derivePhase='enemyTurn'）；host 等 guest 时同为 'enemyTurn'。
  //   'init' 分支留作防御（开局早于 startBattle 那一帧），实际 guest 命中的是 'enemyTurn'。单机 remoteEnemy=false → 永不显示。
  const isWaitingRemote = remoteEnemy && !battle.winner && (battle.phase === 'init' || battle.phase === 'enemyTurn')
  // 对手手牌数：PvP 读公开树的 handCount（guest 的 enemyHand.hand 是空的 → 否则恒显示 0；host 侧 handCount 也已同步）。
  //   单机直接读 enemyHand.hand.length（AI 手牌对 host 可见，且不同步 handCount）。
  const enemyHandCount = remoteEnemy ? (battle.battleState?.enemy?.handCount ?? 0) : enemyHand.hand.length

  function toggleSound() {
    ensureAudio()
    setSoundMuted(toggleMute())
  }

  const selectedHand = playerHand.hand[selectedHandIdx]
  const playable = card => card.cost <= battle.playerEnergy && (card.type === 'event' || canPlayWithMarkers(card, battle.playerDiscard))
  const canPlay = isMainPhase && playerHand.hand.some(playable)
  const previewCost = isMainPhase ? selectedHand?.cost : undefined
  const firstCampaign = !remoteEnemy && campaignConfig?.stageId === 'stage_2_1'
  // 联机客人看不到完整觉醒区。单人只看本局还能上场的世界树。
  const canRepairBank = !remoteEnemy && battle.playerSpDeck.some(card => card.id === 'sp_world_tree')
  const bankRule = t(remoteEnemy ? 'battle.bankGeneric' : canRepairBank ? 'battle.bankTree' : 'battle.bankOnce')
  const releaseTitle = t('battle.bankRelease', { rule: bankRule })
  // Remember the top card before the normal draw, then name it only if it reached the hand.
  // A skill can also change the hand size or add energy at the start of the turn.
  const [openingUid, setOpeningUid] = useState(null)
  useEffect(() => {
    if (firstCampaign && battle.turn === 1 && battle.phase === 'enemyTurn') {
      setOpeningUid(playerHand.drawPile[0]?.uid)
    }
  }, [firstCampaign, battle.turn, battle.phase, playerHand.drawPile])
  const openingDraw = firstCampaign && isMainPhase && battle.turn === 2 && !selectedHand
    && playerHand.hand.find(card => card.uid === openingUid)
  let openingHelp = null
  if (firstCampaign && isMainPhase && !selectedHand) {
    const whiteCell = battle.playerField.find(card => card?.id === 'white_blood_cell' && card.currentHp > 0)
    if (battle.turn === 1 && !battle.playerField.some(Boolean)) {
      const hasAnt = playerHand.hand.some(c => c.id === 'ant_soldier' && playable(c))
      openingHelp = t(hasAnt ? 'battle.firstAnt' : 'battle.firstDraw', { hand: STARTING_HAND, draw: DRAW_PER_TURN })
    } else if (openingDraw) {
      openingHelp = t('battle.nextDraw', { name: cardName(openingDraw), count: playerHand.hand.length, energy: battle.playerEnergy })
      if (!whiteCell && playerHand.hand.some(c => c.id === 'white_blood_cell' && c.cost <= battle.playerEnergy)) {
        openingHelp += ' ' + t('battle.prepareWhiteCell')
      }
    } else if (battle.turn === 3 && whiteCell
      && canCardAttack(whiteCell, { summonedThisTurn: battle.battleState.player.summoned }).ok
      && battle.enemyField.some(card => card?.id === 'cavity_guard' && card.currentHp > 0)) {
      openingHelp = t('battle.faceCavityGuard')
    }
  }
  // uid 为空时提醒整回合还没出牌。已选中的手牌始终单独确认。
  const confirmingSkip = Boolean(isMainPhase && pendingSkip && pendingSkip.turn === battle.turn
    && pendingSkip.uid === (selectedHand?.uid ?? null))
  const skipDialog = useDialogFocus(confirmingSkip, () => setPendingSkip(null))

  // endMainPhase clears attacked, but keeps the summon marks. Use that same
  // gate here, including Swift Attack, Silent Dive, swift_boost and sleep.
  const readiness = isMainPhase
    ? battle.playerField.filter(card => card?.currentHp > 0).map(card =>
      canCardAttack(card, { summonedThisTurn: battle.battleState.player.summoned }))
    : []
  const canEnterAttack = readiness.some(gate => gate.ok)
  const skipAttack = !remoteEnemy && isMainPhase && !canEnterAttack
  // 联机即使无人可出击，也要由玩家分两步结束出牌和交棒。
  const endPlayLabel = t(skipAttack ? 'battle.endTurn' : canEnterAttack ? 'battle.enterAttack' : 'battle.finishPlay')
  const restHint = !canEnterAttack && !selectedHand && readiness.some(gate => gate.reason === 'fatigue')
    ? (lang === 'en' ? 'New partners are resting. They can attack next turn.' : '新伙伴还在准备中，下回合就能出击。')
    : null

  // A direct end is a one-shot request from this turn's button. Wait for the
  // phase dispatch to commit, then check the actual board before handing off.
  // Never auto-end after an attack or after restoring a match.
  const finishAfterPlay = useRef(null)
  useLayoutEffect(() => {
    const requestedTurn = finishAfterPlay.current
    if (requestedTurn === null) return
    finishAfterPlay.current = null
    if (remoteEnemy || !isBattlePhase || battle.winner || requestedTurn !== battle.turn) return
    if (!battle.playerField.some((card, i) => card && battle.canAttack(i))) battle.endBattlePhase()
  }, [battle, isBattlePhase, remoteEnemy])

  function advancePhase() {
    if (finishAfterPlay.current !== null) return
    if (isMainPhase) {
      if (selectedHand && !confirmingSkip) {
        setPendingSkip({ uid: selectedHand.uid, turn: battle.turn })
        return
      }
      if (!selectedHand && firstCampaign && canPlacePartner && !remindedToPlay.current
        && lastPlayedTurn.current !== battle.turn && !loadCampaignProgress().stageStars.stage_2_1) {
        remindedToPlay.current = true
        setPendingSkip({ uid: null, turn: battle.turn })
        return
      }
      setPendingSkip(null)
      setSelectedHandIdx(null)
      if (skipAttack) finishAfterPlay.current = battle.turn
      battle.endMainPhase()
      playSound('phaseChange')
    } else if (isBattlePhase) {
      setSelectedAtkSlot(null)
      battle.endBattlePhase()
    }
  }

  // A column has one width for both sides. Selection never changes its width.
  const columns = layout?.fieldColumns()
  const fullField = battle.playerField.every(c => c?.currentHp > 0)
  const canPlayPartner = isMainPhase && playerHand.hand.some(card => card.type !== 'event' && playable(card))
  const canPlacePartner = canPlayPartner && !fullField
  const partner = usePartnerGuide({
    battle, hand: playerHand.hand, selected: selectedHand, choice: rallyChoice,
    shieldLesson: !remoteEnemy && campaignConfig?.stageId === 'stage_2_2',
    onChoice: setRallyChoice, onSelect: setSelectedHandIdx, onPlace: handlePlayCard,
  })
  const placingUnit = isMainPhase && selectedHand && selectedHand.type !== 'event'
  const reportProps = {
    lang, screen: remoteEnemy ? 'online' : 'battle', turn: battle.turn,
    stage: campaignConfig?.stageId?.match(/^stage_(\d+)_(\d+)$/)?.slice(1).join('-') || '',
    phase: battle.winner ? 'result' : selectedAtkSlot !== null ? 'target' : placingUnit ? 'place'
      : isMainPhase ? 'main' : isBattlePhase ? 'attack' : battle.phase === 'mulligan' ? 'mulligan' : 'waiting',
  }

  // === 即时提示触发（Sprint 21）===
  const hintTurnRef = useRef(0)
  useEffect(() => {
    if (battle.turn <= hintTurnRef.current) return
    hintTurnRef.current = battle.turn
    if (battle.turn === 2 && !intro.introduceBank && battle.playerPowerBank?.intact) showHint('power_bank')
    // 第一次手牌有锁定的 SSR
    const hasLockedSSR = playerHand.hand.some(c => c.rarity === 'SSR' && !canPlayWithMarkers(c, battle.playerDiscard))
    if (hasLockedSSR) showHint('ssr_locked')
  }, [battle.turn, battle.playerPowerBank, battle.playerDiscard, playerHand.hand, showHint, intro.introduceBank])

  useEffect(() => {
    // 第一次遇到守护卡
    if (isBattlePhase && battle.enemyField.some(c => c && c.currentHp > 0 && cardHasGuard(c))) {
      showHint('guard')
    }
  }, [isBattlePhase, battle.enemyField, showHint])

  // 攻击目标判定
  const hasEnemyGuard = fieldHasGuard(battle.enemyField)
  // 当前选中的攻击卡（用于「无视守护」放行选靶）
  const selectedAttacker = selectedAtkSlot !== null ? battle.playerField[selectedAtkSlot] : null
  const aiming = isBattlePhase && !!selectedAttacker
  const leaderForecast = aiming && previewAttack(battle, selectedAtkSlot, -1)
  const enemyLeaderTargetable = !!leaderForecast
  const forecasts = aiming ? battle.enemyField.map((_, i) => previewAttack(battle, selectedAtkSlot, i)) : []
  const validEnemyTargets = forecasts.flatMap((forecast, i) => forecast ? [i] : [])
  const onlyLeaderTarget = enemyLeaderTargetable && !validEnemyTargets.length
  const readySlots = battle.playerField.map((card, i) => isBattlePhase && card?.currentHp > 0 && battle.canAttack(i))
  const canAttack = readySlots.some(Boolean)
  let attackHint
  if (isBattlePhase) {
    if (!canAttack) attackHint = t('battle.noAttacks')
    else if (!aiming) {
      attackHint = t(battle.enemyField.some(c => c?.currentHp > 0) ? 'battle.chooseAttacker' : 'battle.attackOpenLeader')
    } else if (!enemyLeaderTargetable) {
      const marked = validEnemyTargets.some(i => !cardHasGuard(battle.enemyField[i]))
      attackHint = t(marked ? 'battle.targetMarked' : 'battle.targetGuard')
    } else if (onlyLeaderTarget) {
      attackHint = t('battle.targetLeader', { name: cardName(selectedAttacker).split(/[·:]/)[0] })
    } else attackHint = t(hasEnemyGuard ? 'battle.bypassGuard' : 'battle.targetEnemy')
  }

  const placementHint = placingUnit && (fullField ? t('battle.pendingFull')
    : t('battle.placeSelected', { name: cardName(selectedHand).split(/[·:]/)[0] }))
  function explainTap(source, slot) {
    if (isMainPhase) {
      if (selectedHand) return placementHint || t('battle.useEvent')
      if (canEnterAttack) return t('battle.enterFirst', { action: endPlayLabel })
      if (canPlay) return restHint || t('battle.playFirst')
      return t('battle.passFirst', { action: endPlayLabel })
    }
    if (!isBattlePhase) return t('battle.waitingOpponent')
    if (source === 'enemy' && aiming && attackTargetBlocker(battle.enemyField, selectedAttacker, slot) === 'stealth') {
      return t('battle.hiddenTarget')
    }
    const join = lang === 'en' ? ' ' : ''
    if (source === 'hand') return t('battle.handCannotAttack') + join + attackHint
    if (source === 'partner') {
      const { summoned, attacked } = battle.battleState.player
      const { reason } = canCardAttack(battle.playerField[slot], { summonedThisTurn: summoned, attackedThisTurn: attacked })
      const message = { sleep: 'battle.sleeping', fatigue: 'battle.preparing', attacked: 'battle.alreadyAttacked' }[reason]
      if (message) return t(message) + join + attackHint
    }
    return attackHint
  }

  // 短屏要同时看得到出牌区和首战前三回合的提示。
  const boardRef = useRef(null)
  const partnerAction = partner.hint || !!partner.controls
  // 首次存能时给一句提醒。若抽牌、守护或加盾教学正在进行，等到空闲再说。
  const [firstDeposit, setFirstDeposit] = useState(null)
  const canExplainBank = intro.introduceBank && isMainPhase && intact
    && !selectedHand && !openingHelp && !partnerAction
  useEffect(() => {
    if (isMulliganPhase) setFirstDeposit(null)
    else if (canExplainBank && stored > 0 && firstDeposit == null) setFirstDeposit(battle.turn)
  }, [isMulliganPhase, canExplainBank, battle.turn, stored, firstDeposit])
  const bankHelp = canExplainBank && (
    firstDeposit === battle.turn && stored > 0 ? t('battle.bankReady', { n: stored, rule: bankRule })
      : intro.explainBankAtStart && battle.turn === 1 && !battle.playerField.some(Boolean)
        ? t('battle.openingBank', { rule: bankRule }) : null
  )
  useLayoutEffect(() => {
    if (bankHelp) {
      boardRef.current?.querySelector('[data-bank-help]')?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      return
    }
    // 短屏从底部选伙伴后，唯一能点的队长可能已经滚出视野。
    const openingTurn = firstCampaign && battle.turn <= 3 && (isMainPhase || isBattlePhase)
    if (!onlyLeaderTarget && !partnerAction && !openingTurn) return
    const reveal = selector => boardRef.current?.querySelector(selector)
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
    if (openingDraw) reveal('[data-opening-draw]')
    if (layout) reveal(aiming ? '[data-attack-target]' : '.field-actions')
  }, [firstCampaign, battle.turn, isMainPhase, isBattlePhase, openingDraw, layout, aiming, onlyLeaderTarget, bankHelp, partnerAction])

  const releasePreview = t(canRepairBank || remoteEnemy ? 'battle.bankPreview' : 'battle.bankOncePreview', {
    from: battle.playerEnergy, to: battle.playerEnergy + stored,
  })
  const releaseBank = () => battle.breakPowerBank('player')

  // Power Bank 能量条组件
  const PowerBankBar = ({ powerBank, side, canBreak }) => {
    const { stored, intact } = powerBank
    const percentage = Math.min(100, (stored / 50) * 100)

    const getBarColor = () => {
      if (!intact) return '#555'
      if (stored >= 30) return '#FFD700'
      if (stored >= 20) return '#FF8C00'
      if (stored >= 10) return '#00BFFF'
      return '#4ADE80'
    }

    const shouldPulse = intact && stored >= 15

    return (
      <div className="flex items-center gap-1 sm:gap-2">
        {!layout && <span className="text-[9px] sm:text-[11px] text-gray-400 min-w-10 sm:min-w-16 shrink-0">
          {side === 'player' ? t('battle.pb.player') : t('battle.pb.enemy')}
        </span>}
        <div className="flex-1 h-4 sm:h-5 rounded-full overflow-hidden relative" data-pb-bar
          style={{ background: '#222', border: '1px solid #444' }}>
          <div
            className={shouldPulse ? 'animate-pulse' : ''}
            style={{
              width: `${percentage}%`,
              height: '100%',
              background: getBarColor(),
              borderRadius: '9999px',
              transition: 'width 0.5s ease, background 0.3s ease',
            }}
          />
          <span className="absolute inset-0 flex items-center justify-center text-[9px] sm:text-[11px] font-black text-white"
            style={{ textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}>
            {intact ? `⚡${stored}` : t('battle.pb.broken')}
          </span>
        </div>
        {canBreak && intact && stored > 0 && (
          <motion.button
            className="px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-black text-black rounded-lg min-h-[28px] [@media(min-height:600px)]:min-h-[44px]"
            style={{
              background: stored >= 20 ? '#FFD700' : '#FF8C00',
            }}
            animate={stored >= 20 ? { scale: [1, 1.08, 1] } : {}}
            transition={stored >= 20 ? { repeat: Infinity, duration: 1 } : {}}
            whileTap={{ scale: 0.9 }}
            title={releaseTitle} onClick={releaseBank}
          >
            {t('battle.pb.break')} +{stored}
            <span className="block">{releasePreview}</span>
          </motion.button>
        )}
      </div>
    )
  }

  // 主人面板组件（替代原 HpBar，可点击直攻）
  const LeaderPanel = ({ isEnemy, currentHP, maxHP, isAttackTarget, dimmed, onClick, floats, style: extraStyle }) => {
    const pct = Math.max(0, (currentHP / maxHP) * 100)
    const shield = isEnemy ? battle.enemyLeaderShield : battle.playerLeaderShield
    const shieldLabel = shield > 0 && <span data-leader-shield className="leader-shield">{lang === 'en' ? 'Shield' : '护盾'} {shield.toLocaleString()}</span>
    const barColor = isEnemy ? 'bg-red-500' : 'bg-blue-500'
    const avatarBg = isEnemy ? 'bg-red-900/60 border-red-700' : 'bg-blue-900/60 border-blue-700'
    const nameColor = isEnemy ? 'text-red-400' : 'text-blue-400'
    const panelBg = isEnemy ? 'bg-[#151c30]' : 'bg-[#0c1a2a]'
    const panelBorder = isEnemy ? 'border-[#3a2020]' : 'border-[#1a3a5a]'

    return (
      <div
        className={`flex-none relative ${isAttackTarget ? 'cursor-pointer' : ''} ${dimmed && !layout ? 'opacity-50' : ''}`}
        style={extraStyle || {}}
        data-hp-bar-area="true"
        data-leader-panel="true"
        data-ai-role={!isEnemy ? enemyRole('player', -1) : undefined}
        {...(isAttackTarget ? { 'data-attack-target': 'true' } : {})}
        onClick={() => {
          if (isAttackTarget) onClick?.()
          else if (isEnemy) showPlayTip(explainTap('enemy', -1))
        }}
      >
        {layout ? <layout.Leader isEnemy={isEnemy} hp={currentHP} maxHp={maxHP} shieldLabel={shieldLabel}
          title={isEnemy && (lang === 'en' ? campaignConfig?.opponentNameEn : campaignConfig?.opponentName)}
          targetable={isAttackTarget} onAttack={onClick}/> :
        <div className={`flex items-center gap-2 sm:gap-3 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl border-[1.5px] ${panelBg} ${panelBorder} ${
          isAttackTarget ? 'border-red-500 bg-[#2a1515]' : ''
        }`}>
          {/* 头像 */}
          <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 ${avatarBg} flex items-center justify-center text-lg sm:text-xl shrink-0`}>
            {isEnemy ? '👹' : '👦'}
          </div>
          {/* 信息 */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-0.5">
              <span className={`text-xs sm:text-sm font-medium ${nameColor}`}>{isEnemy ? t('battle.enemy') : t('battle.you')}</span>
              {shieldLabel}
              <span className="text-xs sm:text-sm text-white font-medium font-mono">
                {currentHP.toLocaleString()}
                <span className="text-gray-500 text-[10px] sm:text-xs"> / {maxHP.toLocaleString()}</span>
              </span>
            </div>
            <div className="h-3.5 sm:h-[18px] bg-[#1a1a2e] rounded-lg overflow-hidden">
              <motion.div
                className={`h-full ${barColor} rounded-lg`}
                initial={false}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>
          {/* TAP 提示 */}
          {isAttackTarget && (
            <motion.span
              className="text-[10px] sm:text-xs text-red-400 border border-red-500 px-1.5 sm:px-2 py-0.5 rounded-md shrink-0 font-bold"
              animate={{ opacity: [1, 0.5, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
            >{t('battle.tapTarget')}</motion.span>
          )}
        </div>}
        {layout && <SlotFeedback cues={feedback.visible} side={isEnemy ? 'enemy' : 'player'} slot={-1} lang={lang}/>}
        {/* 浮字伤害 */}
        <AnimatePresence>
          {floats?.map(f => (
            <motion.div
              key={f.id}
              className={`absolute right-4 top-0 text-xl font-black pointer-events-none z-50 ${f.color || 'text-yellow-400'}`}
              style={{ textShadow: '0 0 8px rgba(0,0,0,0.8)' }}
              initial={{ opacity: 1, y: 0, scale: 1.3 }}
              animate={{ opacity: 0, y: -30, scale: 0.8 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1 }}
            >
              {gameText(f.text) || `-${f.dmg}`}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    )
  }

  const playerBank = (
    <div className="flex-none py-1"><PowerBankBar powerBank={battle.playerPowerBank} side="player" canBreak={isMainPhase} /></div>
  )
  const playerLeader = (
    <LeaderPanel
      isEnemy={false}
      currentHP={battle.playerLeaderHp}
      maxHP={LEADER_HP + Math.max(0, conundrumEffect?.playerLeaderHpBonus || 0)}
      isAttackTarget={false}
      dimmed={false}
      onClick={null}
      floats={floatingDmgs.filter(f => f.side === 'player' && f.slot === -1)}
      style={!layout && isBattlePhase && selectedAtkSlot !== null ? { opacity: 0.8 } : {}}
    />
  )

  // 同一按钮在两种主题下都显示即将结束的操作和下一步。
  const stepLabel = isMainPhase ? endPlayLabel : t('battle.endTurn')
  const phaseButton = (isMainPhase || isBattlePhase) && (
    <button type="button" data-turn-action data-optional={canPlay || canAttack || undefined}
      onClick={advancePhase}>
      {canPlay && canEnterAttack && <span>{t('battle.stopPlaying')}</span>}
      <span>{stepLabel}{isMainPhase && canEnterAttack && !canPlay && <span aria-hidden="true"> →</span>}</span>
    </button>
  )
  function playInstruction() {
    if (selectedHand?.type === 'event') return t('battle.useEvent')
    if (placementHint && fullField) return placementHint
    if (partner.hint || placementHint) return partner.hint || placementHint
    if (canPlacePartner) return t('battle.canPlace')
    if (canPlay) return t(canPlayPartner ? 'battle.canReplace' : 'battle.canUseEvent')
    return restHint || t(canEnterAttack ? 'battle.readyForAttack' : 'battle.noMoves')
  }
  const stepHint = isMainPhase ? playInstruction() : attackHint

  return (
    <div ref={boardRef} className="h-screen-d max-w-3xl mx-auto px-2 sm:px-4 flex flex-col overflow-hidden" data-battle-container="true" data-board-layout={layout?.id}
      data-help-topic={isMainPhase ? 'play' : isBattlePhase ? 'attack' : isMulliganPhase ? 'opening' : 'battle'}
      onClickCapture={playTip ? () => setPlayTip(null) : undefined}
      style={layout ? { '--field-columns': columns } : undefined}>

      {playTip && playTip.phase === battle.phase && <div data-play-tip role="status">{gameText(playTip.text)}</div>}

      {/* Sprint 27 / 28: 揭示手牌浮窗 — 玩家触发需点击确认，AI 触发 3 秒自动消失 */}
      <AnimatePresence>
        {revealedCards && (
          <motion.div
            className="fixed top-20 left-1/2 -translate-x-1/2 z-[85] max-w-md w-[90%]"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <div className="bg-gray-900/95 border border-cyan-500/60 rounded-xl px-4 py-3 shadow-lg shadow-cyan-900/40">
              <div className="text-xs text-cyan-300 mb-2 text-center">
                🔍 {gameText(revealedCards.source)} {
                  revealedCards.initiator === 'enemy'
                    ? (lang === 'en' ? 'revealed YOUR hand' : '揭示了你的手牌')
                    : (lang === 'en' ? 'revealed enemy hand' : '揭示了对方手牌')
                }！
              </div>
              <div className="flex gap-2 flex-wrap justify-center mb-3">
                {revealedCards.cards.map((card, i) => (
                  <div key={i} className="bg-gray-800 rounded-lg px-2.5 py-1.5 border border-gray-600 text-center min-w-[72px]">
                    <div className="text-lg"><CardPortrait card={card.id ? card : ALL_DEX_CARDS.find(c => c.name === card.name)}>{FACTIONS[card.faction]?.icon || '❓'}</CardPortrait></div>
                    <div className="text-[11px] text-white font-bold truncate max-w-[96px]">
                      {cardName(card) || '?'}
                    </div>
                    <div className="text-[9px] text-gray-400">
                      {card.cost != null ? `⚡${card.cost}` : ''}{card.rarity ? ` · ${rankName(card.type === 'sp' ? 'SP' : card.rarity)}` : ''}
                    </div>
                  </div>
                ))}
              </div>
              {/* 玩家触发时显示确认按钮 — Sprint 28 */}
              {revealedCards.initiator !== 'enemy' && (
                <div className="flex justify-center">
                  <button
                    onClick={() => setRevealedCards(null)}
                    className="px-6 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-sm font-bold transition shadow-md"
                  >
                    {lang === 'en' ? 'Got it ✓' : '我看好了 ✓'}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 觉醒文字 */}
      {createPortal(
        <AnimatePresence>
          {awakenText && (
            <motion.div
              className="fixed inset-0 z-[200] flex items-center justify-center pointer-events-none"
              initial={{ opacity: 0, scale: 0.3 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, y: -60 }}
              transition={{ type: 'spring', damping: 10 }}
            >
              <div className="text-4xl font-black text-yellow-400 drop-shadow-lg"
                style={{ textShadow: '0 0 20px rgba(255,215,0,0.8), 0 0 40px rgba(255,215,0,0.4)' }}>
                {awakenText}
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* 回合 & 能量 — 顶部信息栏 */}
      {layout ? <layout.Toolbar turn={battle.turn} phase={battle.phase} streak={battle.quizStreak}
        reportButton={<FeedbackButton {...reportProps}/>}
        enemyHand={enemyHandCount} muted={soundMuted} onSound={toggleSound} onLog={() => setShowBattleLog(true)}
        onRestart={remoteEnemy ? null : () => setShowRestartConfirm(true)} onExit={() => setShowExitConfirm(true)}/> :
      <div className="flex-none flex items-center justify-between py-1 sm:py-1.5" data-top-bar="true">
        <div className="flex items-center gap-1 sm:gap-2">
          <span className="text-[10px] sm:text-sm text-gray-400">{t('battle.round', { n: battle.turn })}</span>
          {/* ☠️ 🔄 重开整局 —— 必须二次确认。它此前零确认、点了立刻重开，而且就贴在
              🚪（退出，本来就有确认）左边 8px，小孩误触代价是整局重来。
              PvP 里更糟：sync 是**全量快照**，host 一重开，guest 会跟着被拉进新棋盘 ——
              等于 host 单方面把对手的对局也清了，而对面小孩没有任何提示、也没得商量。
              所以 PvP（remoteEnemy）下直接不给这个按钮。 */}
          {!remoteEnemy && (
            <button
              className="text-[10px] sm:text-base px-1.5 sm:px-2 py-0.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded inline-flex items-center justify-center min-h-[28px] [@media(min-height:600px)]:min-h-[44px] [@media(min-height:600px)]:min-w-[44px]"
              onClick={() => setShowRestartConfirm(true)}
            >
              🔄
            </button>
          )}
          <button
            className="text-[10px] sm:text-base px-1.5 sm:px-2 py-0.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded inline-flex items-center justify-center min-h-[28px] [@media(min-height:600px)]:min-h-[44px] [@media(min-height:600px)]:min-w-[44px]"
            onClick={toggleSound}
          >
            {soundMuted ? '🔇' : '🔊'}
          </button>
          <button
            className="text-[10px] sm:text-base px-1.5 sm:px-2 py-0.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded inline-flex items-center justify-center min-h-[28px] [@media(min-height:600px)]:min-h-[44px] [@media(min-height:600px)]:min-w-[44px]"
            onClick={() => setShowBattleLog(true)}
            title={t('battle.viewLog')}
          >
            📜
          </button>
          <FeedbackButton {...reportProps} compact className="feedback-classic"/>
          <button
            className="text-[10px] sm:text-base px-1.5 sm:px-2 py-0.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded inline-flex items-center justify-center min-h-[28px] [@media(min-height:600px)]:min-h-[44px] [@media(min-height:600px)]:min-w-[44px]"
            onClick={() => setShowExitConfirm(true)}
          >
            🚪
          </button>
        </div>
        <div className="flex gap-1.5 sm:gap-3 text-[10px] sm:text-sm items-center">
          {battle.quizStreak > 0 && (
            <span className="text-yellow-300 font-bold">🧠×{battle.quizStreak}</span>
          )}
          <span className="text-red-400/60 hidden sm:inline">{t('battle.enemyHand')}{enemyHandCount}</span>
          {isMainPhase && <span className="text-green-400 font-bold animate-pulse text-[10px] sm:text-sm">{t('battle.playPhase')}</span>}
          {isBattlePhase && <span className="text-red-400 font-bold animate-pulse text-[10px] sm:text-sm">{t('battle.battlePhase')}</span>}
          {battle.phase === 'enemyTurn' && <span className="text-orange-400 font-bold animate-pulse text-[10px] sm:text-sm">{t('battle.enemyTurn')}</span>}
        </div>
      </div>}

      {/* PvP：非自己回合的等待横幅（board 仍可见 → guest 能看着对方出牌，不阻断） */}
      <AnimatePresence>
        {isWaitingRemote && (
          <motion.div
            className="flex-none mb-1 px-2 py-1 sm:px-3 sm:py-1.5 rounded-xl text-center text-[10px] sm:text-sm font-bold animate-pulse"
            style={{ background: 'rgba(217, 119, 6, 0.15)', border: '1px solid rgba(217, 119, 6, 0.45)' }}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <span className="text-orange-300">⏳ {t('battle.waitingOpponent')}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 科学家模式横幅 */}
      <AnimatePresence>
        {battle.scientistMode.active && (
          <motion.div
            className="flex-none mb-1 px-2 py-1 sm:px-3 sm:py-1.5 rounded-xl text-center text-[10px] sm:text-sm font-bold"
            style={{
              background: 'linear-gradient(90deg, rgba(59,130,246,0.3), rgba(168,85,247,0.3), rgba(59,130,246,0.3))',
              backgroundSize: '200% 100%',
              border: '1px solid rgba(168,85,247,0.5)',
            }}
            initial={{ opacity: 0, y: -10 }}
            animate={{
              opacity: 1, y: 0,
              backgroundPosition: ['0% 50%', '200% 50%'],
            }}
            exit={{ opacity: 0, y: -10 }}
            transition={{
              backgroundPosition: { duration: 2, repeat: Infinity, ease: 'linear' },
            }}
          >
            <span className="text-purple-300">{t('battle.scientistMode')}</span>
            <span className="text-gray-400 text-xs ml-2">{t('battle.scientistModeDesc', { n: battle.scientistMode.turnsLeft })}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 活跃环境事件指示器 */}
      <AnimatePresence>
        {intro.environment && battle.activeEnvEvent && (
          <motion.div
            className="flex-none mb-1 px-2 py-0.5 sm:px-3 sm:py-1 rounded-lg text-center text-[10px] sm:text-xs"
            style={{ background: 'rgba(217, 119, 6, 0.15)', border: '1px solid rgba(217, 119, 6, 0.3)' }}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <span className="text-amber-400">
              {battle.activeEnvEvent.event.emoji} {localName(battle.activeEnvEvent.event)}
            </span>
            <span className="text-gray-500 ml-2">{t('battle.envRemaining', { n: battle.activeEnvEvent.turnsLeft })}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 敌方主人面板 */}
      <LeaderPanel
        isEnemy={true}
        currentHP={battle.enemyLeaderHp}
        maxHP={(campaignConfig?.leaderHP || LEADER_HP) + Math.max(0, conundrumEffect?.enemyLeaderHpBonus || 0)}
        isAttackTarget={enemyLeaderTargetable}
        dimmed={isBattlePhase && selectedAtkSlot !== null && !enemyLeaderTargetable}
        onClick={handleAttackLeader}
        floats={floatingDmgs.filter(f => f.side === 'enemy' && f.slot === -1)}
      />

      {aiming && <div className="attack-estimate">
        <span>{lang === 'en' ? 'Without awakening' : '未觉醒预估'}</span>
        {leaderForecast && <button type="button" onClick={handleAttackLeader}>
          {lang === 'en' ? 'Leader · ' : '队长 · '}
          <AttackPreview slot={-1} forecast={leaderForecast} lang={lang} />
        </button>}
      </div>}

      {/* 敌方 Power Bank */}
      {layout ? <layout.Resources side="enemy" energy={battle.enemyEnergy} bank={battle.enemyPowerBank} /> : (
        <div className="flex-none py-1"><PowerBankBar powerBank={battle.enemyPowerBank} side="enemy" canBreak={false} /></div>
      )}

      {/* 敌方战场 */}
      <div className="flex-1 min-h-0 max-h-[25vh] flex items-end justify-center gap-1 sm:gap-2 px-1 py-2" data-field-area="true" data-side="enemy">
        {battle.enemyField.map((card, i) => {
          const isValid = validEnemyTargets.includes(i)
          const isTargeting = isBattlePhase && selectedAtkSlot !== null
          const isDimmedTarget = isTargeting && card && card.currentHp > 0 && !isValid
          return (
          <div
            key={i}
            data-ai-role={enemyRole('enemy', i)}
            className={`relative flex-1 min-w-0 h-full rounded-lg sm:rounded-xl border-2 border-dashed flex items-center justify-center transition-opacity
              ${isTargeting && isValid && card && card.currentHp > 0
                ? 'border-red-400 cursor-pointer hover:border-red-300'
                : card && card.currentHp > 0 ? 'border-gray-600' : 'border-gray-700'
              } ${isDimmedTarget ? 'opacity-50' : ''}`}
            data-guard-target={layout && isTargeting && isValid && cardHasGuard(card) || undefined}
            {...(isTargeting && isValid && card && card.currentHp > 0 ? { 'data-attack-target': 'true' } : {})}
            onClick={() => {
              if (!card || card.currentHp <= 0) return
              if (isTargeting && isValid) handleSelectTarget(i)
              else showPlayTip(explainTap('enemy', i))
            }}
          >
            {isTargeting && isValid && card?.currentHp > 0 &&
              <button type="button" className="absolute inset-0" data-face-action aria-describedby={`attack-preview-${i}`} aria-label={`${t('battle.selectTarget')} · ${cardName(card)} · ${i + 1}`}/>}
            {card && card.currentHp > 0 ? (
              <>
                <BattleCard battleFace={layout && 'field'} card={card} hp={card.currentHp} maxHp={card.maxHp} isPlayer={false} isActive={false} />
                <BattleCardInfo card={card} onInspect={setDetailCard} />
              </>
            ) : null}
            {layout && <SlotFeedback cues={feedback.visible} side="enemy" slot={i} lang={lang}/>}
            <AnimatePresence>
              {floatingDmgs.filter(f => f.side === 'enemy' && f.slot === i).map(f => (
                <motion.div
                  key={f.id} data-slot-float
                  className={`absolute top-0 left-1/2 -translate-x-1/2 text-lg sm:text-2xl font-black pointer-events-none z-50 ${f.color || 'text-red-400'}`}
                  style={{ textShadow: '0 0 8px rgba(0,0,0,0.8)' }}
                  initial={{ opacity: 1, y: 0, scale: 1.2 }}
                  animate={{ opacity: 0, y: layout ? -10 : -30, scale: 0.8 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1 }}
                >
                  {gameText(f.text) || `-${f.dmg}`}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          )})}
      </div>

      {/* VS 分隔 */}
      {validEnemyTargets.length > 0 ? (
        <div className="attack-forecasts gap-1 sm:gap-2 px-1">
          {validEnemyTargets.map(i => <button key={i} type="button" style={{ gridColumn: i + 1 }}
            aria-label={`${cardName(battle.enemyField[i])} · ${i + 1} · ${lang === 'en' ? 'Attack' : '攻击'}`}
            aria-describedby={`attack-preview-${i}`} onClick={() => handleSelectTarget(i)}>
            <AttackPreview slot={i} forecast={forecasts[i]} lang={lang} />
          </button>)}
        </div>
      ) : enemyStep && !battle.winner ? <EnemyAttackCue {...enemyTurn}/> :
        <div className="flex-none text-center text-sm sm:text-2xl font-black text-red-500 py-1.5" data-vs-divider="true">⚔️</div>}

      {layout && playerLeader}
      {/* 玩家战场 */}
      <div className="flex-1 min-h-0 max-h-[25vh] flex items-start justify-center gap-1 sm:gap-2 px-1 py-2" data-field-area="true" data-side="player">
        {battle.playerField.map((card, i) => {
          const isAttacker = selectedAtkSlot === i
          const isTargeting = isBattlePhase && selectedAtkSlot !== null
          const isWaitingForAttacker = isBattlePhase && selectedAtkSlot === null
          const canAtk = readySlots[i]
          const playerDimmed = isTargeting && !isAttacker && card && card.currentHp > 0
          const hasSummonFatigue = card && card.currentHp > 0 && !canAtk && isBattlePhase
          return (
          <div
            key={i}
            data-ai-role={enemyRole('player', i)}
            className={`relative flex-1 min-w-0 h-full rounded-lg sm:rounded-xl border-2 border-dashed flex items-center justify-center transition-all
              ${placingUnit
                ? 'cursor-pointer hover:border-green-300'
                : isAttacker ? 'border-yellow-400'
                : isWaitingForAttacker && canAtk ? 'border-yellow-500/70 cursor-pointer'
                : isBattlePhase && canAtk ? 'border-blue-400 cursor-pointer hover:border-blue-300'
                : 'border-gray-600'
              } ${playerDimmed ? 'opacity-60' : ''} ${hasSummonFatigue ? 'opacity-50' : ''}`}
            data-placement-ready={placingUnit && !(card?.currentHp > 0) || undefined}
            data-partner-target={partner.target && card?.uid === partner.target || undefined}
            data-attacker={isAttacker || undefined}
            data-ready={isWaitingForAttacker && canAtk || undefined}
            style={layout ? undefined : isAttacker ? {
              transform: 'translateY(-10px)',
              boxShadow: '0 0 0 3px #f1c40f, 0 0 15px rgba(241, 196, 15, 0.5)',
              borderRadius: '12px',
            } : isWaitingForAttacker && canAtk ? {
              boxShadow: '0 0 0 2px #f1c40f, 0 0 10px rgba(241, 196, 15, 0.3)',
              transform: 'scale(1.02)',
            } : {}}
            onClick={() => {
              if (isMainPhase && selectedHandIdx !== null) {
                partner.place(i)
              } else if (isBattlePhase && canAtk && !isAttacker) {
                handleSelectAttacker(i)
              } else if (card?.currentHp > 0) {
                showPlayTip(explainTap('partner', i))
              }
            }}
          >
            {((isBattlePhase && canAtk) || placingUnit) &&
              <button type="button" className="absolute inset-0" data-face-action aria-pressed={isBattlePhase ? isAttacker : undefined}
                aria-label={`${card?.currentHp > 0 ? cardName(card) : t('battle.empty')} · ${i + 1}`}/>}
            {(isAttacker || (isWaitingForAttacker && canAtk)) && (
              <span data-attack-marker className="absolute -top-2 -right-1 z-10 text-[9px] sm:text-[10px] font-bold bg-yellow-500 text-gray-900 px-1.5 py-0.5 rounded-full leading-none">
                {t(isAttacker ? 'battle.attackerSelected' : 'tutorial.attacker')}
              </span>
            )}
            {card && card.currentHp > 0 ? (
              <>
                <BattleCard battleFace={layout && 'field'} card={card} hp={card.currentHp} maxHp={card.maxHp} isPlayer={true} isActive={isAttacker} />
                <BattleCardInfo card={card} onInspect={setDetailCard} />
              </>
            ) : (
              placingUnit && <span aria-hidden="true" className="place-plus">＋</span>
            )}
            {layout && <SlotFeedback cues={feedback.visible} side="player" slot={i} lang={lang}/>}
            <AnimatePresence>
              {floatingDmgs.filter(f => f.side === 'player' && f.slot === i).map(f => (
                <motion.div
                  key={f.id} data-slot-float
                  className={`absolute top-0 left-1/2 -translate-x-1/2 text-lg sm:text-2xl font-black pointer-events-none z-50 ${f.color || 'text-red-400'}`}
                  style={{ textShadow: '0 0 8px rgba(0,0,0,0.8)' }}
                  initial={{ opacity: 1, y: 0, scale: 1.2 }}
                  animate={{ opacity: 0, y: layout ? -10 : -30, scale: 0.8 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1 }}
                >
                  {gameText(f.text) || `-${f.dmg}`}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          )})}
      </div>

      {/* 玩家 Power Bank */}
      {!layout && playerBank}

      {/* 弃牌堆阵营标记 */}
      {(() => {
        const markers = getFactionMarkers(battle.playerDiscard)
        const total = battle.playerDiscard.length
        if (total === 0) return null
        return (
          <div className="flex-none flex items-center gap-1 sm:gap-2 text-[8px] sm:text-[10px] text-gray-500 px-1" data-info-row="true">
            <span>{t('battle.discard')}({total}):</span>
            {markers.nature > 0 && <span>🌱{markers.nature}</span>}
            {markers.body > 0 && <span>🧬{markers.body}</span>}
            {markers.pathogen > 0 && <span>🦠{markers.pathogen}</span>}
            {markers.tech > 0 && <span>⚗️{markers.tech}</span>}
          </div>
        )
      })()}

      {layout && <layout.Resources side="player" energy={battle.playerEnergy} capacity={battle.turn} cost={previewCost} bankGain={bankGain}
        bank={battle.playerPowerBank} releaseTitle={releaseTitle} releasePreview={releasePreview}
        onRelease={isMainPhase ? releaseBank : undefined} />}
      {/* 玩家主人面板 */}
      {!layout && playerLeader}

      {/* SP 卡区域 */}
      {(battle.playerSpDeck.length > 0 || battle.enemySpDeck.length > 0) && (
        <div className="flex-none flex justify-between items-center text-[8px] sm:text-[10px] text-gray-500 px-1" data-info-row="true">
          <span>{t('battle.sp.player')}:{battle.playerSpDeck.length}</span>
          <span>{t('battle.sp.enemy')}:{battle.enemySpDeck.length}</span>
        </div>
      )}

      {/* 手牌区 */}
      <div className={`shrink-0 flex flex-col ${isBattlePhase && selectedAtkSlot !== null ? 'opacity-60' : ''}`} data-hand-area="true" data-battle-phase={battle.phase} data-first-hand={firstCampaign && battle.turn <= 2 || undefined}>
        {partner.controls}
        {partner.feedback}
        {!layout && stepHint && (!openingHelp || selectedHand) &&
          <p className="opening-help" role="status">{stepHint}</p>}
        {openingHelp && <p className="opening-help" role="status" data-opening-help={battle.turn}>{openingHelp}</p>}
        {bankHelp && <p className="opening-help" role="status" data-bank-help={battle.turn}>{bankHelp}</p>}
        {campaignConfig?.opening && <ExpeditionBrief config={campaignConfig} battle={battle} hand={playerHand.hand} selected={selectedHand}
          endPlayLabel={endPlayLabel} aiming={aiming} hasGuard={hasEnemyGuard} attacker={selectedAttacker}/>}
        <div className="flex flex-wrap items-center gap-1 sm:gap-2 px-1">
          {!layout && <TurnEnergy energy={battle.playerEnergy} capacity={battle.turn} cost={previewCost} bankGain={bankGain}/>}
          <span className="text-[10px] sm:text-xs text-gray-400">{t('battle.hand')}({playerHand.hand.length})</span>
          <span className="text-[10px] sm:text-xs text-gray-600">{t('battle.deckPile')}{playerHand.drawPileCount}</span>
          {isMainPhase && selectedHandIdx !== null && playerHand.hand[selectedHandIdx]?.type === 'event' && (
            <motion.button
              className="px-2 py-0.5 text-[10px] sm:text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg min-h-[28px] [@media(min-height:600px)]:min-h-[44px]"
              whileTap={{ scale: 0.9 }}
              onClick={() => handlePlayCard(-1)}
            >
              {t('battle.useEvent')}
            </motion.button>
          )}
          {!layout && phaseButton}
        </div>
        <div className="flex-1 flex gap-1 sm:gap-2 overflow-x-auto items-center px-1 snap-x">
          {playerHand.hand.map((card, i) => {
            const canAfford = card.cost <= battle.playerEnergy
            const markerOk = card.type === 'event' || canPlayWithMarkers(card, battle.playerDiscard)
            return (
              <div
                key={card.uid}
                data-hand-card="true"
                data-opening-draw={openingDraw === playerHand.hand[i] || undefined}
                data-cq-card="true"
                className={`relative flex-none w-[22%] sm:w-[15%] lg:w-[13%] aspect-[5/7] max-h-[110px] cursor-pointer transition-transform snap-start ${
                  selectedHandIdx === i ? 'scale-105 ring-2 ring-green-400 rounded-lg sm:rounded-xl' : ''
                } ${isMainPhase && canAfford && markerOk ? 'opacity-100' : 'opacity-50'}`}
                onClick={() => {
                  if (!isMainPhase) return showPlayTip(explainTap('hand'))
                  // 提示不可出牌原因
                  if (!markerOk && card.factionRequirement) {
                    const f = FACTIONS[card.factionRequirement.faction]
                    const markers = getFactionMarkers(battle.playerDiscard)
                    const have = markers[card.factionRequirement.faction] || 0
                    showPlayTip(t('battle.lockNeedFaction', { icon: f.icon, need: card.factionRequirement.count, name: localName(f), have }))
                    return
                  }
                  if (!canAfford) {
                    showPlayTip(t('battle.lockNeedEnergy', { cost: card.cost, current: battle.playerEnergy }))
                    return
                  }
                  if (selectedHandIdx === i && card.type === 'event') {
                    // Double-click event card to play it
                    handlePlayCard(-1)
                    return
                  }
                  setRallyChoice(null)
                  setSelectedHandIdx(selectedHandIdx === i ? null : i)
                }}
              >
                {isMainPhase && <button type="button" className="absolute inset-0" data-face-action
                  aria-label={`${t('battle.hand')} · ${cardName(card)} · ${card.cost}`}
                  aria-description={isMainPhase && !canAfford ? t('battle.lockNeedEnergy', { cost: card.cost, current: battle.playerEnergy }) : undefined} aria-pressed={selectedHandIdx === i}/>}
                <BattleCard battleFace={layout && 'hand'} energyGap={isMainPhase ? Math.max(0, card.cost - battle.playerEnergy) : 0} card={card} hp={card.hp} maxHp={card.hp} isPlayer={true} isActive={false} />
                {!layout && isMainPhase && !canAfford && <span className="absolute bottom-0 inset-x-0 bg-gray-900 text-center text-xs text-yellow-200">
                  {t('battle.shortBy', { n: card.cost - battle.playerEnergy })}
                </span>}
                <BattleCardInfo card={card} onInspect={setDetailCard} />
                {card.factionRequirement && !canPlayWithMarkers(card, battle.playerDiscard) && (() => {
                  const f = FACTIONS[card.factionRequirement.faction]
                  const have = getFactionMarkers(battle.playerDiscard)[card.factionRequirement.faction] || 0
                  const need = card.factionRequirement.count
                  return (
                    <div
                      data-faction-lock className="absolute top-0.5 right-0.5 text-[9px] bg-black/70 text-yellow-300 px-1 py-0.5 rounded font-bold whitespace-nowrap z-10"
                      title={t('battle.factionReqTip', { need, name: f?.name, have })}
                    >
                      🔒{f?.icon}{have}/{need}
                    </div>
                  )
                })()}
              </div>
            )
          })}
          {playerHand.hand.length === 0 && (
            <div className="text-gray-600 text-[10px] sm:text-xs py-2">{t('battle.handEmpty')}</div>
          )}
        </div>
      </div>

      {layout && phaseButton && <layout.Actions hint={stepHint}>{phaseButton}</layout.Actions>}
      {/* 底部战斗日志 */}
      {/* 战斗日志（紧凑：只在桌面显示，最多2行） */}
      <div className="flex-none hidden sm:block py-0.5" data-control-bar="true">
        <div ref={logRef} className="bg-gray-800/60 rounded-lg p-1 max-h-10 overflow-y-auto text-[9px] space-y-0.5" data-battle-log="true">
          {battle.battleLog.slice(-3).map((log, i) => (
            <div key={i} className="text-gray-300 truncate">{gameText(log)}</div>
          ))}
        </div>
      </div>

      {/* 问答弹窗 — 用 Portal 避免 z-index 问题 */}
      {/* 问答弹窗 — 用 Portal 避免 z-index 问题。
          ☠️ `battle.currentQuiz` **只暴露本方（player 侧）那道题**（useBattle 的导出处派生、
             useGuestBattle 的适配器同形状）。host 替 guest 出的题在 enemy.quiz 里 ——
             绝不能弹到 host 脸上，否则爸爸屏幕上会出现齐齐的题、他一点就替齐齐答了、
             还把连对数刷到自己头上，而对局阻塞在这个弹窗上。
             同样的过滤在下面的 SP 弹窗上已经写了（`pendingSpSummon?.side === 'player'`）。 */}
      {battle.currentQuiz && createPortal(
        <QuizModal key={battle.currentQuiz.qid} quiz={battle.currentQuiz} onSelect={handleQuizSelect} onAnswer={handleQuizAnswer} />,
        document.body
      )}

      <BattleHintOverlay hint={enemyStep ? null : activeHint} onDismiss={dismissHint} />

      {/* SP 召唤选择弹窗 —— **只为玩家自己弹**。
          ⚠️ `pendingSpSummon` 的形状本来就是 `{ side, candidates }`（useBattle 的注释写着），
             但这里此前**没读 side**。今天无害（引擎的两个写入点都硬编码 side:'player'），
             可一旦引擎能为 enemy 设它，齐齐屏幕上就会弹出一个 z-[160] 全屏选择器、
             让他替 AI 选牌，**而且对局会阻塞在这里等他点**。
             这道过滤必须先于任何引擎改动落地（S6 的顺序）。 */}
      {battle.pendingSpSummon?.side === 'player' && createPortal(
        <motion.div
          className="fixed inset-0 z-[160] flex items-center justify-center bg-black/85"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.div
            className="sp-choice-panel bg-gray-900 rounded-2xl p-3 sm:p-6 mx-2 sm:mx-4 max-w-lg w-[95%] sm:w-full border border-yellow-500/50"
            initial={{ scale: 0.8, y: 40 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: 'spring', damping: 15 }}
          >
            <h2 className="text-xl font-bold text-yellow-400 text-center mb-2">{t('sp.title')}</h2>
            <p className="text-gray-400 text-sm text-center mb-4">
              {t('sp.desc')}
            </p>
            <div className="flex gap-3 justify-center flex-wrap mb-4">
              {battle.pendingSpSummon.candidates.map((sp) => (
                <motion.button type="button" aria-label={cardName(sp)}
                  key={sp.uid || sp.id}
                  className="cursor-pointer"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    battle.confirmSpSummon(sp)
                    playSound('spSummon')
                  }}
                >
                  <BattleCard catalogFace="shelf" card={sp} hp={sp.hp} maxHp={sp.hp} isPlayer={true} isActive={false} />
                </motion.button>
              ))}
            </div>
            <div className="text-center">
              <button
                className="text-xs text-gray-500 hover:text-gray-300"
                onClick={() => battle.cancelSpSummon()}
              >
                {t('sp.skip')}
              </button>
            </div>
          </motion.div>
        </motion.div>,
        document.body
      )}

      {/* 环境事件弹窗 */}
      {env && createPortal(
        <motion.div
          className="fixed inset-0 z-[155] flex items-center justify-center bg-black/80"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.div
            role="dialog" aria-modal="true" aria-labelledby="environment-title"
            className="bg-gray-900 rounded-2xl p-5 mx-4 max-w-sm w-full max-h-[92dvh] flex flex-col border border-amber-500/50"
            initial={{ scale: 0.5, y: 60 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: 'spring', damping: 12 }}
          >
            <div className="min-h-0 overflow-y-auto overscroll-contain mb-4">
              <h2 id="environment-title" className="text-xl font-black text-amber-400 text-center mb-2">
                {env.emoji} {localName(env)}
              </h2>
              {intro.introduceEnvironment && battle.turn === EVENT_INTERVAL &&
                <p className="text-sm text-amber-300 text-center mb-3" data-environment-help>
                  {t('env.intro', { n: EVENT_INTERVAL })}
                </p>}
              <p className="text-sm text-gray-300 text-center mb-3">
                {lang === 'en' && env.descriptionEn || gameText(env.description)}
              </p>
              {attackChanges && (
                <section className="text-sm text-gray-200 mb-3">
                  {attackChanges.length ? (
                    <>
                      <h3 className="font-bold mb-1">{lang === 'en' ? 'Attack changes' : '攻击变化'}</h3>
                      <ul>
                        {attackChanges.map(change => (
                          <li key={change.side + change.slot} className="flex items-center justify-between gap-2 py-1">
                            <span>
                              {lang === 'en'
                                ? `${change.side === 'player' ? 'You' : 'Foe'} #${change.slot + 1}`
                                : `${change.side === 'player' ? '我方' : '对方'}${change.slot + 1}号位`}
                              {' '}{cardName(change)}
                            </span>
                            <strong className="shrink-0 tabular-nums">{change.before} → {change.after}</strong>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <p className="text-center">{lang === 'en' ? 'No attack values will change.' : '这次没有卡牌的攻击会变化。'}</p>
                  )}
                </section>
              )}
              <div className="bg-gray-800/80 rounded-xl p-3 text-xs text-gray-400 leading-relaxed">
                📖 {lang === 'en' && env.scienceNoteEn || env.scienceNote}
              </div>
              {env.duration > 0 && !attackChanges && (
                <p className="text-center text-xs text-amber-500 mt-3">
                  {t('env.duration', { n: env.duration })}
                </p>
              )}
            </div>
            <div className="text-center shrink-0">
              <motion.button
                className="px-6 py-2 min-h-[44px] bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-bold text-sm"
                whileTap={{ scale: 0.95 }}
                onClick={() => battle.dismissEnvEvent()}
              >
                {t('env.confirm')}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>,
        document.body
      )}

      {/* 换卡界面 */}
      {isMulliganPhase && !conundrumPending && !currentDialogues?.length && createPortal(
        <OpeningHand hand={playerHand.hand} deckCount={playerHand.drawPileCount + playerHand.hand.length}
          stageId={!remoteEnemy ? campaignConfig?.stageId : undefined}
          energy={battle.playerEnergy} discard={battle.playerDiscard} selected={mulliganSelected}
          onToggle={toggleMulliganCard} onSkip={() => confirmMulligan(true)} onConfirm={() => confirmMulligan()}/>,
        document.body
      )}

      {/* 胜负结果 */}
      {battle.winner && !showEnding && (() => {
        const stats = battle.latest.battleStats
        const won = battle.winner === 'player'
        const dailyBattle = campaignConfig?.stageId?.startsWith('daily_')
        const campaignWin = won && !!campaignConfig?.stageId && !dailyBattle && !formalOcean
          && !trialHistory && !remoteEnemy && !testArenaConfig
        const Report = campaignWin ? 'details' : 'div'
        const reward = { coins: won ? 100 + stats.quizCorrect * 10 : 40 + stats.quizCorrect * 5 }
        return createPortal(
          <motion.div
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/85"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <motion.div
              className="battle-result text-center max-w-sm mx-4"
              data-campaign-win={campaignWin || undefined}
              initial={{ scale: 0, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', damping: 10 }}
            >
              {/* Title */}
              <motion.div
                className={`text-5xl font-black mb-2 ${won ? 'text-yellow-400' : 'text-red-400'}`}
                animate={won ? { textShadow: ['0 0 20px rgba(255,215,0,0.5)', '0 0 40px rgba(255,215,0,0.8)', '0 0 20px rgba(255,215,0,0.5)'] } : {}}
                transition={won ? { duration: 2, repeat: Infinity } : {}}
              >
                {won ? t('battle.victory') : t('battle.defeat')}
              </motion.div>
              <div className="text-gray-400 text-sm mb-4">
                {enemyStep && enemyStep.phase !== 'aim' && <div className="mb-2">
                  <EnemyAttackText step={{ ...enemyStep, phase: 'result' }}/>
                </div>}
                {(won && campaignConfig?.opening && expeditionVictoryNote(campaignConfig, battle, lang))
                  || t(won ? 'battle.victoryMsg' : firstCampaign ? 'battle.retryTip' : 'battle.defeatMsg')}
              </div>

              {campaignWin && receipt?.stars > 0 &&
                <CampaignReceipt receipt={receipt} onNextStage={onNextStage} lang={lang}/>}
              <Report className="bg-gray-800/80 rounded-xl p-4 mb-4 text-left">
                {campaignWin ? <summary>{lang === 'en' ? 'Battle report' : '战报'}</summary> :
                  <div className="text-xs text-gray-500 mb-2 text-center font-bold">{t('battle.stats')}</div>}
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                  <span className="text-gray-400">{t('battle.stats.damage')}</span>
                  <span className="text-white text-right font-bold">{stats.totalDamage.toLocaleString()}</span>
                  <span className="text-gray-400">{t('battle.stats.kills')}</span>
                  <span className="text-white text-right font-bold">{stats.kills}</span>
                  <span className="text-gray-400">{t('battle.stats.cardsPlayed')}</span>
                  <span className="text-white text-right font-bold">{stats.cardsPlayed}</span>
                  <span className="text-gray-400">{t('battle.stats.quiz')}</span>
                  <span className="text-white text-right font-bold">{stats.quizCorrect}/{stats.quizTotal}</span>
                  {stats.spSummons > 0 && <>
                    <span className="text-gray-400">{t('battle.stats.spSummons')}</span>
                    <span className="text-yellow-400 text-right font-bold">{stats.spSummons}</span>
                  </>}
                  {stats.powerBankMax > 0 && <>
                    <span className="text-gray-400">{t('battle.stats.pbMax')}</span>
                    <span className="text-blue-400 text-right font-bold">{stats.powerBankMax}</span>
                  </>}
                  <span className="text-gray-400">{t('battle.stats.turns')}</span>
                  <span className="text-white text-right font-bold">{battle.turn}</span>
                </div>
              </Report>

              {/* Free battles pay the general coin reward. Campaign and daily rewards have their own settlement. */}
              {!remoteEnemy && !testArenaConfig && !campaignConfig && <motion.div
                className="bg-yellow-900/30 border border-yellow-500/30 rounded-xl px-4 py-2 mb-3"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                <span className="text-yellow-400 text-sm font-bold">{t('battle.reward.coins', { n: reward.coins })}</span>
                {stats.quizCorrect > 0 && (
                  <span className="text-gray-500 text-xs ml-2">{t('battle.reward.quizBonus', { n: stats.quizCorrect * (won ? 10 : 5) })}</span>
                )}
              </motion.div>}

              {won && dailyReward && (
                <p className="text-sm mb-3">{t('battle.dailyRewardClaimed', { n: dailyReward.coins })}</p>
              )}

              {formalOcean && oceanReceipt && <div role="status" data-ocean-receipt className="mb-3 text-sm">
                <p>{lang === 'en' ? 'Stars this battle' : '本局星数'}　{oceanReceipt.stars}/3 ⭐</p>
                <p>{oceanReceipt.coins || oceanReceipt.diamonds
                  ? (lang === 'en' ? 'Added to wallet' : '本次到账') + '　🪙 +' + oceanReceipt.coins +
                    (oceanReceipt.diamonds ? '　💎 +' + oceanReceipt.diamonds : '')
                  : (lang === 'en' ? 'No new reward this battle.' : '本局没有新增奖励。')}</p>
                {oceanReceipt.chapterComplete && <strong>{lang === 'en' ? 'Ocean Abyss complete!' : '海洋深渊全章通关！'}</strong>}
              </div>}
              {awaitingResult && <p role="status">{settlementError
                ? <button onClick={reportBattleEnd}>{lang === 'en' ? 'Save failed · Retry' : '存档失败，点此重试'}</button>
                : (lang === 'en' ? 'Saving result…' : '正在保存战果…')}</p>}

              {/* Buttons */}
              <div className="result-actions flex flex-wrap gap-2 justify-center">
                <FeedbackButton {...reportProps} phase="result" className="px-2 text-sm"/>
                {won && oceanReceipt && onNextStage && <button className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold"
                  onClick={onNextStage}>{lang === 'en' ? 'Next stage →' : '下一关 →'}</button>}
                {!remoteEnemy && <motion.button
                  className="px-5 py-2.5 bg-green-600 hover:bg-green-500 rounded-xl text-white font-bold text-sm"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  disabled={awaitingResult}
                  onClick={handleRestart}
                >
                  {t('battle.rematch')}
                </motion.button>}
                <motion.button
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 rounded-xl text-white font-bold text-sm"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  disabled={awaitingResult}
                  onClick={() => onExit(onBattleEnd ? undefined : getBattleResult(battle))}
                >
                  {trialHistory ? (lang === 'en' ? 'Back to route' : '返回航线') :
                    t(remoteEnemy ? 'battle.backRoom' : dailyBattle ? 'battle.backDaily' :
                      campaignConfig ? 'battle.backCampaign' : 'battle.backMenu')}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>,
          document.body
        )
      })()}

      {/* 闯关对话框 */}
      <AnimatePresence>
        {!conundrumPending && currentDialogues?.length > 0 && (
          <DialogueBox
            dialogues={currentDialogues}
            currentIdx={showEnding ? endingIdx : dialogueIdx}
            ending={showEnding}
            onNext={handleDialogueNext}
            onSkip={handleDialogueSkip}
          />
        )}
      </AnimatePresence>

      <BattleLogPanel
        logs={battle.battleLog}
        open={showBattleLog}
        onClose={() => setShowBattleLog(false)}
      />

      {conundrumPending && (
        <ConundrumModal
          conundrum={conundrumPending}
          lang={lang}
          onComplete={(effect) => {
            setConundrumEffect(effect || {})
            setConundrumPending(null)
          }}
        />
      )}

      {partner.prompt}
      {confirmingSkip && createPortal(
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 p-4">
          <section {...skipDialog} aria-labelledby="pending-card-title" aria-describedby="pending-card-hint"
            className="w-full max-w-sm rounded-2xl bg-gray-800 p-5 text-center text-white shadow-2xl">
            <h2 id="pending-card-title" className="text-lg font-bold">{t(selectedHand ? 'battle.pendingTitle' : 'battle.unplayedTitle')}</h2>
            <p id="pending-card-hint" className="my-4">
              {selectedHand ? <>{cardName(selectedHand)} · {t(selectedHand.type === 'event' ? 'battle.pendingEvent' :
                fullField ? 'battle.pendingFull' : 'battle.pendingUnit')}</> : t('battle.unplayedHint', { energy: battle.playerEnergy })}
            </p>
            <button type="button" className="w-full rounded-xl bg-green-700 p-3 font-bold"
              onClick={() => setPendingSkip(null)}>{t(selectedHand ? 'battle.keepPlaying' : 'battle.pickFromHand')}</button>
            <button type="button" className="mt-2 min-h-[44px] w-full rounded-xl border border-gray-400 p-2"
              onClick={advancePhase}>{selectedHand ? t('battle.skipSelected', { action: endPlayLabel })
                : t(canEnterAttack ? 'battle.skipToAttack' : 'battle.skipToPass')}</button>
          </section>
        </div>, document.body
      )}

      {/* 退出确认弹窗 */}
      {showExitConfirm && createPortal(
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70">
          <div className="bg-gray-800 rounded-2xl p-6 mx-4 max-w-sm w-full text-center shadow-2xl border border-gray-600">
            <p className="text-white text-lg font-bold mb-2">{t('battle.exit.title')}</p>
            {trialHistory && <p className="text-gray-400 text-sm mb-4">
              {lang === 'en' ? 'Return to the route? You can try this dive again.' : '回到航线图后，可以重新试玩这一站。'}
            </p>}
            {campaignConfig && !trialHistory && (
              <p className="text-red-400 text-sm mb-4">{t('battle.exit.campaign')}</p>
            )}
            {!campaignConfig && (
              <p className="text-gray-400 text-sm mb-4">{t('battle.exit.normal')}</p>
            )}
            <div className="flex gap-3 justify-center">
              <button
                className="px-5 py-2.5 bg-gray-600 hover:bg-gray-500 rounded-xl text-white font-bold text-sm min-h-[44px]"
                onClick={() => setShowExitConfirm(false)}
              >
                {t('battle.exit.continue')}
              </button>
              <button
                className="px-5 py-2.5 bg-red-600 hover:bg-red-500 rounded-xl text-white font-bold text-sm min-h-[44px]"
                onClick={async () => {
                  if (savingRef.current) return
                  savingRef.current = true
                  try {
                    await onExit(formalOcean ? getBattleResult(battle) : {
                      won: false, quizCorrect: 0, quizTotal: 0, turnsPlayed: battle.turn,
                      leaderHPPercent: (battle.playerLeaderHp / LEADER_HP) * 100,
                    }, attemptId())
                  } catch {
                    setSettlementError(true)
                  } finally {
                    savingRef.current = false
                  }
                }}
              >
                {settlementError ? (lang === 'en' ? 'Retry saving' : '重新保存战果') : t('battle.exit.confirm')}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 重开确认 —— 同退出确认的形状（按钮 min-h-44，触屏友好） */}
      {showRestartConfirm && createPortal(
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70">
          <div className="bg-gray-800 rounded-2xl p-6 mx-4 max-w-sm w-full text-center shadow-2xl border border-gray-600">
            <p className="text-white text-lg font-bold mb-2">{t('battle.restart.title')}</p>
            <p className="text-gray-400 text-sm mb-4">{t('battle.restart.desc')}</p>
            <div className="flex gap-3 justify-center">
              <button
                className="px-5 py-2.5 bg-gray-600 hover:bg-gray-500 rounded-xl text-white font-bold text-sm min-h-[44px]"
                onClick={() => setShowRestartConfirm(false)}
              >
                {t('battle.restart.cancel')}
              </button>
              <button
                className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 rounded-xl text-white font-bold text-sm min-h-[44px]"
                onClick={() => { setShowRestartConfirm(false); handleRestart() }}
              >
                {t('battle.restart.confirm')}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {detailCard && createPortal(
        <CardDetailModal
          card={detailCard}
          context="battle"
          onClose={() => setDetailCard(null)}
        />,
        document.body
      )}

      {/* 手机**横屏**转竖屏提示（2026-07-25 方向反转，理由见 index.css 的「转屏提示」段）。
          display 由 CSS 控制（这里故意不写 flex）—— 只在 landscape + 矮 + 触屏三条同时满足时才铺开。 */}
      <div className="fixed inset-0 z-[999] bg-gray-900/95 flex-col items-center justify-center gap-4" data-landscape-prompt="true">
        <div className="text-6xl animate-bounce">📱</div>
        <p className="text-white text-lg font-bold">{t('battle.rotatePortrait')}</p>
        <p className="text-gray-400 text-sm">{t('battle.rotatePortraitHint')}</p>
      </div>
    </div>
  )
}
