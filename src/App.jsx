import React, { useState, Suspense, lazy, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { LanguageProvider } from './i18n/LanguageContext'
import TitleScreen from './components/TitleScreen'
import CampHome from './components/CampHome'
import { getHomeLayout, saveHomeLayout } from './utils/settings'
import { hasStarterTeam } from './utils/starterDeck.js'
import { followingCampaignStage, rememberInvitedLesson, rememberStage } from './data/homeJourney'
import ThemeBar from './appearance/ThemeBar'
import { playerTestDeck, playerTestSpDeck, enemyTestDeck } from './data/testDecks'
import { useEconomy } from './hooks/useEconomy'
import { useDailyChallenge } from './hooks/useDailyChallenge'
import { claimGraduationReward } from './data/tutorialData'
import { campaignData, loadCampaignProgress } from './data/campaignData'
import { cavityOpening } from './data/campaignEnemies.js'
import { oceanChapter } from './data/oceanExpedition'
import cards from './data/cards'
import eventCards from './data/eventCards'
import spCards from './data/spCards'
import IntroModal from './components/IntroModal'
import SpUnlockModal from './components/SpUnlockModal'
import AchievementModal from './components/AchievementModal'
import { detectNewlyUnlockedFrom, BATTLE_ACHIEVEMENTS, QUIZ_ACHIEVEMENTS } from './data/achievements'

// Boss 关 ID → 通关解锁的 SP 卡 ID（关卡 ID 统一为 stage_X_Y 后，Boss 为各章末关）
const SP_UNLOCK_MAP = {
  'stage_2_8': 'sp_vaccine_shield',    // ch2 Boss (新冠) → 疫苗之盾
  'stage_3_8': 'sp_gaia_restoration',  // ch3 Boss (蓝鲸) → 盖娅复苏·万物归野
  'stage_4_8': 'sp_quantum_healer',    // ch4 Boss (超级细菌) → 量子医疗
}

// 战斗 + 答题成就池（在战斗结算点检测）
const BATTLE_QUIZ_POOL = [...BATTLE_ACHIEVEMENTS, ...QUIZ_ACHIEVEMENTS]

// 懒加载重型组件 — 代码分割
// ★ 4b：改懒加载 HostBattleScreen（它调 useBattle/useHand 后把 battle 作 prop 传给 BattleScreen）。
//   BattleScreen 被 HostBattleScreen 普通 import，仍在同一代码分割块里。
const HostBattleScreen = lazy(() => import('./components/HostBattleScreen'))
const PvpLobby = lazy(() => import('./components/PvpLobby'))
const GachaScreen = lazy(() => import('./components/GachaScreen'))
const DeckBuilder = lazy(() => import('./components/DeckBuilder'))
const Collection = lazy(() => import('./components/Collection'))
const TutorialScreen = lazy(() => import('./components/TutorialScreen'))
const CampaignScreen = lazy(() => import('./components/CampaignScreen'))
const OceanLoadout = lazy(() => import('./components/OceanLoadout'))
const OceanBattle = lazy(() => import('./components/OceanBattle'))
const OceanExpedition = lazy(() => import('./components/OceanExpedition'))
const DailyChallenge = lazy(() => import('./components/DailyChallenge'))
const TestArena = lazy(() => import('./components/TestArena'))

// 加载占位
function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="text-4xl mb-3 animate-pulse">🧬</div>
        <div className="text-gray-400 text-sm">加载中…</div>
      </div>
    </div>
  )
}

// 根据 cardId 从数据中找到卡牌
const allCards = [...cards, ...eventCards, ...spCards, ...cavityOpening]
function findCard(id) {
  return allCards.find(c => c.id === id)
}

// 从 enemyConfig.deck 中实例化敌方卡组
function buildEnemyDeck(deckIds) {
  return deckIds.map(id => {
    const card = findCard(id)
    if (!card) return null
    return { ...card }
  }).filter(Boolean)
}

// Keep existing acknowledgments when updating the in-battle lesson.
const TUTORIAL_INVITATION_VERSION = 'first-battle-guide-v2'

