import { useEffect, useRef, useState } from 'react'
import { playSound } from '../audio/soundManager.js'
import { useLatestRef } from './useLatestRef.js'
import { pickAiTarget } from '../engine/aiTarget.js'
import { MAX_FIELD_SLOTS, LEADER_HP } from '../data/deckRules.js'
import { cardHasGuard, attackTargetBlocker } from '../utils/guardSkill.js'
import { canPlayWithMarkers } from '../utils/factionMarkers.js'
import { canAttackFrom } from '../engine/rules.js'
import { createTurnClock, playEnemyAttack } from './aiTurnPlayback.js'
import { eventStep, poisonSteps } from './enemyActions.js'
import { campaignIntro } from '../engine/campaignIntro.js'

// ================================================================
//  敌方 AI 完整回合（出牌 → 攻击 → 结束）
//  按 ai-strategy-spec: 20%犹豫、最多出2张、攻击目标选择
//  决策E4：从 BattleScreen（1861 行 god component）抽出到独立 hook。
//  每个敌方回合只启动一次。退出或切到真人对战时，取消等待中的动作。
// ================================================================
export function useAITurn({ battle, enemyHand, playerHand, campaignConfig, disabled = false, paused = false }) {
  const currentBattle = useLatestRef(battle)
  const clockRef = useRef(null)
  const [step, setStep] = useState(null)
  const [fastTurn, setFastTurn] = useState(null)
  // 中毒在持有者回合结束时结算。对方的毒发随交接一起提交，已是我方下一回合。
  const returning = battle.phase === 'main'
  const playbackTurn = returning ? battle.turn - 1 : battle.turn
  const reserveDue = useRef(null)
  const reserveCard = campaignConfig?.reserveCard
  useEffect(() => {
    if (disabled || !reserveCard || reserveDue.current !== null || battle.enemyLeaderHp <= 0 || battle.enemyLeaderHp >= campaignConfig.leaderHP / 2) return
    reserveDue.current = battle.turn + Number(battle.phase === 'enemyTurn')
    battle.addLog('🌊 对方队长呼叫海龟！下个敌方回合有空位时，它会来守护。')
    battle.setBossMechanicEvents(prev => [...prev, { type: 'BOSS_EVENT', text: '🌊 海龟即将增援', color: 'text-cyan-400' }])
  }, [disabled, reserveCard, battle.enemyLeaderHp, battle.turn, battle.phase])
  const currentEnemyHand = useLatestRef(enemyHand.hand)
  const enemyPile = useLatestRef(enemyHand.drawPileCount)

  useEffect(() => {
    // ★ PvP 第 4c 步：disabled = 对手是远端真人（remoteEnemy）。敌方回合由 usePvpHost 驱动
    //   （guest 的 intent 重放），AI 一步都不能碰 —— 否则 host 会替真人出牌/攻击。
    //   ⚠️ 它的 .catch 兜底会「强行把回合交还玩家」，PvP 里那是静默偷走 guest 的回合 ——
    //   disabled 时整个 effect 不进场，连兜底也不存在。
    const ticks = !disabled && (returning || battle.phase === 'enemyTurn')
      ? poisonSteps(battle.skillEvents, returning ? 'enemy' : 'player', playbackTurn) : []
    if (disabled || (battle.phase !== 'enemyTurn' && !ticks.length)) {
      if (!battle.winner) setStep(null)
      setFastTurn(null)
      return
    }
    const clock = createTurnClock(() => {
      const now = currentBattle.current
      return now.phase === battle.phase && now.turn === battle.turn && !now.winner
        && now.playerLeaderHp > 0 && now.enemyLeaderHp > 0
    })
    clockRef.current = clock
    if (fastTurn === playbackTurn) clock.speedUp()
    const { delay } = clock
    const show = frame => setStep(frame && { ...frame, turn: battle.turn })
    async function explain(action, ms = 1450) {
      show({ ...action, phase: action.kind })
      await delay(ms)
      show(null)
    }
    let handedOff = false
    const handOff = () => {
      if (returning || handedOff || !clock.running()) return
      handedOff = true
      setStep(null)
      try {
        playerHand.draw(1)
      } finally {
        battle.startPlayerTurn()
        playSound('turnStart')
      }
    }

    ;(async () => {
      for (const tick of ticks) await explain(tick)
      // 回合已经交给玩家，只展示刚刚发生的毒发，不再执行任何 AI 行动。
      if (returning) return

      // --- 1. 敌方抽牌 ---
      await delay(300)
      const drawn = enemyHand.draw(1)
      if (drawn.length > 0) battle.addLog(`🔴 敌方抽了 1 张牌（手牌 ${enemyHand.hand.length + 1}）`)

      // --- 2. 刷新能量 ---
      // ⚠️ beginEnemyTurn 的返回值仍然要（它把 ENERGY_BOOST 折进 gain 并 dispatch），
      //    但**不再拿它维护一个局部 remainEnergy**（S4）：那是 AI 能量的第二真相源，
      //    且已经在漂移 —— aiPlayEventCard 的 spend_all_energy 把引擎 energy 清零却
      //    不动 remainEnergy。gate 真查能量之后，第二真相源 = AI 静默少出牌。
      //    改为每次现读 `battle.latest.enemyEnergy`（getter 直读 battleStateRef）。
      //    时序安全：本 IIFE 每个决策点之前都有 await（delay 100/600/500），
      //    React 已提交 → ref 是新鲜的。
      battle.beginEnemyTurn()
      let reservePlaced = false
      if (reserveCard && reserveDue.current !== null && battle.turn >= reserveDue.current) {
        const slot = battle.latest.enemyField.findIndex(c => !c || c.currentHp <= 0)
        if (slot >= 0) {
          reserveDue.current = Infinity
          battle.preplaceCard('enemy', reserveCard, slot, { fatigued: true, triggerOnPlay: false })
          reservePlaced = true
          battle.addLog('🌊 海龟增援到场，正在守护敌方队伍。')
          await explain({ kind: 'play', side: 'enemy', slots: [slot], card: reserveCard }, 1050)
        }
      }
      const holdGuards = battle.holdEnemyGuards()

      // AI 强度参数（0.0-1.0，越高越聪明）
      const aiStr = campaignConfig?.aiStrength ?? 0.5
      // Sprint 28: AI 行为倾向（aggressive/balanced/defensive）
      // 教学关（无 campaignConfig）默认 defensive，避免冲脸打扰教学
      const aiPersonality = campaignConfig?.aiPersonality || (campaignConfig ? 'balanced' : 'defensive')

      // --- 3. AI 出牌阶段 ---
      const MAX_CARDS_PER_TURN = 2
      let cardsPlayed = 0

      // 需要读取最新手牌（draw 后 state 可能还没更新，用 setTimeout 等一帧）
      await delay(100)

      // --- AI Power Bank 打破决策 ---
      const { bank } = campaignIntro(campaignConfig?.stageId)
      const aiPB = battle.latest.enemyPowerBank
      if (bank && aiPB.intact && aiPB.stored > 0) {
        const aiHand = currentEnemyHand.current
        const highCostCards = aiHand.filter(c => c.cost >= 4)
        const aiLeaderHP = battle.latest.enemyLeaderHp
        const totalWithBank = battle.latest.enemyEnergy + aiPB.stored

        let shouldBreak = false
        // 条件1：血量低于 30% 且有高费卡能出
        if (aiLeaderHP < 9000 && highCostCards.length >= 1 && totalWithBank >= highCostCards[0].cost) {
          shouldBreak = true
        }
        // 条件2：Power Bank >= 15 且手牌有2+张高费卡
        if (aiPB.stored >= 15 && highCostCards.length >= 2) {
          shouldBreak = true
        }
        // 条件3：Power Bank >= 25 直接打破
        if (aiPB.stored >= 25) shouldBreak = true

        if (shouldBreak) {
          const released = battle.breakPowerBank('enemy')
          battle.addLog(`🔴 💥 敌方打破蓄能槽！释放 ${released} 能量！`)
          playSound('bankBreak')
          await explain({ kind: 'bank', amount: released }, 1000)
        }
      }

      // --- AI 攒能量策略 ---
      let aiShouldSave = false
      const aiPBNow = battle.latest.enemyPowerBank
      if (bank && aiPBNow.intact) {
        const aiFieldNow = battle.latest.enemyField
        const aliveOnField = aiFieldNow.filter(c => c && c.currentHp > 0).length
        if (aliveOnField >= 2 && aiPBNow.stored < 20 && Math.random() < 0.40) {
          aiShouldSave = true
        }
      }

      // --- AI: 先出事件卡，再出生物卡 ---
      for (let attempt = 0; attempt < 4; attempt++) {
        const aiHand = currentEnemyHand.current
        if (aiHand.length === 0) break

        // Try event cards first (buff/heal when field has cards, damage when enemy has cards)
        const eventCards = aiHand.filter(c => c.type === 'event' && c.cost <= battle.latest.enemyEnergy)
        const openingId = cardsPlayed === 0 && campaignConfig?.enemyOpeningIds?.[battle.turn - 1]
        const openingPlay = openingId || (campaignConfig?.opening?.enemyEnergy && battle.turn === 1 && cardsPlayed === 0)
        if (!openingPlay && eventCards.length > 0 && attempt < 2) {
          // Pick best event card based on situation
          const aiField = battle.latest.enemyField
          const aliveCount = aiField.filter(c => c && c.currentHp > 0).length
          let chosenEvent = null

          // Prefer SP-summoning events if SP deck has cards
          const spEvents = eventCards.filter(c => c.spSummonRule && battle.latest.enemySpDeck.length > 0)
          if (spEvents.length > 0 && aliveCount >= 1) {
            chosenEvent = spEvents[0]
          } else if (aliveCount >= 1) {
            // Use buff/heal events when we have field presence
            const utilityEvents = eventCards.filter(c => ['buff', 'heal', 'energy'].includes(c.effectType))
            if (utilityEvents.length > 0) chosenEvent = utilityEvents[0]
          }
          if (!chosenEvent && eventCards.length > 0 && Math.random() > 0.5) {
            chosenEvent = eventCards[0]
          }

          if (chosenEvent) {
            const before = currentBattle.current.battleState
            const pileBefore = enemyPile.current
            // ★ S6：走统一的 playEventCard（gate 会真的查 activeSide/phase/能量）。
            //   ⚠️ playCard 必须在 r.ok 之后 —— 同 S4 的手牌蒸发问题。
            const r = battle.playEventCard(chosenEvent, {
              drawCards: (n) => enemyHand.draw(n),
              addToHand: card => enemyHand.addToHand([card]),
            }, 'enemy')
            if (!r.ok) {
              battle.addLog(`🔴 ${chosenEvent.name} 无法打出：${r.msg}`)
              break
            }
            enemyHand.playCard(chosenEvent.uid)
            cardsPlayed++
            playSound('cardPlay')
            // Allow React to commit the action and any deaths. Read the real
            // changes, including armor, caps, and an empty draw pile.
            await delay(100)
            const drawn = pileBefore - enemyPile.current
            await explain(eventStep(chosenEvent, r.effect, before, currentBattle.current.battleState, drawn), 1800)
            if (r.effect.summon) {
              const { card, slot } = r.effect.summon
              await explain({ kind: 'play', side: 'enemy', slots: [slot], card }, 1050)
            }
            continue
          }
        }

        // Character cards
        const aiField = battle.latest.enemyField
        const emptySlots = aiField.map((c, i) => (!c || c.currentHp <= 0) ? i : -1).filter(i => i >= 0)
        if (emptySlots.length === 0) break

        const playable = aiHand
          .filter(c => !(holdGuards && cardHasGuard(c)) && c.type !== 'event' && c.cost <= battle.latest.enemyEnergy && canPlayWithMarkers(c, battle.latest.enemyDiscard))
          .sort((a, b) => (b.atk + b.hp) - (a.atk + a.hp))

        if (playable.length === 0) break

        // 犹豫概率受 aiStrength 影响：强 AI 犹豫更少
        const hesitateChance = Math.max(0.05, 0.30 - aiStr * 0.25)
        if (!openingPlay && (Math.random() < hesitateChance || (aiShouldSave && cardsPlayed >= 1))) {
          battle.addLog('🔴 敌方犹豫了一下...')
          break
        }

        // 选卡逻辑（aiStrength 影响：高强度选最优，低强度有概率选随机）
        let chosen
        const aliveCount = aiField.filter(c => c && c.currentHp > 0).length

        if (openingId) {
          chosen = playable.find(c => c.id === openingId) ?? playable[0]
        } else if (aliveCount === 0) {
          chosen = playable.reduce((min, c) => c.cost < min.cost ? c : min, playable[0])
        } else if (Math.random() < aiStr) {
          // 最优选择：ATK+HP 最高的卡（playable 已按此排序）
          chosen = playable[0]
        } else {
          // 随机选择
          chosen = playable[Math.floor(Math.random() * playable.length)]
        }

        const slotIdx = emptySlots[0]
        // ★ S4：走统一的 playToField（gate 会真的查能量/阵营需求/槽位）。
        //   ⚠️ playCard 必须在 r.ok **之后** —— 旧写法无条件调它，一旦出牌能被拒，
        //     那张卡就从手牌消失、从未上场、也不进弃牌堆：AI 凭空少一张牌，没人看得出来。
        const r = battle.playToField(chosen, slotIdx, 'enemy')
        if (!r.ok) {
          // 出牌被拒 = AI 的决策与引擎规则不一致 → 记日志（不静默）并停止本回合出牌，
          // 避免拿同一张卡在循环里反复撞墙。
          battle.addLog(`🔴 ${chosen.name} 无法打出：${r.msg}`)
          break
        }
        enemyHand.playCard(chosen.uid)
        cardsPlayed++
        playSound('cardPlay')

        await explain({ kind: 'play', side: 'enemy', slots: [slotIdx], card: chosen }, 1050)
      }

      // --- 4. AI 攻击阶段 ---
      if (!cardsPlayed && !reservePlaced) await explain({ kind: 'pass' }, 1100)
      // ★ S3：把敌方的相位真正推进到 battle（enemy.phase: 'main' → 'battle'）。
      //   此前敌方**根本没有 main→battle 转移** —— 唯一的 PHASE_SET 'battle' 在
      //   endMainPhase 里且是玩家专用的。这正是 aiPlayToField/aiAttack 一道 gate 都没有的
      //   根因：不存在一个「敌方的 main」可查，gate **不可表达**。
      //   顺序铁律：S3 只驱动状态、**不设 gate**；S4/S5 才让 gate 读它。反了 → AI 静默变哑。
      //   （日志「🔴 --- 敌方攻击 ---」已并入 endMainPhase，故此处不再单独 addLog。）
      battle.endMainPhase('enemy')
      await delay(100)

      for (let atkSlot = 0; atkSlot < MAX_FIELD_SLOTS; atkSlot++) {
        // 每次循环都读 ref 拿最新状态
        const eFieldNow = battle.latest.enemyField
        const pFieldNow = battle.latest.playerField
        const atkCard = eFieldNow[atkSlot]
        if (!atkCard || atkCard.currentHp <= 0) continue
        const state = currentBattle.current.battleState
        const gate = canAttackFrom(state, 'enemy', atkSlot, {
          summonedThisTurn: state.enemy.summoned,
          attackedThisTurn: state.enemy.attacked,
        })
        // 混乱重定向在引擎中先于疲劳判定。不能在预告阶段掷骰或选出友方目标。
        const confused = atkCard.statuses?.some(s => s.type === 'confused')
          && eFieldNow.some(c => c && c.currentHp > 0 && c.uid !== atkCard.uid)
        if (!gate.ok && !(confused && gate.reason === 'fatigue')) continue

        // 选靶（纯函数 pickAiTarget，可单测；T1 守护/T2 空场直攻/T3 概率直攻/T4 最优/T5 随机，默认 rng=Math.random 行为不变）
        const squidCanStrikeLeader = reserveCard && atkCard.id === 'giant_squid' && atkCard.currentHp > atkCard.maxHp / 2 && !attackTargetBlocker(pFieldNow, atkCard, -1)
        const defSlot = squidCanStrikeLeader ? -1 : pickAiTarget({
          atkCard,
          playerField: pFieldNow,
          aiPersonality,
          aiStrength: aiStr,
          leaderHp: (battle.latest.playerLeaderHp ?? battle.playerLeaderHp ?? LEADER_HP) + (battle.latest.playerLeaderShield ?? 0),
        })

        const result = await playEnemyAttack({
          clock, playSound,
          aim: {
            from: atkSlot, attacker: atkCard, to: defSlot, defender: pFieldNow[defSlot],
            confused, allies: eFieldNow,
          },
          attack: () => battle.attack(atkSlot, defSlot, {}, 'enemy'),
          show,
        })
        if (result?.gameOver || !clock.running()) return
      }

      // --- 5. 结束敌方回合 → 玩家新回合 ---
      await delay(500)
      handOff()
    })()
      .catch((err) => {
        if (err === clock.stopped || !clock.running()) return
        console.error('[useAITurn] 敌方回合异常，尝试交还玩家：', err)
        try {
          battle.addLog('⚠️ 敌方回合出错，已跳过并交还给你')
          handOff()
        } catch (recoverErr) {
          console.error('[useAITurn] 兜底交还回合也失败：', recoverErr)
        }
      })
    return () => {
      clock.cancel()
      clockRef.current = null
    }
  }, [battle.phase, battle.turn, disabled])

  // Resume the same pending action after a dialog. Never restart a turn mid-attack.
  useEffect(() => {
    clockRef.current?.pause(paused)
  }, [paused, battle.phase, battle.turn, disabled])

  return {
    step: !disabled && step?.turn === battle.turn &&
      (battle.phase === 'enemyTurn' || battle.winner || (returning && step.kind === 'poison')) ? step : null,
    fast: fastTurn === playbackTurn,
    speedUp: () => {
      clockRef.current?.speedUp()
      setFastTurn(playbackTurn)
    },
  }
}
