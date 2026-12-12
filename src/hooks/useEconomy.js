import { useState, useCallback, useEffect, useRef } from 'react'
import { getEvolutionTarget } from '../data/evolutions.js'
import { settleCampaignResult, recoverCampaignResult, recentCards, SSR_PITY } from '../data/oceanCampaignRewards.js'
import { migrateData, withWalletLock } from '../utils/saveManager.js'
import { STARTER_COLLECTION, STARTER_EVENT_CARDS } from '../data/starterPack.js'

const STORAGE_KEY = 'bio-heroes-economy'
const INITIAL_COINS = 3000 // 新玩家初始金币（够30次单抽或3次十连）

const DEFAULT_STATE = {
  saveVersion: 4,
  coins: INITIAL_COINS,     // 新玩家初始金币
  diamonds: 10,             // 钻石（稀有，后期扩展）
  collection: {},           // 拥有的卡牌 { cardId: count }
  fragments: {},             // 碎片 { cardId: count }
  pityCounter: 0,           // SSR 保底计数器
  totalPulls: 0,
  unlockedSPs: [], // 解锁记录用于旧档补齐，实际卡数以 collection 为准。
  unlockedAchievements: [], // 已解锁的主题成就 ID 列表（向后兼容：老存档默认空数组）
  battlesWon: 0,            // 累计胜场（战斗成就用，向后兼容默认 0）
  battlesTotal: 0,          // 累计场次
  quizCorrectTotal: 0,      // 累计答对题数（战斗内，答题成就用）
  quizTotalAnswered: 0,     // 累计答题数（战斗内）
}

function arrayToCollectionMap(ids) {
  const map = {}
  for (const id of ids) map[id] = (map[id] || 0) + 1
  return map
}

function loadEconomy() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      const migrated = migrateData(parsed)
      const st = { ...DEFAULT_STATE, ...(migrated || parsed) }
      // 迁移：历史 campaign 通关解锁的 SP 只写进了 unlockedSPs、未进 collection（旧 bug）→ 回填使其真正可用。
      // 与新战役结算同步写入收藏的逻辑互补。
      st.collection = { ...st.collection }
      for (const id of st.unlockedSPs || []) if (!st.collection[id]) st.collection[id] = 1
      return st
    }
  } catch (e) { /* ignore */ }
  // 全新玩家：给初始卡牌礼包
  return {
    ...DEFAULT_STATE,
    collection: arrayToCollectionMap([...STARTER_COLLECTION, ...STARTER_EVENT_CARDS]),
    isNewPlayer: true, // 标记用于显示欢迎提示
  }
}

