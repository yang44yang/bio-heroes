import React, { useState, useMemo, useEffect, useLayoutEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { useGacha } from '../hooks/useGacha'
import { initAudio } from '../audio/soundManager'
import { FACTIONS } from '../data/deckRules'
import { TOTAL_DEX_CARDS, ownedDexCount } from '../data/dexSets'
import cardsData from '../data/cards'
import BattleCard from './Card'
import CardDetailModal from './CardDetailModal'
import GachaAnimation from './GachaAnimation'
import CardShowcase from './CardShowcase'
import MilestoneModal, { MILESTONES } from './MilestoneModal'
import GachaQuizModal, { selectQuizForPull } from './GachaQuizModal'
import AchievementModal from './AchievementModal'
import { detectNewlyUnlocked } from '../data/achievements'
import { selectBanner } from '../data/gachaBanners'
import { loadCampaignProgress } from '../data/campaignData'
import './draw-deck.css'
import { useLanguage } from '../i18n/LanguageContext'

const cardById = (id) => cardsData.find(c => c.id === id)
// 图鉴进度条用「全图鉴总数」(TOTAL_DEX_CARDS = 生物+事件+SP)，与 Collection 图鉴同源，两屏总数不再打架。
// 分子 owned 数的是整个 collection（含已拥有的事件/SP 卡），所以分母必须是同一个全集，否则会 owned>分母。

const rarityColors = {
  R: 'text-blue-400',
  SR: 'text-purple-400',
  SSR: 'text-yellow-400',
}

const rarityBg = {
  R: 'border-blue-500/50',
  SR: 'border-purple-500/50 shadow-purple-500/20 shadow-lg',
  SSR: 'border-yellow-400/50 shadow-yellow-400/30 shadow-xl',
}

export default function GachaScreen({ onBack, economy, onGotoDeckBuilder, onGotoDaily, initialResults = [] }) {
  const { t, lang } = useLanguage()
  const en = lang === 'en'
  const { pull, pullSp } = useGacha()
  const [pulling, setPulling] = useState(false)
  const [results, setResults] = useState(initialResults)
  const [detailCard, setDetailCard] = useState(null)
  const [animatingCards, setAnimatingCards] = useState(null)
  const [showcaseCards, setShowcaseCards] = useState(null)
  const [pendingMilestone, setPendingMilestone] = useState(null)
  const [activeMilestone, setActiveMilestone] = useState(null)
  const [activeQuiz, setActiveQuiz] = useState(null)
  const [pendingAchievements, setPendingAchievements] = useState([])
  const [activeAchievement, setActiveAchievement] = useState(null)

  const banner = useMemo(() => {
    const prog = loadCampaignProgress()
    return selectBanner(prog.stageStars || {})
  }, [])
  const featuredCards = useMemo(
    () => (banner.featuredCardIds || []).map(cardById).filter(Boolean),
    [banner]
  )

  const [saveFailed, setSaveFailed] = useState(false)
  async function draw(makeDraw) {
    if (pulling) return
    initAudio()
    setPulling(true)
    setSaveFailed(false)
    try {
      // 锁内重新读取余额、保底和收藏。余额不足时只刷新，不发卡。
      const result = await economy.transaction(makeDraw)
      if (!result) {
        setPulling(false)
        return
      }
      const { beforeCount, enriched } = result
      const afterCount = beforeCount + enriched.filter(c => c.isNew).length
      const crossed = MILESTONES.filter(m => beforeCount < m && afterCount >= m).at(-1)
      setPendingMilestone(crossed || null)
      setResults([])
      setAnimatingCards(enriched)
    } catch {
      setPulling(false)
      setSaveFailed(true)
    }
  }

  const doPull = (count) => {
    const cost = count === 1 ? economy.SINGLE_COST : economy.MULTI_COST
    if (!economy.canAfford(cost)) return
    return draw(wallet => {
      if (!economy.spendCoins(cost)) return null
      const beforeCount = ownedDexCount(wallet.collection)
      const { pulled: newCards } = pull(count, wallet.pityCounter, economy.SSR_PITY)
      return { beforeCount, enriched: economy.pullCards(newCards) }
    })
  }

  const doSpPull = () => {
    if (!economy.canAffordDiamonds(economy.SP_PULL_COST)) return
    return draw(wallet => {
      if (!economy.spendDiamonds(economy.SP_PULL_COST)) return null
      const beforeCount = ownedDexCount(wallet.collection)
      const newCards = pullSp()
      const enriched = economy.pullCards(newCards, { advancePity: false })
      return { beforeCount, enriched }
    })
  }

  const handleAnimationDone = () => {
    const finished = animatingCards || []
    setResults(finished)
    setAnimatingCards(null)
    setPulling(false)
    const newlyUnlocked = detectNewlyUnlocked(economy.collection, economy.unlockedAchievements)
    if (newlyUnlocked.length > 0) {
      setPendingAchievements(newlyUnlocked)
      economy.markAchievementsUnlocked(newlyUnlocked.map(a => a.id))
    }
    const newCards = finished.filter(c => c.isNew)
    if (newCards.length > 0) setShowcaseCards(newCards)
    // 否则等下面的 useEffect 链推进
  }

  // 弹窗排队：showcase(isNew) → milestone → achievements (依次)
  // 用 useEffect 替代直接函数调用，避免 setState 闭包陷阱（pendingAchievements 等读到旧值）
  useEffect(() => {
    if (showcaseCards || activeMilestone || activeAchievement) return // 当前有弹窗，不推进
    if (animatingCards) return // 动画进行中
    if (pendingMilestone) {
      setActiveMilestone(pendingMilestone)
      setPendingMilestone(null)
      return
    }
    if (pendingAchievements.length > 0) {
      setActiveAchievement(pendingAchievements[0])
      setPendingAchievements(prev => prev.slice(1))
    }
  }, [showcaseCards, activeMilestone, activeAchievement, animatingCards, pendingMilestone, pendingAchievements])

  // 等最后一张介绍和所有奖励关掉，再将抽到的牌与组队按钮一起带进视野。
  const summary = useRef(null)
  const showResults = results.length > 0 && !pulling && !showcaseCards && !activeQuiz
    && !pendingMilestone && !activeMilestone && !pendingAchievements.length && !activeAchievement
  useLayoutEffect(() => {
    if (!showResults) return
    summary.current?.focus({ preventScroll: true })
    summary.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [showResults])

  const handleShowcaseDone = () => setShowcaseCards(null)
  const handleMilestoneClose = () => setActiveMilestone(null)
  const handleAchievementClose = () => setActiveAchievement(null)

  const pityDisplay = Math.max(1, economy.SSR_PITY - economy.pityCounter)
  const extras = results.filter(card => card.isDupe)
  const fragmentsEarned = extras.reduce((sum, card) => sum + card.fragments, 0)
  const backButton = (
    <motion.button
      type="button" className="min-h-11 px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm text-gray-300"
      whileTap={{ scale: 0.95 }}
      onClick={onBack}
    >
      {t('gacha.back')}
    </motion.button>
  )

  return (
    <div className="min-h-screen flex flex-col items-center py-6 px-4">
      <div className="w-full max-w-md flex flex-wrap justify-between items-center gap-2 mb-2">
        <h1 className="text-2xl font-black text-yellow-400">{t('gacha.title')}</h1>
        {!showResults && backButton}
      </div>
      <p className="text-gray-300 text-sm text-center max-w-md mb-4">{t('gacha.subtitle')}</p>

      {/* 本期推荐 banner */}
      {banner.id !== 'default' && featuredCards.length > 0 && (
        <motion.div
          className="bg-gradient-to-br from-purple-900/70 to-indigo-900/70 rounded-2xl p-3 mb-4 border border-purple-500/40 max-w-md w-full"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="text-[10px] text-purple-300 mb-1">{t('gacha.featured')}</div>
          <div className="text-base font-bold text-white mb-2">{banner.title}</div>
          <div className="flex gap-2 justify-center mb-2">
            {featuredCards.map(card => (
              <div key={card.id} className="w-[68px] h-[92px]">
                <BattleCard catalogFace="mini" card={card} hp={card.hp || 0} maxHp={card.hp || 1} isPlayer={true} isActive={false} />
              </div>
            ))}
          </div>
          <div className="text-[10px] text-purple-200 text-center">{banner.description}</div>
        </motion.div>
      )}

      {/* Currency display */}
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mb-3 text-sm">
        <span className="text-yellow-400 font-bold">🪙 {economy.coins}</span>
        <span className="text-cyan-400 font-bold">💎 {economy.diamonds}</span>
        <span className="text-gray-600">{t('gacha.pity', { n: pityDisplay })}</span>
      </div>

      {/* 图鉴进度条 */}
      {(() => {
        const owned = ownedDexCount(economy.collection)
        const pct = Math.min(100, (owned / TOTAL_DEX_CARDS) * 100)
        const remaining = Math.max(0, TOTAL_DEX_CARDS - owned)
        return (
          <div className="bg-gray-800/40 rounded-lg p-3 mb-3 max-w-md w-full">
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-gray-300">{t('gacha.dexProgress')}</span>
              <span className="text-cyan-300 font-bold">{owned} / {TOTAL_DEX_CARDS}</span>
            </div>
            <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-cyan-500 to-purple-500"
                /* ☠️ initial={false} 不能省：不写的话 framer 会从元素的**自然宽度**（进度条是 100%）
                   动画到真实值 —— 9/157 的图鉴每次打开都先闪一下满格，孩子会以为"我图鉴满了"。
                   Card.jsx 的血条、Collection 的四条进度条都写了，只有这里漏了。 */
                initial={false}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
            <div className="text-[10px] text-gray-400 mt-1.5 text-center">
              {remaining > 0 ? t('gacha.dexRemaining', { n: remaining }) : t('gacha.dexComplete')}
            </div>
          </div>
        )
      })()}

      {/* 概率公示 */}
      <details className="text-xs text-gray-400 mb-3 max-w-md w-full">
        <summary className="cursor-pointer hover:text-white text-center py-1">{t('gacha.oddsTitle')}</summary>
        <div className="bg-gray-800/50 rounded p-3 mt-2 grid grid-cols-2 gap-1">
          <div>{t('gacha.oddsR')}</div>
          <div>{t('gacha.oddsSR')}</div>
          <div>{t('gacha.oddsSSR')}</div>
          <div className="text-yellow-300">{t('gacha.oddsSP')}</div>
          <div className="col-span-2 text-[10px] text-gray-500 mt-1">{t('gacha.oddsPity', { n: economy.SSR_PITY })}</div>
        </div>
      </details>

      {/* Pull buttons */}
      <div className="flex gap-3 mb-4 w-full max-w-md">
        <motion.button
          className={`flex-1 px-2 py-3 rounded-xl font-bold flex flex-col items-center justify-center ${
            economy.canAfford(economy.SINGLE_COST)
              ? 'bg-blue-600 hover:bg-blue-500 text-white'
              : 'bg-gray-700 text-gray-500 cursor-not-allowed'
          }`}
          whileHover={economy.canAfford(economy.SINGLE_COST) ? { scale: 1.05 } : {}}
          whileTap={economy.canAfford(economy.SINGLE_COST) ? { scale: 0.95 } : {}}
          onClick={() => doPull(1)}
          disabled={pulling || !economy.canAfford(economy.SINGLE_COST)}
        >
          <span className="text-lg">{t('gacha.single')}</span>
          <span className="text-sm">{economy.SINGLE_COST} {en ? 'coins' : '金币'}</span>
        </motion.button>
        <motion.button
          className={`flex-[1.3] px-2 py-3 rounded-xl font-bold flex flex-col items-center justify-center ${
            economy.canAfford(economy.MULTI_COST)
              ? 'bg-purple-600 hover:bg-purple-500 text-white'
              : 'bg-gray-700 text-gray-500 cursor-not-allowed'
          }`}
          whileHover={economy.canAfford(economy.MULTI_COST) ? { scale: 1.05 } : {}}
          whileTap={economy.canAfford(economy.MULTI_COST) ? { scale: 0.95 } : {}}
          onClick={() => doPull(10)}
          disabled={pulling || !economy.canAfford(economy.MULTI_COST)}
        >
          <span className="text-lg">{t('gacha.multi')}</span>
          <span className="text-sm">{economy.MULTI_COST} {en ? 'coins' : '金币'}</span>
          <span className="text-xs">{t('gacha.multiGuarantee')}</span>
        </motion.button>
      </div>

      {saveFailed && <p role="alert">{t('gacha.saveFailed')}</p>}
      {!economy.canAfford(economy.MULTI_COST) && <div className="mb-5 text-center text-sm">
        <p>{[!economy.canAfford(economy.SINGLE_COST) && t('gacha.shortSingle', { n: economy.SINGLE_COST - economy.coins }),
          t('gacha.shortTen', { n: economy.MULTI_COST - economy.coins })].filter(Boolean).join(' · ')}</p>
        {onGotoDaily && <button onClick={onGotoDaily} className="underline py-2">{t('gacha.earnDaily')}</button>}
      </div>}
      {/* 钻石抽卡 —— 另一条经济线，单独一行。
          齐齐反馈过"抽不到 SP"（见 useGacha.js 注释），金币池给的是 2% 基础概率
          ≈ 平均 50 抽才见一张；钻石是那条**确定的**路。 */}
      <div className="mb-6 w-full max-w-md">
        <motion.button
          className={`w-full px-5 py-3 rounded-xl font-bold flex flex-col items-center gap-0.5 ${
            economy.canAffordDiamonds(economy.SP_PULL_COST)
              ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-black shadow-lg shadow-amber-500/25'
              : 'bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-700'
          }`}
          whileHover={economy.canAffordDiamonds(economy.SP_PULL_COST) ? { scale: 1.02 } : {}}
          whileTap={economy.canAffordDiamonds(economy.SP_PULL_COST) ? { scale: 0.97 } : {}}
          onClick={doSpPull}
          disabled={pulling || !economy.canAffordDiamonds(economy.SP_PULL_COST)}
        >
          <span className="text-lg">{t('gacha.spPull')}</span>
          <span className="text-sm">{economy.SP_PULL_COST} {en ? 'diamonds' : '钻石'} · {t('gacha.spPullHint')}</span>
        </motion.button>
        {!economy.canAffordDiamonds(economy.SP_PULL_COST) && (
          <div className="text-[11px] text-gray-500 text-center mt-1.5">
            {t('gacha.spPullLocked', { n: economy.SP_PULL_COST - economy.diamonds })}
          </div>
        )}
      </div>

      {/* Pull results */}
      {showResults && (
        <section className="draw-summary" ref={summary} tabIndex={-1} aria-labelledby="draw-title">
          <header>
            <h2 id="draw-title">{t('gacha.drawResult', { n: results.length })}</h2>
            {onGotoDeckBuilder && <button type="button" className="draw-action" onClick={() => onGotoDeckBuilder(results)}>
              {t('gacha.goToDeck')}
            </button>}
          </header>
          <p>
            <strong className="block">
              {extras.length === 0
                ? (en ? 'Saved to your collection.' : '已自动收进图鉴。')
                : (en
                  ? `You can keep ${economy.MAX_COPIES_PER_CARD} copies of each card. Extra copies earned you ${fragmentsEarned} fragments.`
                  : `同一张卡最多收 ${economy.MAX_COPIES_PER_CARD} 张，多出的 ${extras.length} 张已换成 ${fragmentsEarned} 个碎片。`)}
            </strong>
            {t('gacha.drawGuide')}
          </p>
          <div className="pull-grid flex gap-3 flex-wrap justify-center max-w-2xl"
            data-multi-draw={results.length > 1 || undefined}>
            {results.map((card, i) => (
              <motion.button
                type="button" data-pull-result={card.id}
                key={card.instanceId || `${card.id}_${i}`}
                className={`relative rounded-xl border-2 ${rarityBg[card.rarity] || ''} overflow-hidden cursor-pointer`}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setDetailCard(card)}
              >
                <BattleCard catalogFace="result" card={card} hp={card.hp || 0} maxHp={card.hp || 1} isPlayer={true} isActive={false} />
                {card.isNew ? (
                  <motion.div
                    className="absolute top-0 left-0 bg-gradient-to-r from-green-400 to-emerald-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-br-lg shadow-md"
                    animate={{ scale: [1, 1.12, 1] }}
                    transition={{ duration: 1.4, repeat: Infinity }}
                  >{t('card.new')}</motion.div>
                ) : card.isDupe ? (
                  <div className="absolute top-0 left-0 bg-amber-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-br-lg">{t('gacha.dupeFragments', { n: card.fragments })}</div>
                ) : (
                  <div className="absolute top-0 left-0 bg-blue-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-br-lg">×{card.count}</div>
                )}
                <div className="absolute bottom-0 right-0 left-0 bg-gradient-to-t from-cyan-700/90 to-cyan-700/0 text-cyan-100 text-[10px] font-bold text-center py-1 pointer-events-none">
                  {t('gacha.tapDetail')}
                </div>
              </motion.button>
            ))}
          </div>
        </section>
      )}

      {showResults && <div className="mt-4">{backButton}</div>}

      {animatingCards && (
        <GachaAnimation
          cards={animatingCards}
          onDone={handleAnimationDone}
          paused={!!activeQuiz}
          midpointAt={5}
          onMidpointReached={() => {
            // 仅十连触发：基于已翻出的前 5 张选关联题
            if (animatingCards.length >= 10) {
              const quiz = selectQuizForPull(animatingCards.slice(0, 5))
              if (quiz) setActiveQuiz(quiz)
            }
          }}
        />
      )}
      {activeQuiz && (
        <GachaQuizModal quiz={activeQuiz} onComplete={() => setActiveQuiz(null)} />
      )}
      {showcaseCards && (
        <CardShowcase cards={showcaseCards} onDone={handleShowcaseDone} />
      )}
      {activeMilestone && (
        <MilestoneModal milestone={activeMilestone} onClose={handleMilestoneClose} />
      )}
      {activeAchievement && (
        <AchievementModal achievement={activeAchievement} onClose={handleAchievementClose} />
      )}

      {detailCard && (
        <CardDetailModal
          card={detailCard}
          context="gacha"
          isNew={!!detailCard.isNew}
          ownership={{
            count: economy.collection[detailCard.id] ?? 0,
            fragments: economy.fragments[detailCard.id] ?? 0,
          }}
          onClose={() => setDetailCard(null)}
          badge={
            detailCard.isDupe ? (
              <span className="text-[10px] font-bold bg-amber-600 text-white px-2 py-0.5 rounded-full">{t('gacha.fragments', { n: detailCard.fragments })}</span>
            ) : null
          }
        />
      )}
    </div>
  )
}
