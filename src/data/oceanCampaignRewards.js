import { campaignData, calculateStars, getTotalStars, loadCampaignProgress, saveCampaignProgress } from './campaignData.js'
import { BATTLE_ACHIEVEMENTS, QUIZ_ACHIEVEMENTS, detectNewlyUnlockedFrom } from './achievements.js'

export const SSR_PITY = 50

export function recentCards(previous, gained) {
  return [...new Set([...gained].reverse().concat(Array.isArray(previous) ? previous : []))].slice(0, 3)
}

export function unlockCampaignSP(wallet, spId) {
  if (!spId || wallet.unlockedSPs?.includes(spId)) return wallet
  return {
    ...wallet,
    unlockedSPs: [...(wallet.unlockedSPs || []), spId],
    recentCardIds: wallet.collection?.[spId] ? wallet.recentCardIds : recentCards(wallet.recentCardIds, [spId]),
    collection: { ...wallet.collection, [spId]: wallet.collection?.[spId] || 1 },
  }
}

const achievements = [...BATTLE_ACHIEVEMENTS, ...QUIZ_ACHIEVEMENTS]

// The wallet write includes its corresponding progress update. On interruption,
// restore the stars and flags from that update without adding currency again.
// 保留第五章已发布的存档字段名，以便恢复更新前中断的战果。
export function recoverCampaignResult(wallet, writeWallet) {
  const pending = wallet.pendingOceanResult
  if (!pending) return wallet
  const progress = loadCampaignProgress()
  progress.stageStars[pending.id] = Math.max(progress.stageStars[pending.id] || 0, pending.stars)
  for (const key of pending.claims) progress.claimedRewards[key] = true
  progress.homeResume = { id: pending.id, finished: pending.stars > 0 }
  saveCampaignProgress(progress)
  const { pendingOceanResult, ...settled } = wallet
  writeWallet(settled)
  return settled
}

export function settleCampaignResult(stage, result, attempt, wallet, writeWallet) {
  wallet = recoverCampaignResult(wallet, writeWallet)
  if (!attempt) throw new Error('Missing battle attempt')
  if (wallet.lastOceanBattle?.attempt === attempt) {
    return { wallet, receipt: wallet.lastOceanBattle.receipt, unlocked: [] }
  }
  const progress = loadCampaignProgress()
  const stars = calculateStars({ won: result.won, leaderHPPercent: result.leaderHPPercent, turnCount: result.turnsPlayed })
  progress.stageStars[stage.id] = Math.max(progress.stageStars[stage.id] || 0, stars)
  const receipt = { stars, coins: 0, diamonds: 0, chapterComplete: false }
  const claims = []
  const awards = [] // Display only. Keep the saved receipt and recovery flags unchanged.
  let ssrTicket = false
  function grant(key, kind, reward = {}) {
    if (progress.claimedRewards[key]) return
    claims.push(key)
    if (reward.coins || reward.diamonds || reward.title) awards.push({ kind, ...reward })
    receipt.coins += reward.coins || 0
    receipt.diamonds += reward.diamonds || 0
    if (reward.ssrTicket) ssrTicket = true
  }
  if (stars) {
    grant(stage.id + '_first', 'first', stage.rewards.firstClear)
    if (stars === 3) grant(stage.id + '_three', 'three', stage.rewards.threeStars)
    if (stage.type === 'boss') {
      const chapter = campaignData.chapters.find(ch => ch.stages.some(item => item.id === stage.id))
      const key = chapter.id + '_complete'
      receipt.chapterComplete = !progress.claimedRewards[key]
      if (receipt.chapterComplete && chapter.completionReward) receipt.chapterReward = chapter.completionReward
      grant(key, 'chapter', chapter.completionReward)
    }
    const total = getTotalStars(progress)
    if (total >= 30) grant('star_milestone_30', 'stars30', { coins: 500 })
    if (total >= 45) grant('star_milestone_45', 'stars45', { coins: 1000 })
  }
  const stats = {
    battlesTotal: (wallet.battlesTotal || 0) + 1,
    battlesWon: (wallet.battlesWon || 0) + Number(result.won),
    quizCorrectTotal: (wallet.quizCorrectTotal || 0) + (result.quizCorrect || 0),
    quizTotalAnswered: (wallet.quizTotalAnswered || 0) + (result.quizTotal || 0),
  }
  const already = wallet.unlockedAchievements || []
  const unlocked = detectNewlyUnlockedFrom(achievements, { stats, stageStars: progress.stageStars, battleResult: result }, already)
  const withSp = stars ? unlockCampaignSP(wallet, stage.unlockSpId) : wallet
  const unlockedSp = withSp !== wallet ? stage.unlockSpId : null
  const next = {
    ...withSp, ...stats,
    coins: wallet.coins + receipt.coins,
    diamonds: wallet.diamonds + receipt.diamonds,
    ...(ssrTicket ? { pityCounter: SSR_PITY - 1 } : {}),
    unlockedAchievements: [...already, ...unlocked.map(a => a.id)],
    lastOceanBattle: { attempt, receipt },
    pendingOceanResult: { id: stage.id, stars, claims },
  }
  writeWallet(next)
  return { wallet: recoverCampaignResult(next, writeWallet), receipt, awards, unlocked, unlockedSp }
}