function saveEconomy(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

/**
 * useEconomy — 经济系统
 * 管理金币/钻石/卡牌收藏/碎片/保底计数
 */
export function useEconomy() {
  const [state, renderWallet] = useState(() => recoverCampaignResult(loadEconomy(), saveEconomy))
  const stateRef = useRef(state)
  const batching = useRef(false)

  // 状态渲染只读。每次独立操作都从存储重新读取，避免旧标签页把余额写回去。
  const refresh = useCallback(() => {
    if (!batching.current) stateRef.current = recoverCampaignResult(loadEconomy(), saveEconomy)
    return stateRef.current
  }, [])
  // 扣费和获得卡牌等关联操作仅提交一次。回调必须同步，不在写锁中等待界面操作。
  const transaction = useCallback(action => withWalletLock(() => {
    const before = refresh()
    batching.current = true
    try {
      const result = action(before)
      if (before !== stateRef.current) saveEconomy(stateRef.current)
      renderWallet(stateRef.current)
      return result
    } catch (error) {
      stateRef.current = before
      throw error
    } finally {
      batching.current = false
    }
  }), [refresh])

  const updateWallet = useCallback(update => {
    if (typeof update === 'function') {
      if (!batching.current) {
        return transaction(before => { stateRef.current = update(before) })
      }
      stateRef.current = update(stateRef.current)
    } else {
      // 单独调用扣费等同步接口时也立即持久化。正常抽卡、战绩更新走上面的批量提交。
      stateRef.current = update
      if (!batching.current) {
        saveEconomy(update)
        renderWallet(update)
      }
    }
  }, [transaction])

  const settleCampaign = useCallback((stage, result, attempt) => withWalletLock(() => {
    const settled = settleCampaignResult(stage, result, attempt, loadEconomy(), saveEconomy)
    stateRef.current = settled.wallet
    renderWallet(settled.wallet)
    return settled
  }), [])

  useEffect(() => {
    if (localStorage.getItem(STORAGE_KEY) == null) saveEconomy(stateRef.current)
    function sync(event) {
      // 另一页可能正在清理待写入的进度，此处只同步显示，不能抢先回写钱包。
      if (event.key === STORAGE_KEY || event.key == null) renderWallet(loadEconomy())
    }
    window.addEventListener?.('storage', sync)
    return () => window.removeEventListener?.('storage', sync)
  }, [])

  // === 货币操作 ===
  const addCoins = useCallback((amount) => {
    updateWallet(prev => ({ ...prev, coins: prev.coins + amount }))
  }, [updateWallet])

  const spendDiamonds = useCallback((amount) => {
    refresh()
    const prev = stateRef.current
    if ((prev.diamonds || 0) < amount) return false
    const next = { ...prev, diamonds: prev.diamonds - amount }
    stateRef.current = next
    updateWallet(next)
    return true
  }, [refresh, updateWallet])

  const canAffordDiamonds = useCallback((amount) => {
    return (state.diamonds || 0) >= amount
  }, [state.diamonds])

  const addDiamonds = useCallback((amount) => {
    updateWallet(prev => ({ ...prev, diamonds: (prev.diamonds || 0) + amount }))
  }, [updateWallet])

  const spendCoins = useCallback((amount) => {
    refresh()
    const prev = stateRef.current
    if (prev.coins < amount) return false
    const next = { ...prev, coins: prev.coins - amount }
    stateRef.current = next
    updateWallet(next)
    return true
  }, [refresh, updateWallet])

  const canAfford = useCallback((amount) => {
    return state.coins >= amount
  }, [state.coins])

  // === 战斗奖励 ===

  const calculateBattleReward = useCallback((result) => {
    // result: { won, quizCorrect, turnsPlayed }
    let coins = 0
    if (result.won) {
      coins = 100
      // 答题 bonus: 每答对1题 +10 金币
      coins += (result.quizCorrect || 0) * 10
    } else {
      coins = 40
      // 答题 bonus 减半
      coins += (result.quizCorrect || 0) * 5
    }
    return { coins }
  }, [])

  const claimBattleReward = useCallback((reward) => {
    updateWallet(prev => ({
      ...prev,
      coins: prev.coins + reward.coins,
    }))
  }, [updateWallet])

  // === 抽卡 ===

  const SINGLE_COST = 100
  const MULTI_COST = 900  // 十连 = 9 次价格

  // 钻石抽卡定价。全游戏可得 90 钻（开局 10 + 闯关 80）→ 正好 4 次。
  // 节奏：每打通一章都攒得出一次，最后一章还多一次。20 这个数 7 岁也算得清。
  // ⚠️ 改这个数、或改闯关的钻石奖励，守卫 test-diamond-gacha ④ 会重新核对次数是否还在 2~6 次。
  const SP_PULL_COST = 20
  const FRAGMENTS_PER_DUPE = 10
  const MAX_COPIES_PER_CARD = 3  // 与卡组同名上限一致

  /**
   * @param pulledCards 抽到的卡
   * @param opts.advancePity 是否推进/结算**金币池**的保底计数。钻石抽卡必须传 false。
   *
   * ☠️ 为什么必须有这个开关：抽卡池 SP 卡的 `rarity` 字段是 **'SSR'**，
   *    而下面那行 `card.rarity === 'SSR' → newPity = 0` 会把保底**清零**。
   *    钻石抽卡若走默认路径，等于每抽一次就把玩家辛苦攒的金币池保底倒扣光 ——
   *    不是"少加一点"，是负收益。守卫 test-diamond-gacha ③ 钉死。
   */
  const pullCards = useCallback((pulledCards, { advancePity = true } = {}) => {
    // 持有量未达 MAX_COPIES_PER_CARD → 入库 +1; 否则转碎片
    // 使用本次扣费后的钱包计算卡牌、保底和碎片。
    refresh()
    const prev = stateRef.current
    const newCollection = { ...prev.collection }
    const newFragments = { ...prev.fragments }
    let newPity = prev.pityCounter
    const results = []

    for (const card of pulledCards) {
      if (advancePity) newPity++
      const currentCount = newCollection[card.id] || 0

      if (currentCount < MAX_COPIES_PER_CARD) {
        newCollection[card.id] = currentCount + 1
        results.push({
          ...card,
          isNew: currentCount === 0,
          isDupe: false,
          count: currentCount + 1,
          fragments: 0,
        })
      } else {
        const fragCount = card.rarity === 'SSR' ? 50 : card.rarity === 'SR' ? 20 : FRAGMENTS_PER_DUPE
        newFragments[card.id] = (newFragments[card.id] || 0) + fragCount
        results.push({
          ...card,
          isNew: false,
          isDupe: true,
          count: MAX_COPIES_PER_CARD,
          fragments: fragCount,
        })
      }

      if (advancePity && card.rarity === 'SSR') {
        newPity = 0
      }
    }

    const nextState = {
      ...prev,
      collection: newCollection,
      fragments: newFragments,
      pityCounter: newPity,
      totalPulls: prev.totalPulls + pulledCards.length,
      recentCardIds: recentCards(prev.recentCardIds, results.filter(card => !card.isDupe).map(card => card.id)),
    }
    updateWallet(nextState)
    return results
  }, [refresh, updateWallet])

  // === 进化 ===

  /**
   * 检查是否满足进化条件
   * @returns { canEvolve, target, fragmentsHave, fragmentsNeed } | null
   */
  const checkEvolution = useCallback((cardId) => {
    const evo = getEvolutionTarget(cardId)
    if (!evo) return null
    // 必须拥有当前卡
    if (!state.collection[cardId]) return null
    const have = state.fragments[cardId] || 0
    return {
      canEvolve: have >= evo.fragmentCost,
      target: evo,
      fragmentsHave: have,
      fragmentsNeed: evo.fragmentCost,
    }
  }, [state.collection, state.fragments])

  /**
   * 执行进化：消耗碎片，获得新卡（不失去原卡）
   * @returns boolean 是否成功
   */
  const evolveCard = useCallback((cardId) => {
    const evo = getEvolutionTarget(cardId)
    if (!evo) return false

    let success = false
    updateWallet(prev => {
      if (!prev.collection[cardId]) return prev
      const have = prev.fragments[cardId] || 0
      if (have < evo.fragmentCost) return prev

      const newFragments = { ...prev.fragments }
      newFragments[cardId] = have - evo.fragmentCost

      const newCollection = { ...prev.collection }
      if (!newCollection[evo.targetCardId]) {
        newCollection[evo.targetCardId] = 1
      }

      success = true
      return {
        ...prev,
        collection: newCollection,
        recentCardIds: prev.collection[evo.targetCardId] ? prev.recentCardIds : recentCards(prev.recentCardIds, [evo.targetCardId]),
        fragments: newFragments,
      }
    })
    return success
  }, [updateWallet])

  // SSR保底券：下次抽卡必出SSR（设pity到49，下一抽触发硬保底50）
  const useSSRTicket = useCallback(() => {
    updateWallet(prev => ({ ...prev, pityCounter: SSR_PITY - 1 }))
  }, [updateWallet])

  // === 碎片商店 ===
  const FRAGMENT_TO_COIN_RATE = 2  // 1 碎片 = 2 金币

  const sellFragments = useCallback((cardId, count) => {
    updateWallet(prev => {
      const have = prev.fragments[cardId] || 0
      const sellCount = Math.min(have, Math.max(0, Math.floor(count)))
      if (sellCount <= 0) return prev
      const newFragments = { ...prev.fragments }
      const remaining = have - sellCount
      if (remaining > 0) newFragments[cardId] = remaining
      else delete newFragments[cardId]
      return {
        ...prev,
        fragments: newFragments,
        coins: prev.coins + sellCount * FRAGMENT_TO_COIN_RATE,
      }
    })
  }, [updateWallet])

  // 加碎片（每日挑战等奖励用；幂等加法，复刻 pullCards 的 fragments 写法）
  const addFragments = useCallback((cardId, count) => {
    if (!cardId || !count) return
    updateWallet(prev => ({
      ...prev,
      fragments: { ...prev.fragments, [cardId]: (prev.fragments[cardId] || 0) + count },
    }))
  }, [updateWallet])

  // 一键卖出所有"无进化路径"的碎片
  const sellAllUnusedFragments = useCallback(() => {
    updateWallet(prev => {
      const newFragments = { ...prev.fragments }
      let totalCoins = 0
      for (const cardId of Object.keys(prev.fragments)) {
        if (getEvolutionTarget(cardId)) continue  // 有进化路径的保留
        totalCoins += prev.fragments[cardId] * FRAGMENT_TO_COIN_RATE
        delete newFragments[cardId]
      }
      if (totalCoins === 0) return prev
      return {
        ...prev,
        fragments: newFragments,
        coins: prev.coins + totalCoins,
      }
    })
  }, [updateWallet])

  // 清除新玩家标记
  const dismissNewPlayer = useCallback(() => {
    updateWallet(prev => {
      const { isNewPlayer, ...rest } = prev
      return rest
    })
  }, [updateWallet])

  // 标记成就为已解锁（幂等，支持批量）
  const markAchievementsUnlocked = useCallback((achievementIds) => {
    if (!achievementIds || achievementIds.length === 0) return
    updateWallet(prev => {
      const list = prev.unlockedAchievements || []
      const toAdd = achievementIds.filter(id => !list.includes(id))
      if (toAdd.length === 0) return prev
      return { ...prev, unlockedAchievements: [...list, ...toAdd] }
    })
  }, [updateWallet])

  // 累计战斗/答题统计（成就用）— stateRef 模式（同 pullCards）同步累加并返回新快照，
  // 供成就检测立即读取，避免 setState 异步导致读到旧值
  const recordBattleResult = useCallback((battleResult) => {
    refresh()
    const prev = stateRef.current
    const next = {
      ...prev,
      battlesWon: (prev.battlesWon || 0) + (battleResult.won ? 1 : 0),
      battlesTotal: (prev.battlesTotal || 0) + 1,
      quizCorrectTotal: (prev.quizCorrectTotal || 0) + (battleResult.quizCorrect || 0),
      quizTotalAnswered: (prev.quizTotalAnswered || 0) + (battleResult.quizTotal || 0),
    }
    updateWallet(next)
    return {
      battlesWon: next.battlesWon,
      battlesTotal: next.battlesTotal,
      quizCorrectTotal: next.quizCorrectTotal,
      quizTotalAnswered: next.quizTotalAnswered,
    }
  }, [refresh, updateWallet])

  return {
    coins: state.coins,
    diamonds: state.diamonds,
    collection: state.collection,
    fragments: state.fragments,
    pityCounter: state.pityCounter,
    totalPulls: state.totalPulls,
    recentCardIds: Array.isArray(state.recentCardIds) ? state.recentCardIds : [],
    isNewPlayer: !!state.isNewPlayer,
    unlockedSPs: state.unlockedSPs || [],
    unlockedAchievements: state.unlockedAchievements || [],
    battlesWon: state.battlesWon ?? 0,
    battlesTotal: state.battlesTotal ?? 0,
    quizCorrectTotal: state.quizCorrectTotal ?? 0,
    quizTotalAnswered: state.quizTotalAnswered ?? 0,

    addCoins,
    addDiamonds,
    spendDiamonds,
    spendCoins,
    canAfford,
    canAffordDiamonds,
    calculateBattleReward,
    claimBattleReward,
    settleCampaign,
    transaction,
    pullCards,
    checkEvolution,
    evolveCard,
    dismissNewPlayer,
    useSSRTicket,
    sellFragments,
    sellAllUnusedFragments,
    addFragments,
    markAchievementsUnlocked,
    recordBattleResult,

    SINGLE_COST,
    MULTI_COST,
    SP_PULL_COST,
    SSR_PITY,
    MAX_COPIES_PER_CARD,
    FRAGMENT_TO_COIN_RATE,
  }
}