export default function App() {
  const [homeLayout, setHomeLayout] = useState(getHomeLayout)
  const campHome = homeLayout === 'camp'
  const Home = campHome ? CampHome : TitleScreen
  function switchHome() {
    const layout = campHome ? 'legacy' : 'camp'
    saveHomeLayout(layout)
    setHomeLayout(layout)
  }

  const [screen, setScreen] = useState(() => {
    if (document.getElementById('root')?.dataset.start === 'ocean' ||
        new URLSearchParams(window.location.search).get('preview') === 'ocean') return 'ocean'
    return 'title'
  })
  const [selectedDeck, setSelectedDeck] = useState(null)
  const [testArenaConfig, setTestArenaConfig] = useState(null) // 🧪 测试场：直接摆盘配置
  const currentDeckSlot = useRef(null)
  const [tutorialStartLevel, setTutorialStartLevel] = useState(null) // 从闯关跳转时指定教学关卡
  const [pendingSpUnlock, setPendingSpUnlock] = useState(null) // Boss 通关后弹解锁庆祝
  const [pendingAchievements, setPendingAchievements] = useState([]) // 战斗/答题成就弹窗 FIFO 队列
  const economy = useEconomy()
  const daily = useDailyChallenge()
  const { completeAndClaim } = daily
  const [dailyAttempt, setDailyAttempt] = useState(0)
  const [dailyResult, setDailyResult] = useState(null) // 每日挑战刚完成的奖励结果（供 DailyChallenge 弹窗）
  const testArenaConfigRef = useRef(null)
  testArenaConfigRef.current = testArenaConfig // 供 handleExitBattle 判断是否测试场对战（不进 deps）
  const pvpActiveRef = useRef(false)
  pvpActiveRef.current = screen === 'pvp' // 🔗 PvP 期间为 true，供 handleExitBattle 拒发收益（镜像 screen，不会漂移，不进 deps）

  // === 闯关战役状态 ===
  const campaignStageRef = useRef(null) // 当前战斗的关卡配置
  const pendingCampaignRef = useRef(null) // 等待选卡组后开始的闯关配置
  const [oceanRun, setOceanRun] = useState(null)
  const [oceanStage, setOceanStage] = useState(null)
  const lastOceanDeck = useRef(null)
  const [oceanReceipt, setOceanReceipt] = useState(null)
  const [activeChapter, setActiveChapter] = useState(0)
  const [campaignEntry, setCampaignEntry] = useState(null)
  const [collectionEntry, setCollectionEntry] = useState(null)
  const [manageDecks, setManageDecks] = useState(false)
  const tutorialOrigin = useRef('title')
  const deckOrigin = useRef('title')
  const previousPull = useRef([])

  const handleSelectDeck = useCallback((deck) => {
    if (deck) {
      setSelectedDeck(deck)
    } else {
      setSelectedDeck(null)
    }
    // 如果有待处理的闯关战斗，选完卡组后直接开始闯关
    const pendingCampaign = pendingCampaignRef.current
    if (pendingCampaign) {
      pendingCampaignRef.current = null
      const stageConfig = pendingCampaign
      campaignStageRef.current = stageConfig
      const enemyDeck = buildEnemyDeck(stageConfig.enemyConfig.deck)
      const enemySpDeck = stageConfig.enemyConfig.spDeck
        ? buildEnemyDeck(stageConfig.enemyConfig.spDeck)
        : []
      setSelectedDeck(prev => ({
        ...prev,
        _campaignEnemy: {
          stageId: stageConfig.stageId,
          playerOpeningIds: deck?.openingIds,
          enemyOpeningIds: stageConfig.enemyConfig.openingIds,
          deck: enemyDeck,
          spDeck: enemySpDeck,
          leaderHP: stageConfig.enemyConfig.leaderHP,
          aiStrength: stageConfig.enemyConfig.aiStrength,
          aiPersonality: stageConfig.enemyConfig.aiPersonality,  // Sprint 28: 传递 personality
          bossMechanic: stageConfig.enemyConfig.bossMechanic,
          bossPreplaced: stageConfig.enemyConfig.bossPreplaced,
          stageRule: stageConfig.enemyConfig.stageRule,
          dialogue: stageConfig.dialogue,
          stageType: stageConfig.stageType,
          stageName: stageConfig.stageName,
          conundrum: stageConfig.conundrum,  // Sprint 30b: 关卡前置两难选择
        },
      }))
    }
    setScreen('battle')
  }, [])

  // 胜负确定就结算。退出和重玩只切换画面，中途认输另传一份负场结果。
  const settleBattle = useCallback((battleResult, attempt) => {
    if (pvpActiveRef.current || testArenaConfigRef.current) return
    const config = campaignStageRef.current
    const id = config?.stageId
    const daily = id?.startsWith('daily_')
    if (config && !daily) {
      const stage = { id, type: config.stageType, rewards: config.rewards, unlockSpId: SP_UNLOCK_MAP[id] }
      return Promise.resolve(economy.settleCampaign(stage, battleResult, attempt)).then(settled => {
        if (settled.unlockedSp) setPendingSpUnlock(settled.unlockedSp)
        // 前五关的徽章放在战果里，避免进入下一关时弹窗遮住出战按钮。知识包仍可单独阅读。
        const badges = battleResult.won && hasStarterTeam(id)
          ? settled.unlocked.filter(a => a.reward?.type === 'badge_only') : []
        const dialogs = settled.unlocked.filter(a => !badges.includes(a))
        if (dialogs.length) setPendingAchievements(q => [...q, ...dialogs])
        return {
          ...settled.receipt, awards: settled.awards, badges,
          next: battleResult.won ? followingCampaignStage(id, loadCampaignProgress()) : null,
        }
      })
    }
    return economy.transaction(wallet => {
      const stats = economy.recordBattleResult(battleResult)
      const { stageStars } = loadCampaignProgress()
      const newly = detectNewlyUnlockedFrom(
        BATTLE_QUIZ_POOL, { stats, stageStars, battleResult }, wallet.unlockedAchievements || []
      )
      if (newly.length) {
        economy.markAchievementsUnlocked(newly.map(a => a.id))
        setPendingAchievements(q => [...q, ...newly])
      }
      if (daily) {
        if (battleResult.won) {
          const receipt = completeAndClaim(battleResult, economy, id.slice('daily_'.length))
          if (receipt.reward) setDailyResult(receipt)
        }
      } else {
        economy.claimBattleReward(economy.calculateBattleReward(battleResult))
      }
    })
  }, [economy, completeAndClaim])

  const clearCampaignBattle = useCallback(() => {
    campaignStageRef.current = null
    setSelectedDeck(prev => {
      if (!prev) return null
      const { _campaignEnemy, ...rest } = prev
      return Object.keys(rest).length > 0 ? rest : null
    })
  }, [])

  const handleExitBattle = useCallback(async (battleResult, attempt) => {
    if (pvpActiveRef.current) {
      setScreen('title')
      return
    }
    if (testArenaConfigRef.current) {
      setTestArenaConfig(null)
      campaignStageRef.current = null
      setSelectedDeck(null)
      setScreen('title')
      return
    }
    const id = campaignStageRef.current?.stageId
    if (battleResult) await settleBattle(battleResult, attempt)
    clearCampaignBattle()
    setScreen(id?.startsWith('daily_') ? 'daily' : id ? 'campaign' : 'title')
  }, [settleBattle, clearCampaignBattle])

  function chooseOceanDeck(stage) {
    setOceanRun(null)
    setOceanStage(stage)
    setScreen('oceanLoadout')
  }

  function startOceanStage(stage, deck = null) {
    lastOceanDeck.current = deck
    setOceanStage(null)
    rememberStage(stage.id)
    setOceanReceipt(null)
    setOceanRun({ stage, deck, attempt: Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-') })
    setScreen('battle')
  }

  async function finishOceanStage(result) {
    const { receipt, unlocked } = await economy.settleCampaign(oceanRun.stage, result, oceanRun.attempt)
    setOceanReceipt(receipt)
    if (unlocked.length) setPendingAchievements(queue => [...queue, ...unlocked])
  }

  // Regular campaigns use the player's selected deck.
  const handleCampaignBattle = useCallback((stageConfig) => {
    setManageDecks(false)
    setCampaignEntry(null)
    const oceanStage = oceanChapter.stages.find(stage => stage.id === stageConfig.stageId)
    if (oceanStage) {
      chooseOceanDeck(oceanStage)
      return
    }
    rememberStage(stageConfig.stageId)
    pendingCampaignRef.current = stageConfig
    deckOrigin.current = stageConfig.stageId.startsWith('daily_') ? 'daily' : 'campaign'
    setScreen('deckBuilder')
  }, [])

  // 教学毕业奖励（一次性：先标记落盘、再发放，防重复领取）
  // 用独立标记而非 tutorial.graduated —— 后者在进毕业画面前就已置 true，挡不住发奖。
  // 重玩最后一关→「毕业」→「开始自由对战」可重回此处，无幂等防护则每次都发 1400。
  const handleTutorialGraduate = useCallback(() => {
    return economy.transaction(() => claimGraduationReward(economy.addCoins))
  }, [economy])

  const [showIntro, setShowIntro] = useState(() =>
    localStorage.getItem('bio-heroes-intro-seen') !== TUTORIAL_INVITATION_VERSION)

  function openDecks(manage = false) {
    pendingCampaignRef.current = null
    deckOrigin.current = 'title'
    setManageDecks(manage)
    setScreen('deckBuilder')
  }

  function openTutorial(level, origin) {
    tutorialOrigin.current = origin
    setTutorialStartLevel(level)
    setCampaignEntry(null)
    setScreen('tutorial')
  }

  function dismissIntro() {
    localStorage.setItem('bio-heroes-intro-seen', TUTORIAL_INVITATION_VERSION)
    setShowIntro(false)
    if (economy.isNewPlayer) economy.dismissNewPlayer()
  }

  function startInvitedTutorial() {
    dismissIntro()
    openTutorial(1, 'invitation')
  }

  function enterJourney({ chapterIndex, stage }) {
    setActiveChapter(chapterIndex)
    if (stage?.type === 'tutorial') openTutorial(stage.tutorialLevel, 'title')
    else {
      setCampaignEntry(stage?.id ?? null)
      setScreen('campaign')
    }
  }

  // 提取闯关配置
  const campaignEnemy = selectedDeck?._campaignEnemy
  const isDailyBattle = campaignEnemy?.stageId.startsWith('daily_')

  return (
    <LanguageProvider>
    <div className="min-h-screen-d bg-gray-900 text-white" data-game-screen={screen}>
      <Suspense fallback={<LoadingFallback />}>
        {(screen !== 'title' || !campHome) && <ThemeBar screen={screen}
          onPractice={screen === 'title' ? startInvitedTutorial : undefined} />}
        {/* 新手欢迎弹窗（首次进入游戏） */}
        {!campHome && showIntro && screen === 'title' && (
          <IntroModal
            onStartTutorial={startInvitedTutorial}
            onSkip={dismissIntro}
          />
        )}

        {screen === 'title' && (
          <Home
            showInvitation={showIntro}
            onStartInvitation={startInvitedTutorial}
            onSkipInvitation={dismissIntro}
            onSwitchHome={switchHome}
            onContinue={enterJourney}
            onManageDecks={() => openDecks(true)}
            onStartBattle={() => openDecks()}
            onOpenGacha={() => { previousPull.current = []; setScreen('gacha') }}
            onOpenCollection={id => { setCollectionEntry(typeof id === 'string' ? id : null); setScreen('collection') }}
            onOpenTutorial={() => openTutorial(null, 'title')}
            onOpenCampaign={index => { setCampaignEntry(null); setActiveChapter(Number.isInteger(index) ? index : 0); setScreen('campaign') }}
            onOpenDailyChallenge={() => setScreen('daily')}
            onOpenTestArena={() => setScreen('testArena')}
            onOpenPvp={() => setScreen('pvp')}
            daily={daily}
            economy={economy}
          />
        )}
        {screen === 'oceanLoadout' && oceanStage && <OceanLoadout stage={oceanStage}
          lastDeck={lastOceanDeck.current} onStart={deck => startOceanStage(oceanStage, deck)}
          onChoose={() => { setManageDecks(false); deckOrigin.current = 'oceanLoadout'; setScreen('deckBuilder') }}
          onBack={() => { setCampaignEntry(oceanStage.id); setOceanStage(null); setScreen('campaign') }}/>}
        {screen === 'battle' && oceanRun && <OceanBattle key={oceanRun.attempt} stop={oceanRun.stage} playerDeck={oceanRun.deck}
          oceanReceipt={oceanReceipt} onBattleEnd={finishOceanStage}
          onRematch={() => chooseOceanDeck(oceanRun.stage)}
          onNextStage={oceanRun.stage !== oceanChapter.stages.at(-1) ? () =>
            chooseOceanDeck(oceanChapter.stages[oceanChapter.stages.indexOf(oceanRun.stage) + 1]) : undefined}
          onExit={async result => {
            if (result) await finishOceanStage(result)
            setOceanRun(null)
            setScreen('campaign')
          }}/>}
        {screen === 'battle' && !oceanRun && (
          <HostBattleScreen
            key={dailyAttempt}
            dailyReward={isDailyBattle ? daily.history.find(entry => campaignEnemy.stageId === `daily_${entry.date}`) : undefined}
            onBattleEnd={settleBattle}
            onNextStage={place => {
              clearCampaignBattle()
              enterJourney(place)
            }}
            onRematch={isDailyBattle ? () => setDailyAttempt(n => n + 1) : undefined}
            playerDeckCards={selectedDeck?.mainCards || playerTestDeck}
            enemyDeckCards={campaignEnemy?.deck || enemyTestDeck}
            playerSpDeckCards={selectedDeck?.spCards}
            enemySpDeckCards={campaignEnemy?.spDeck}
            campaignConfig={campaignEnemy}
            testArenaConfig={testArenaConfig}
            onExit={handleExitBattle}
          />
        )}
        {screen === 'pvp' && (
          <PvpLobby onExit={() => setScreen('title')} />
        )}

        {screen === 'testArena' && (
          <TestArena
            onBack={() => setScreen('title')}
            onStart={(config) => {
              setTestArenaConfig(config)
              setSelectedDeck({ mainCards: config.playerField.filter(Boolean) })
              setScreen('battle')
            }}
          />
        )}
        {screen === 'gacha' && (
          <GachaScreen
            onBack={() => setScreen('title')}
            economy={economy}
            onGotoDaily={() => setScreen('daily')}
            initialResults={previousPull.current}
            onGotoDeckBuilder={results => {
              previousPull.current = results
              pendingCampaignRef.current = null
              setManageDecks(true)
              deckOrigin.current = 'gacha'
              setScreen('deckBuilder')
            }}
          />
        )}
        {/* recommendedFactions = 这一关推荐的阵营，一键组卡照着它组。数据每关都有
            （ch3 有 nature/tech），以前没人读 —— 一键组卡永远先试 body+tech，第三章就配不上。
            ref 在 setScreen 之前就写好了，所以本次渲染读到的就是对的那一关。 */}
        {screen === 'deckBuilder' && (
          <DeckBuilder
            manageOnly={manageDecks}
            onBack={() => {
              pendingCampaignRef.current = null
              setScreen(deckOrigin.current)
            }}
            onSelectDeck={oceanStage ? deck => startOceanStage(oceanStage, deck ?? { mainCards: playerTestDeck, spCards: playerTestSpDeck }) : handleSelectDeck}
            recommendedFactions={pendingCampaignRef.current?.playerConfig?.recommendedFactions}
            starterStage={pendingCampaignRef.current?.stageId ?? (deckOrigin.current === 'title' ? 'free' : null)}
            collection={economy.collection}
            drawnCards={deckOrigin.current === 'gacha' ? previousPull.current : undefined}
            currentSlot={currentDeckSlot.current}
            onUseSlot={i => { currentDeckSlot.current = i }}
          />
        )}
        {screen === 'collection' && (
          <Collection initialCardId={collectionEntry} onBack={() => setScreen('title')} economy={economy} />
        )}
        {screen === 'tutorial' && (
          <TutorialScreen
            onExit={() => { setTutorialStartLevel(null); setScreen('title') }}
            onExitToCampaign={tutorialOrigin.current === 'campaign' ? () => { setTutorialStartLevel(null); setScreen('campaign') } : undefined}
            onFirstBattle={() => {
              setTutorialStartLevel(null)
              const chapterIndex = campaignData.chapters.findIndex(chapter => chapter.id === 'ch2')
              enterJourney({ chapterIndex, stage: campaignData.chapters[chapterIndex].stages[0] })
            }}
            initialLevel={tutorialStartLevel}
            onRememberStage={tutorialOrigin.current === 'invitation' ? rememberInvitedLesson : rememberStage}
            onGraduate={handleTutorialGraduate}
            economy={economy}
          />
        )}
        {screen === 'ocean' && <OceanExpedition onBack={() => setScreen('campaign')}/>}
        {screen === 'campaign' && (
          <CampaignScreen
            initialStageId={campaignEntry}
            onOpenOcean={() => setScreen('ocean')}
            activeChapter={activeChapter}
            onChapterChange={setActiveChapter}
            onBack={() => setScreen('title')}
            onStartBattle={handleCampaignBattle}
            onStartTutorial={lvl => openTutorial(lvl ?? null, 'campaign')}
            economy={economy}
          />
        )}
        {screen === 'daily' && (
          <DailyChallenge
            onGotoGacha={() => setScreen('gacha')}
            daily={daily}
            economy={economy}
            justWon={dailyResult}
            onClearResult={() => setDailyResult(null)}
            onStartChallenge={handleCampaignBattle}
            onBack={() => { setDailyResult(null); setScreen('title') }}
          />
        )}
      </Suspense>

      <AnimatePresence>
        {screen !== 'battle' && pendingSpUnlock && (
          <SpUnlockModal
            spId={pendingSpUnlock}
            onClose={() => setPendingSpUnlock(null)}
          />
        )}
      </AnimatePresence>

      {/* 战斗/答题成就弹窗：SP 解锁弹窗消失后再逐个弹，避免两个全屏弹窗叠加 */}
      <AnimatePresence>
        {screen !== 'battle' && !pendingSpUnlock && pendingAchievements.length > 0 && (
          <AchievementModal
            key={pendingAchievements[0].id}
            achievement={pendingAchievements[0]}
            onClose={() => setPendingAchievements(q => q.slice(1))}
          />
        )}
      </AnimatePresence>
    </div>
    </LanguageProvider>
  )
}
