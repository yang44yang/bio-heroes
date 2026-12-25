import React, { useState, useCallback, useEffect, useRef } from 'react'
import { useAppearance } from '../appearance/Appearance'
import CardPortrait from '../appearance/CardPortrait'
import { cavityOpening } from '../data/campaignEnemies.js'
import { ALL_DEX_CARDS } from '../data/dexSets'

import { motion, AnimatePresence } from 'framer-motion'
import {
  campaignData, loadCampaignProgress, saveCampaignProgress,
  missingPrerequisites, nextStageFor, isStageUnlocked, isChapterComplete, getTotalStars, getMaxStars,
  calculateStars,
} from '../data/campaignData'
import { withTutorialStars } from '../data/homeJourney'
import { loadTutorialProgress } from '../data/tutorialData'
import { hasStarterTeam } from '../utils/starterDeck.js'
import { loadDecks } from '../utils/decks'
import { FACTIONS } from '../data/deckRules'
import DialogueBox from './DialogueBox'
import { useLanguage } from '../i18n/LanguageContext'

/**
 * CampaignScreen — 闯关战役
 *
 * Props:
 *   onBack: () => void
 *   onStartBattle: (stageConfig) => void  — 启动战斗，传递关卡配置
 *   onStartTutorial: (tutorialLevel) => void — 启动教学关卡
 *   economy: useEconomy()
 */
export default function CampaignScreen({ initialStageId, activeChapter, onChapterChange, onBack, onOpenOcean, onStartBattle, onStartTutorial, economy }) {
  const { t, lang, cardName } = useLanguage()
  const { theme } = useAppearance()
  const [progress, setProgress] = useState(() => withTutorialStars(loadCampaignProgress(), loadTutorialProgress()))
  const chapter = campaignData.chapters[activeChapter]
  const [selectedStage, setSelectedStage] = useState(() => {
    const stage = chapter.stages.find(s => s.id === initialStageId)
    if (!stage) return null
    return isStageUnlocked(stage.id, progress) ? { ...stage, chapter } : null
  })
  const [lockedTarget, setLockedTarget] = useState(null)
  const lockedHint = useRef(null)
  useEffect(() => { if (lockedTarget) lockedHint.current?.focus() }, [lockedTarget])
  const stageName = stage => lang === 'en' ? (stage.nameEn || stage.name) : stage.name
  const next = lockedTarget && nextStageFor(lockedTarget.stage, lockedTarget.chapter, progress)
  const panorama = theme.chapterArt?.[chapter.id]
  const opponents = new Set([selectedStage?.enemyConfig?.bossPreplaced, ...(selectedStage?.enemyConfig?.deck || [])].filter(Boolean))
  const encounterCards = [...opponents].slice(0, 3)
    .map(id => cavityOpening.find(card => card.id === id) ?? ALL_DEX_CARDS.find(card => card.id === id))
    .filter(Boolean)

  const totalStars = getTotalStars(progress)
  const maxStars = getMaxStars()

  // 星数里程碑
  const nextMilestone = totalStars < 30 ? { target: 30, reward: t('campaign.reward500') }
    : totalStars < 45 ? { target: 45, reward: t('campaign.reward1000') }
    : null
  const hasScientistTitle = progress.claimedRewards?.ch4_complete

  // 进入页面时检查里程碑奖励（补发机制）
  useEffect(() => {
    const saved = loadCampaignProgress()
    const prog = withTutorialStars(saved, loadTutorialProgress())
    let changed = prog !== saved
    const stars = getTotalStars(prog)
    if (stars >= 30 && !prog.claimedRewards?.star_milestone_30) {
      prog.claimedRewards = prog.claimedRewards || {}
      prog.claimedRewards.star_milestone_30 = true
      economy?.addCoins?.(500)
      changed = true
    }
    if (stars >= 45 && !prog.claimedRewards?.star_milestone_45) {
      prog.claimedRewards = prog.claimedRewards || {}
      prog.claimedRewards.star_milestone_45 = true
      economy?.addCoins?.(1000)
      changed = true
    }
    if (changed) {
      saveCampaignProgress(prog)
      setProgress(prog)
    }
  }, [])

  const handleStageClick = useCallback((stage, chapter) => {
    if (!isStageUnlocked(stage.id, progress)) return
    setSelectedStage({ ...stage, chapter })
  }, [progress])

  const handleStartStage = useCallback((stage) => {
    if (stage.type === 'tutorial') {
      onStartTutorial(stage.tutorialLevel)
    } else {
      onStartBattle({
        stageId: stage.id,
        stageName: stageName(stage),
        stageType: stage.type,
        enemyConfig: stage.enemyConfig,
        playerConfig: stage.playerConfig,
        dialogue: stage.dialogue,
        rewards: stage.rewards,
        starConditions: stage.starConditions,
        conundrum: stage.conundrum,  // Sprint 30b: 关卡前置两难
      })
    }
    setSelectedStage(null)
  }, [onStartBattle, onStartTutorial, lang])

  return (
    <div className="campaign-atlas min-h-screen bg-gray-900 flex flex-col">
      {/* 顶部标题栏 */}
      <div className="px-4 py-3 flex items-center justify-between border-b border-gray-800">
        <button
          className="text-gray-400 text-sm hover:text-white"
          onClick={onBack}
        >
          {t('campaign.back')}
        </button>
        <h1 className="text-lg font-black">
          {t('campaign.title')}{hasScientistTitle ? ' 🔬' : ''}
        </h1>
        <div className="text-right">
          <div className="text-sm text-yellow-400 font-bold">⭐ {totalStars}/{maxStars}</div>
          {nextMilestone && (
            <div className="text-[10px] text-gray-500">
              {t('campaign.nextReward', { target: nextMilestone.target, reward: nextMilestone.reward })}
            </div>
          )}
        </div>
      </div>

      {/* 章节 Tab */}
      <div className="flex border-b border-gray-800 overflow-x-auto">
        {campaignData.chapters.map((ch, idx) => {
          const chComplete = isChapterComplete(ch.id, progress)
          // 章节 tab 解锁 = 该章节第一关可解锁（统一用 isStageUnlocked）
          // 修复：原本要求"前章 every stage starred"，但 Sprint 19/30b 插新关后老玩家"无法补打"→后章永远锁
          // 用 first-stage unlock 检查，自然兼容老存档（前章 BOSS 有星即放行）
          const firstStage = ch.stages[0]
          const chUnlocked = ch.unlockCondition === null || (firstStage && isStageUnlocked(firstStage.id, progress))

          return (
            <button
              key={ch.id}
              data-chapter-id={ch.id}
              aria-pressed={activeChapter === idx}
              className={`flex-1 min-w-0 py-2 px-1 text-center text-xs font-bold transition-all border-b-2 ${
                activeChapter === idx
                  ? 'border-yellow-500 text-yellow-400'
                  : chUnlocked
                  ? 'border-transparent text-gray-400 hover:text-gray-200'
                  : 'border-transparent text-gray-400'
              }`}
              onClick={() => { if (chUnlocked) { setLockedTarget(null); onChapterChange(idx) } else setLockedTarget({ stage: firstStage, chapter: ch }) }}
            >
              <div className="text-base">{chUnlocked ? ch.icon : '🔒'}</div>
              <div className="truncate">{lang === 'en' ? (ch.nameEn || ch.name) : ch.name}</div>
              {chComplete && <div className="text-green-500 text-[10px]">✅</div>}
            </button>
          )
        })}
      </div>

      {next && <div ref={lockedHint} tabIndex={-1} role="status" className="px-4 py-3 text-sm">
        <p>{t('campaign.prerequisite', { name: missingPrerequisites(lockedTarget.stage, lockedTarget.chapter, progress).map(stageName).join('、') })}</p>
        <button className="underline py-2" onClick={() => {
          setLockedTarget(null); onChapterChange(campaignData.chapters.indexOf(next.chapter)); handleStageClick(next.stage, next.chapter)
        }}>{t('campaign.goStage', { name: stageName(next.stage) })}</button>
      </div>}
      {/* 章节描述 */}
      <div className="chapter-intro px-4 py-2 text-center">
        {panorama && <img className="chapter-panorama" src={panorama} alt="" />}
        <p className="text-gray-500 text-xs">{lang === 'en' ? (chapter.descriptionEn || chapter.description) : chapter.description}</p>
      </div>

      {/* 关卡列表 */}
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <div className="space-y-2">
          {(() => {
            const basicStages = chapter.stages.filter(s => s.category === 'basic')
            const advancedStages = chapter.stages.filter(s => s.category === 'advanced')
            const regularStages = chapter.stages.filter(s => !s.category)

            // 显示编号只对"普通可编号关卡"计数（排除 boss / tutorial），
            // 这样无论 BOSS 在哪、教学关混合多少，普通关都从 1 连续编号
            const numberedStages = chapter.stages.filter(s => s.type !== 'boss' && s.type !== 'tutorial')
            const stageNumber = (stage) => numberedStages.indexOf(stage) + 1

            const renderStage = (stage, idx) => {
              const unlocked = isStageUnlocked(stage.id, progress)
              const stars = progress.stageStars[stage.id] || 0
              const isBoss = stage.type === 'boss'
              const isTutorial = stage.type === 'tutorial'
              const isAdvanced = stage.category === 'advanced'

              return (
                <motion.button
                  key={stage.id}
                  data-stage-id={stage.id}
                  className={`w-full py-3 px-4 rounded-xl text-left flex items-center gap-3 border transition-all ${
                    !unlocked
                      ? 'bg-gray-900 border-gray-800 text-gray-400'
                      : isBoss
                      ? 'bg-red-950/40 border-red-800/60 hover:border-red-500 text-white'
                      : isAdvanced
                      ? 'bg-purple-950/40 border-purple-800/40 hover:border-purple-500 text-white'
                      : 'bg-gray-800/80 border-gray-700 hover:border-yellow-600 text-white'
                  }`}
                  whileHover={unlocked ? { scale: 1.01 } : {}}
                  whileTap={unlocked ? { scale: 0.99 } : {}}
                  onClick={() => {
                    if (unlocked) { setLockedTarget(null); handleStageClick(stage, chapter) }
                    else setLockedTarget({ stage, chapter })
                  }}
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg font-black ${
                    !unlocked ? 'bg-gray-800 text-gray-600' :
                    isBoss ? 'bg-red-800 text-red-200' :
                    isAdvanced ? 'bg-purple-800 text-purple-200' :
                    isTutorial ? 'bg-yellow-800 text-yellow-200' :
                    'bg-gray-700 text-gray-200'
                  }`}>
                    {!unlocked ? '🔒' : isBoss ? '💀' : isTutorial ? (isAdvanced ? '📙' : '📗') : stageNumber(stage)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm truncate">
                      {isBoss && <span className="text-red-400 mr-1">{t('campaign.bossLabel')}</span>}
                      {stage.number && stage.number + ' '}{stageName(stage)}
                    </div>
                    <div className="text-[10px] text-gray-500">
                      {!unlocked && <div>{t('campaign.prerequisite', { name: missingPrerequisites(stage, chapter, progress).map(stageName).join('、') })}</div>}
                      {isTutorial ? (isAdvanced ? t('campaign.advancedStage') : t('campaign.tutorialStage')) :
                       stage.enemyConfig ? `${lang === 'en' ? 'HP' : '生命'} ${stage.enemyConfig.leaderHP.toLocaleString()}` : ''}
                      {stage.playerConfig?.recommendedFactions &&
                        <span className="ml-1">
                          {t('campaign.recommend')} {stage.playerConfig.recommendedFactions.map(f => FACTIONS[f]?.icon).join('')}
                        </span>
                      }
                    </div>
                  </div>
                  <div className="text-base whitespace-nowrap">
                    {unlocked && (
                      <>
                        {[1, 2, 3].map(s => (
                          // emoji ⭐ 颜色由系统字体决定，CSS text 颜色无效
                          // 用 opacity + grayscale filter 区分已得/未得
                          <span
                            key={s}
                            style={s <= stars
                              ? { filter: 'none', opacity: 1 }
                              : { filter: 'grayscale(1) brightness(0.4)', opacity: 0.5 }}
                          >⭐</span>
                        ))}
                      </>
                    )}
                  </div>
                </motion.button>
              )
            }

            return (
              <>
                {/* 基础教学区块 */}
                {basicStages.length > 0 && (
                  <>
                    <div className="text-xs font-bold text-green-400 px-1 pt-1">📗 {lang === 'en' ? 'Basic Training' : '基础教学'}</div>
                    {basicStages.map((s, i) => renderStage(s, i))}
                  </>
                )}
                {/* 进阶教学区块 */}
                {advancedStages.length > 0 && (
                  <>
                    <div className="text-xs font-bold text-purple-400 px-1 pt-3">📙 {lang === 'en' ? 'Advanced Training (Optional)' : '进阶教学（可选）'}</div>
                    {advancedStages.map((s, i) => renderStage(s, basicStages.length + i))}
                  </>
                )}
                {/* 普通闯关 */}
                {regularStages.map((s, i) => renderStage(s, basicStages.length + advancedStages.length + i))}
              </>
            )
          })()}
        </div>
      </div>

      {/* ================================================================ */}
      {onOpenOcean && <button className="mx-4 my-2 min-h-11 text-start border-b border-gray-600 text-sm" onClick={onOpenOcean}>
        {lang === 'en' ? 'Ocean Abyss practice · Open trial route →' : '海洋深渊自由练习　查看试玩航线 →'}
      </button>}
      {/* 关卡详情弹窗 */}
      {/* ================================================================ */}
      <AnimatePresence>
        {selectedStage && (
          <motion.div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 px-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedStage(null)}
          >
            <motion.div
              role="dialog" aria-modal="true" aria-labelledby="campaign-stage-name"
              className={`w-full max-w-sm max-h-[92dvh] overflow-y-auto rounded-2xl p-5 border-2 ${
                selectedStage.type === 'boss'
                  ? 'bg-gray-900 border-red-600'
                  : 'bg-gray-900 border-gray-600'
              }`}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              onClick={e => e.stopPropagation()}
            >
              {/* 标题 */}
              {panorama && <img className="stage-panorama" src={panorama} alt="" />}
              <div className="text-center mb-3">
                <div className="text-xs text-gray-500 mb-1">
                  {'⭐'.repeat(selectedStage.chapter.difficulty)} {lang === 'en' ? (selectedStage.chapter.nameEn || selectedStage.chapter.name) : selectedStage.chapter.name}
                </div>
                <h2 id="campaign-stage-name" className="text-xl font-black">
                  {selectedStage.type === 'boss' && <span className="text-red-400">💀 </span>}
                  {lang === 'en' ? (selectedStage.nameEn || selectedStage.name) : selectedStage.name}
                </h2>
              </div>

              {/* 关卡信息 */}
              {theme.CatalogCard && encounterCards.length > 0 && (
                <section className="encounter-preview">
                  <h3>{lang === 'en' ? 'Enemy deck preview' : '敌方卡组一览'}</h3>
                  <ul>{encounterCards.map(card => <li key={card.id}>
                    <CardPortrait card={card}>{card.icon}</CardPortrait>
                    <span>{cardName(card)}</span>
                  </li>)}</ul>
                </section>
              )}
              {selectedStage.type !== 'tutorial' && selectedStage.enemyConfig && (
                <div className="bg-gray-800/60 rounded-xl p-3 mb-3 space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">{t('campaign.enemyHP')}</span>
                    <span className="text-red-400 font-bold">{selectedStage.enemyConfig.leaderHP.toLocaleString()}</span>
                  </div>
                  {selectedStage.enemyConfig.bossMechanic && (
                    <div className="text-[10px] text-red-300">
                      {t('campaign.bossMechanic')}
                    </div>
                  )}
                  {selectedStage.playerConfig?.recommendedFactions && (
                    <div className="flex justify-between">
                      <span className="text-gray-400">{t('campaign.recommendFaction')}</span>
                      <span>
                        {selectedStage.playerConfig.recommendedFactions.map(f =>
                          <span key={f} className="ml-1">{FACTIONS[f]?.icon} {lang === 'en' ? (FACTIONS[f]?.nameEn || FACTIONS[f]?.name) : FACTIONS[f]?.name}</span>
                        )}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* 星数 */}
              <div className="text-center mb-3">
                <span className="text-gray-500 text-xs">{t('campaign.bestStars')}</span>
                {[1, 2, 3].map(s => {
                  const earned = s <= (progress.stageStars[selectedStage.id] || 0)
                  return (
                    <span
                      key={s}
                      className="text-lg"
                      style={earned ? { filter: 'none', opacity: 1 } : { filter: 'grayscale(1) brightness(0.4)', opacity: 0.5 }}
                    >⭐</span>
                  )
                })}
              </div>

              {/* 星数条件 */}
              {selectedStage.starConditions && (
                <div className="text-[10px] text-gray-500 mb-3 space-y-0.5">
                  <div>⭐ {t('campaign.star1')}</div>
                  <div>⭐⭐ {t('campaign.star2')}</div>
                  <div>⭐⭐⭐ {t('campaign.star3')}</div>
                </div>
              )}

              {/* 奖励 */}
              {selectedStage.rewards && (
                <div className="bg-gray-800/40 rounded-lg p-2 mb-3 text-xs text-gray-400">
                  <div>{t('campaign.firstClear')}: {formatReward(selectedStage.rewards.firstClear, lang)}</div>
                  <div>{t('campaign.threeStars')}: {formatReward(selectedStage.rewards.threeStars, lang)}</div>
                </div>
              )}

              {/* 卡组状态提示 */}
              {selectedStage.trial && <p className="mb-3 text-sm">{lang === 'en' ? 'Choose your own deck or borrow the recommended deck. ' + selectedStage.clueEn : '可用自己的卡组，也可借本关推荐卡组。' + selectedStage.clue}</p>}
              {hasStarterTeam(selectedStage.id)
                ? <p className="text-sm mb-3">{t('campaign.starterTeam')}</p>
                : selectedStage.type !== 'tutorial' && !selectedStage.trial && (() => {
                try {
                  // 走 DeckBuilder.loadDecks 而不是裸读 key：全项目唯一一处跨模块硬编码 key，
                  // 绕过了 loadDecks 的 padding/容错，也是存档 key 清单漂移的另一个入口。
                  const saved = loadDecks()
                  const hasDeck = saved.some(d => d && d.main?.length > 0)
                  if (!hasDeck) {
                    return (
                      <div className="text-xs text-yellow-400 bg-yellow-900/30 border border-yellow-700/30 rounded-lg px-2 py-1.5 mb-3">
                        {t('campaign.noDeck')}
                      </div>
                    )
                  }
                } catch (e) {}
                return null
              })()}

              {/* 按钮 */}
              <div className="flex gap-2">
                <button
                  className="flex-1 py-3 bg-gray-700 hover:bg-gray-600 rounded-xl text-sm font-bold text-gray-300"
                  onClick={() => setSelectedStage(null)}
                >
                  {t('campaign.back2')}
                </button>
                <button
                  className={`flex-1 py-3 rounded-xl text-sm font-black ${
                    selectedStage.type === 'boss'
                      ? 'bg-red-600 hover:bg-red-500 text-white'
                      : 'bg-yellow-500 hover:bg-yellow-400 text-black'
                  }`}
                  onClick={() => handleStartStage(selectedStage)}
                >
                  {selectedStage.type === 'tutorial' ? t('campaign.startTutorial') : t('campaign.startBattle')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function formatReward(r, lang = 'zh') {
  if (!r) return ''
  const parts = []
  if (r.coins) parts.push(`${r.coins}🪙`)
  if (r.diamonds) parts.push(`${r.diamonds}💎`)
  if (r.ssrTicket) parts.push(lang === 'en' ? 'Next coin draw starts with SSR' : '下次金币抽卡的第一张必出史诗卡')
  return parts.join(' + ') || '-'
}
