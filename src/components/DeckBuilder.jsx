import CardPortrait from '../appearance/CardPortrait'
import React, { useState, useCallback, useEffect, useLayoutEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import BattleCard from './Card'
import cards from '../data/cards'
import eventCards from '../data/eventCards'
import spCards from '../data/spCards'
import { FACTIONS, SUBTYPES, DECK_SIZE, SP_DECK_SIZE, MAX_SAME_CARD, MAX_SAME_SP } from '../data/deckRules'
import CardDetailModal from './CardDetailModal'
import { useLanguage } from '../i18n/LanguageContext'
import { loadDecks, saveDecks, DRAFTS_KEY, MAX_SLOTS } from '../utils/decks'
// 一键推荐是**新玩家做的第一件事**，抽成纯核心才测得到（它曾产出同名 5 张的非法卡组）
import { deckChange, drawChoices, editingSlot, fillMainDeck } from '../utils/deckDraw.js'
import { DrawnCards, ReplaceCard } from './DrawnCards'
import FirstBattleDeck from './FirstBattleDeck'
import { starterDeck } from '../utils/starterDeck.js'
import { generateRecommendedDeck } from '../utils/recommendDeck.js'
// 体检 + 一键修正：生成器修好了，但**已经存下来的**卡组不会自己变好（齐齐存档里那副还违规着）
import { findDeckIssues, repairDeck } from '../utils/deckHealth.js'

// allMainCards 包含所有卡（用于 resolveCard / costCurve 等需要查找已入组卡牌的场景）
const allMainCards = [...cards, ...eventCards]
// 卡池显示：生物卡(character) + 事件卡(event) —— deckRules 设计为"生物+事件混编"，
// 事件卡（含"可触发 SP"的）可与生物卡一起选入主卡组（25 张主卡组共享名额）。
const selectableMainCards = cards.filter(c => c.type === 'character')
const selectableMainPool = [...selectableMainCards, ...eventCards]
const allSpCards = spCards

// 卡组存取已抽到 ../utils/decks（CampaignScreen 也要用，避免它 import 整个 DeckBuilder）

// Generate a recommended deck (from available cards pool)
// 技能类型 → 图标映射
const SKILL_ICONS = {
  '守护': '🛡️',
  'Guard': '🛡️',
  '迅击': '⚡',
  'Swift': '⚡',
  '穿透': '🗡️',
  'Piercing': '🗡️',
  '压制': '💪',
  'Overpower': '💪',
  '自愈': '💚',
  'Recovery': '💚',
}

function getSkillIcon(skillName) {
  for (const [key, icon] of Object.entries(SKILL_ICONS)) {
    if (skillName.includes(key)) return icon
  }
  return '🎯' // 专属技能默认图标
}

export default function DeckBuilder({ manageOnly = false, onBack, onSelectDeck, collection, drawnCards, currentSlot, onUseSlot, recommendedFactions = null, starterStage = null }) {
  const { t, cardName, lang, localName, rankName } = useLanguage()
  // 如果传入collection，只显示玩家拥有的卡牌；否则显示全部（向后兼容）
  const ownedMainCards = useMemo(() => {
    if (!collection || Object.keys(collection).length === 0) return selectableMainPool
    return selectableMainPool.filter(c => collection[c.id])
  }, [collection])
  const ownedSpCards = useMemo(() => {
    if (!collection) return allSpCards
    return allSpCards.filter(c => collection[c.id])
  }, [collection])
  const [deckSlots, setDeckSlots] = useState(() => loadDecks())
  const [repairedSlot, setRepairedSlot] = useState(null)   // 刚修好的槽位，给一句反馈
  const [drafts, setDrafts] = useState(() => loadDecks(DRAFTS_KEY))
  const recent = useMemo(() => drawChoices(drawnCards || [], collection), [drawnCards, collection])
  const fromDraw = recent.length > 0
  const [activeSlot, setActiveSlot] = useState(() => fromDraw ? editingSlot(deckSlots, drafts, currentSlot) : 0)
  const [editing, setEditing] = useState(fromDraw)
  const [edited, setEdited] = useState(false)
  const [pendingSwap, setPendingSwap] = useState(null)
  const [notice, setNotice] = useState('')
  const [savedName, setSavedName] = useState('')
  const [detailCard, setDetailCard] = useState(null) // 卡牌详情弹窗
  const [editingNameIdx, setEditingNameIdx] = useState(null)
  const [nameDraft, setNameDraft] = useState('')

  // Current deck being edited
  const initial = drafts[activeSlot] || deckSlots[activeSlot]
  const [mainDeck, setMainDeck] = useState(initial?.main || [])
  const [spDeck, setSpDeck] = useState(initial?.sp || [])

  // Filters
  const [filterFaction, setFilterFaction] = useState('all')
  const [filterType, setFilterType] = useState('all') // all | character | event（仅主卡组）
  const [filterRarity, setFilterRarity] = useState('all')
  const [filterSubType, setFilterSubType] = useState('all')
  const [sortBy, setSortBy] = useState('cost') // cost | atk | rarity
  const [showSp, setShowSp] = useState(recent[0]?.type === 'sp')

  // 抽卡页、卡组列表和编辑器共用滚动容器。切换时从操作说明和保存按钮开始。
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [editing, activeSlot])

  const updateDraft = useCallback((index, draft) => {
    const next = loadDecks(DRAFTS_KEY)
    if (JSON.stringify(next[index]) === JSON.stringify(draft)) return
    next[index] = draft
    saveDecks(next, DRAFTS_KEY)
    setDrafts(next)
  }, [])
  useEffect(() => {
    if (!editing || !edited) return
    const saved = deckSlots[activeSlot]
    const changed = JSON.stringify([mainDeck, spDeck]) !== JSON.stringify([saved?.main || [], saved?.sp || []])
    updateDraft(activeSlot, changed ? { main: mainDeck, sp: spDeck } : null)
  }, [editing, edited, activeSlot, mainDeck, spDeck, deckSlots, updateDraft])

  // Load deck from slot
  const loadSlot = useCallback((slotIdx) => {
    setActiveSlot(slotIdx)
    onUseSlot?.(slotIdx)
    setEdited(false)
    setSavedName('')
    setNotice('')
    if (fromDraw) setShowSp(recent[0].type === 'sp')
    const slot = drafts[slotIdx] || deckSlots[slotIdx]
    if (slot) {
      setMainDeck(slot.main || [])
      setSpDeck(slot.sp || [])
    } else {
      setMainDeck([])
      setSpDeck([])
    }
    setEditing(true)
  }, [deckSlots, drafts, fromDraw, recent, onUseSlot])

  const activeName = deckSlots[activeSlot]?.name || t('deck.slot', { n: activeSlot + 1 })
  const deckReady = mainDeck.length === DECK_SIZE && spDeck.length <= SP_DECK_SIZE
    && !findDeckIssues({ main: mainDeck, sp: spDeck })

  function saveToSlot() {
    if (!deckReady) return
    const slots = loadDecks()
    const existing = slots[activeSlot]
    if (JSON.stringify(existing) !== JSON.stringify(deckSlots[activeSlot])) {
      setNotice(t('deck.changedElsewhere'))
      return
    }
    slots[activeSlot] = { main: mainDeck, sp: spDeck, name: existing?.name, savedAt: Date.now() }
    if (!saveDecks(slots)) {
      setNotice(t('deck.saveFailed'))
      return
    }
    setDeckSlots(slots)
    onUseSlot?.(activeSlot)
    updateDraft(activeSlot, null)
    setSavedName(activeName)
    setEditing(false)
    setEdited(false)
  }

  const renameSlot = useCallback((i, newName) => {
    const trimmed = (newName || '').trim()
    if (!deckSlots[i]) return
    const newSlots = [...deckSlots]
    newSlots[i] = { ...newSlots[i], name: trimmed || undefined }
    setDeckSlots(newSlots)
    saveDecks(newSlots)
  }, [deckSlots])

  function pickCard(card, replaceIndex) {
    const isSp = card.type === 'sp'
    const change = deckChange({ main: mainDeck, sp: spDeck }, card, replaceIndex)
    if (change.kind === 'limit') return
    if (change.kind === 'choose') {
      setPendingSwap({ card, choices: change.ids })
      return
    }
    setPendingSwap(null)
    setEdited(true)
    setShowSp(isSp)
    if (isSp) setSpDeck(change.ids)
    else setMainDeck(change.ids)
    if (fromDraw || change.removed) {
      const name = cardName(card)
      const summary = change.removed
        ? t('deck.swapped', { old: cardName(resolveCard(change.removed, isSp)), name })
        : t('deck.added', { name })
      setNotice((isSp ? mainDeck : change.ids).length === DECK_SIZE ? summary + ' ' + t('deck.saveGuide') : summary)
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }

  // 保留所有已选牌和觉醒卡，只用已拥有的主牌补空位。
  function fillRemaining() {
    const next = fillMainDeck(mainDeck, ownedMainCards, collection)
    setEdited(true)
    setMainDeck(next)
    setNotice(next.length === DECK_SIZE ? t('deck.filled') + ' ' + t('deck.saveGuide') : t('deck.needCards'))
  }

  // Remove card from deck (by index)
  const removeCard = useCallback((idx, isSp = false) => {
    setEdited(true)
    setNotice('')
    if (isSp) {
      setSpDeck(prev => [...prev.slice(0, idx), ...prev.slice(idx + 1)])
    } else {
      setMainDeck(prev => [...prev.slice(0, idx), ...prev.slice(idx + 1)])
    }
  }, [])

  // Apply recommended deck
  const applyRecommended = useCallback((primary, secondary) => {
    const rec = generateRecommendedDeck(primary, secondary, ownedMainCards, ownedSpCards)
    setEdited(true)
    setNotice('')
    setMainDeck(rec.main)
    setSpDeck(rec.sp)
  }, [ownedMainCards, ownedSpCards])

  // Filtered + sorted card pool
  const filteredCards = useMemo(() => {
    const pool = showSp ? ownedSpCards : ownedMainCards
    let filtered = pool

    if (filterFaction !== 'all') {
      filtered = filtered.filter(c => c.faction === filterFaction)
    }
    if (!showSp && filterRarity !== 'all') {
      filtered = filtered.filter(c => c.rarity === filterRarity)
    }
    if (filterSubType !== 'all') {
      filtered = filtered.filter(c => c.subType === filterSubType)
    }
    // 类型筛选（仅主卡组；事件卡与生物卡混编，可单独筛出"事件"找触发 SP 的卡）
    if (!showSp && filterType !== 'all') {
      filtered = filtered.filter(c => filterType === 'event' ? c.type === 'event' : c.type === 'character')
    }

    // Sort
    if (sortBy === 'cost') {
      filtered = [...filtered].sort((a, b) => (a.cost || a.spCost || 0) - (b.cost || b.spCost || 0))
    } else if (sortBy === 'atk') {
      filtered = [...filtered].sort((a, b) => (b.atk || 0) - (a.atk || 0))
    } else if (sortBy === 'rarity') {
      const order = { SSR: 0, SR: 1, R: 2 }
      filtered = [...filtered].sort((a, b) => order[a.rarity] - order[b.rarity])
    }

    return filtered
  }, [showSp, filterFaction, filterType, filterRarity, filterSubType, sortBy, ownedSpCards, ownedMainCards])

  // Cost curve data
  const costCurve = useMemo(() => {
    const curve = {}
    mainDeck.forEach(id => {
      const card = allMainCards.find(c => c.id === id)
      if (card) {
        const cost = card.cost
        curve[cost] = (curve[cost] || 0) + 1
      }
    })
    return curve
  }, [mainDeck])

  // Faction distribution
  const factionDist = useMemo(() => {
    const dist = { nature: 0, body: 0, pathogen: 0, tech: 0 }
    mainDeck.forEach(id => {
      const card = allMainCards.find(c => c.id === id)
      if (card) dist[card.faction] = (dist[card.faction] || 0) + 1
    })
    return dist
  }, [mainDeck])

  // Resolve card id to card object
  const resolveCard = useCallback((id, isSp = false) => {
    if (isSp) return allSpCards.find(c => c.id === id)
    return allMainCards.find(c => c.id === id)
  }, [])

  // Select this deck for battle
  const handleSelectForBattle = useCallback((slotIdx) => {
    const slot = deckSlots[slotIdx]
    if (!slot) return
    const mainCards = slot.main.map(id => allMainCards.find(c => c.id === id)).filter(Boolean)
    const spCardsResolved = slot.sp.map(id => allSpCards.find(c => c.id === id)).filter(Boolean)
    onUseSlot?.(slotIdx)
    onSelectDeck({ mainCards, spCards: spCardsResolved })
  }, [deckSlots, onSelectDeck, onUseSlot])

  const hasAnyDeck = deckSlots.some(Boolean)
  const starter = useMemo(() => {
    if (manageOnly || (starterStage === 'free' && hasAnyDeck)) return null
    return starterDeck(starterStage, collection)
  }, [manageOnly, starterStage, hasAnyDeck, collection])
  // 首次一键组卡存到空槽。已有卡组或借牌时，只把本场用的牌传给战斗。
  const handleQuickStart = useCallback(() => {
    // 从闯关/今日挑战进来时，**先按这一关推荐的阵营组** —— 每关的
    // playerConfig.recommendedFactions 早就写好了（ch3 有 nature/tech、body/nature，
    // 还有几关只推荐 tech），以前没人读，一键组卡永远先试 body+tech，第三章就配不上。
    // ⚠️ 后面两组兜底不能删：推荐阵营的卡凑不满 25 张时要能退回去，否则按钮点了没反应。
    const combos = [
      ...(recommendedFactions?.length
        ? [[recommendedFactions[0], recommendedFactions[1] || recommendedFactions[0]]]
        : []),
      ['body', 'tech'], ['nature', 'pathogen'],
    ]
    let rec = starter
    if (!rec) {
      for (const [a, b] of combos) {
        const r = generateRecommendedDeck(a, b, ownedMainCards, ownedSpCards)
        if (r.main.length === DECK_SIZE) { rec = r; break }
      }
    }
    if (!rec) { onSelectDeck(null); return }          // 兜底：用默认卡组，照样能玩
    const idx = deckSlots.findIndex((slot, i) => !slot && !drafts[i])
    if (!hasAnyDeck && !rec.borrowed && idx >= 0) {
      // 另一页可能在选牌预览打开后保存了玩家自己挑的牌。
      const next = loadDecks()
      const latestDrafts = loadDecks(DRAFTS_KEY)
      if (next.some(Boolean) || latestDrafts[idx]) {
        setDeckSlots(next)
        setDrafts(latestDrafts)
        if (!window.confirm(t('deck.quickChanged'))) return
      } else {
        next[idx] = { name: t('deck.quickName'), main: rec.main, sp: rec.sp }
        if (saveDecks(next)) {
          setDeckSlots(next)
          onUseSlot?.(idx)
        } else if (!window.confirm(t('deck.quickFailed'))) return
      }
    }
    const mainCards = rec.main.map(id => allMainCards.find(c => c.id === id)).filter(Boolean)
    const spResolved = rec.sp.map(id => allSpCards.find(c => c.id === id)).filter(Boolean)
    onSelectDeck({ mainCards, spCards: spResolved, openingIds: rec.openingIds })
  }, [starter, hasAnyDeck, onUseSlot, ownedMainCards, ownedSpCards, deckSlots, onSelectDeck, t, recommendedFactions, drafts])

  // 一键修正一副超限的卡组。☠️ 必须落盘 —— 不落盘的话下次打开又是坏的，等于修了个寂寞。
  const handleRepair = useCallback((slotIdx) => {
    const slot = deckSlots[slotIdx]
    if (!slot) return
    const fixed = repairDeck(slot, ownedMainCards.map(c => c.id))
    const next = [...deckSlots]
    next[slotIdx] = fixed
    setDeckSlots(next)
    saveDecks(next)
    setRepairedSlot(slotIdx)
  }, [deckSlots, ownedMainCards])

  // === Slot overview (not editing) ===
  if (!editing) {
    // 只渲染「已有的卡组 + 一个新建位」——十个一模一样的空槽位没有任何信息量，
    // 还把唯一能开打的入口挤到屏幕外（守卫 test-deck-firstrun）。
    const filledIdx = deckSlots.map((sl, i) => (sl || drafts[i] ? i : -1)).filter(i => i >= 0)
    const firstEmptyIdx = deckSlots.findIndex((slot, i) => !slot && !drafts[i])
    const visibleIdx = firstEmptyIdx >= 0 ? [...filledIdx, firstEmptyIdx] : filledIdx
    const temporary = hasAnyDeck || starter?.borrowed || firstEmptyIdx < 0
    // 仅展示会自动保存的首战推荐队。借队、已有卡组和草稿都要保留原来的选择入口。
    if (starterStage === 'stage_2_1' && starter && !temporary && !filledIdx.length) {
      return <FirstBattleDeck team={starter} resolveCard={resolveCard} onBack={onBack}
        onStart={handleQuickStart} onEdit={() => loadSlot(firstEmptyIdx)} />
    }
    return (
      <div className="w-full max-w-2xl mx-auto px-4 py-6 min-h-screen"
        data-help-topic={manageOnly ? 'manage' : starter && temporary ? 'borrow' : undefined}>
        <div className="flex items-center justify-between mb-6">
          {/* 副标题不是装饰：首页那个按钮写着「⚔️ 自由对战」，落地却是卡组界面 ——
              副标题把「选一套出战 / 也能编辑」说清，标签和落地才对得上。
              （从抽卡、闯关过来也是同一个界面，所以措辞要三条路都成立。） */}
          <div>
            <h1 className="text-2xl font-black text-yellow-400">{t('deck.title')}</h1>
            <p className="text-xs text-gray-400 mt-0.5">{t(manageOnly ? 'home.manageHint' : 'deck.subtitle')}</p>
          </div>
          <button
            className="text-sm px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg"
            onClick={onBack}
          >
            {t(fromDraw ? 'deck.backToDraw' : 'deck.back')}
          </button>
        </div>
        {savedName && <p className="draw-notice" role="status">{t('deck.saved', { name: savedName })}</p>}
        {manageOnly && !fromDraw && !filledIdx.length && (
          <p className="mb-4 text-base leading-relaxed">{lang === 'en'
            ? 'Tap Create to choose cards yourself. To play first, tap Back, then Choose a stage. Your first battles have cards ready for you.'
            : '想自己选牌，点「新建」。想先玩一局，点「返回」回到营地，再点「选择关卡」。前几关会帮你选好牌。'}</p>
        )}

        {/* 前五关有存量卡组也可以借队，其余入口只在没有卡组时提供一键组卡。 */}
        {((!hasAnyDeck && !manageOnly) || starter) && (
          <motion.button
            className="w-full mb-5 py-4 bg-green-600 hover:bg-green-500 rounded-2xl text-white text-lg font-black shadow-lg"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            data-starter-deck={starter && starterStage}
            onClick={handleQuickStart}
          >
            {t(temporary ? 'deck.temporary' : 'deck.quickStart')}
            {starter?.openingIds && <span className="block text-sm font-semibold mt-1">{t('deck.' + starterStage)}</span>}
            <span className="block text-xs font-normal text-green-100/90 mt-0.5">
              {t(temporary ? 'deck.temporaryHint' : 'deck.quickStartHint')}
            </span>
          </motion.button>
        )}

        <div className="space-y-4">
          {visibleIdx.map((i) => deckSlots[i]).map((slot, vi) => {
          const i = visibleIdx[vi]
          // 打开界面就体检。超限的卡组要**看得见**，而不是揣着一副违规的牌去打。
          const issues = findDeckIssues(slot)
          return (
            <motion.div
              key={i}
              className={`p-4 rounded-xl border-2 ${slot ? 'border-blue-500/50 bg-gray-800/80' : 'border-gray-700 bg-gray-800/40 border-dashed'}`}
              whileHover={{ scale: 1.01 }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 break-words">
                  {slot ? (
                    editingNameIdx === i ? (
                      <input
                        autoFocus
                        value={nameDraft}
                        onChange={e => setNameDraft(e.target.value)}
                        onBlur={() => { renameSlot(i, nameDraft); setEditingNameIdx(null) }}
                        onKeyDown={e => {
                          if (e.key === 'Enter') { renameSlot(i, nameDraft); setEditingNameIdx(null) }
                          if (e.key === 'Escape') setEditingNameIdx(null)
                        }}
                        maxLength={20}
                        className="max-w-full text-lg font-bold text-white bg-gray-700 px-2 py-0.5 rounded outline-none border border-cyan-400"
                      />
                    ) : (
                      <button
                        className="text-lg font-bold text-white hover:text-cyan-300 cursor-text text-left"
                        onClick={() => { setNameDraft(slot.name || ''); setEditingNameIdx(i) }}
                        title={t('deck.renameTip')}
                      >
                        {slot.name || t('deck.slot', { n: i + 1 })}
                      </button>
                    )
                  ) : (
                    <span className="text-lg font-bold text-white">{t('deck.slot', { n: i + 1 })}</span>
                  )}
                  {slot ? (
                    <span className="block text-xs text-gray-400">
                      {t('deck.mainCount', { n: slot.main.length, total: DECK_SIZE })} | {t('deck.spCount', { n: slot.sp.length })}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-500 ml-3">{drafts[i] ? t('deck.draftCount', { n: drafts[i].main.length }) : t('deck.emptySlot')}</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 whitespace-nowrap ml-auto [&>button]:min-h-10">
                  <button
                    className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold"
                    onClick={() => loadSlot(i)}
                  >
                    {drafts[i] ? t('deck.resumeDraft') : slot ? t('deck.edit') : t('deck.create')}
                  </button>
                  {/* 超限时把「出战」换成「修正」—— 一键修好后 25/25，出战自然回来。
                      不这么做的话，孩子会揣着一副违规的牌去打，而屏幕上什么都没说。 */}
                  {slot && issues && (
                    <button
                      className="text-xs px-3 py-1.5 bg-orange-600 hover:bg-orange-500 text-white rounded-lg font-bold"
                      onClick={() => handleRepair(i)}
                    >
                      {t('deck.repair')}
                    </button>
                  )}
                  {!manageOnly && slot && !issues && slot.main.length === DECK_SIZE && (
                    <button
                      className="text-xs px-3 py-1.5 bg-green-600 hover:bg-green-500 text-white rounded-lg font-bold"
                      onClick={() => handleSelectForBattle(i)}
                    >
                      {t('deck.battle')}
                    </button>
                  )}
                </div>
              </div>
              {/* 超限警告：说清是哪张卡、多了几张 —— 不说清就只是个吓人的红字 */}
              {issues && (
                <div className="mt-2 text-xs text-orange-300 bg-orange-950/40 border border-orange-700/60 rounded-lg px-2 py-1.5">
                  ⚠️ {t('deck.overLimit', { n: issues.extra })}
                  <span className="text-orange-200/80 ml-1">
                    （{[...issues.overMain, ...issues.overSp]
                      .map(o => `${cardName(allMainCards.find(c => c.id === o.id) || allSpCards.find(c => c.id === o.id) || { id: o.id })} ×${o.count}`)
                      .join('、')}）
                  </span>
                </div>
              )}
              {!issues && repairedSlot === i && (
                <div className="mt-2 text-xs text-green-300">✅ {t('deck.repaired')}</div>
              )}
              {/* Faction distribution mini bar */}
              {slot && (
                <div className="flex gap-1 mt-2 h-2 rounded-full overflow-hidden bg-gray-700">
                  {Object.entries(FACTIONS).map(([key, f]) => {
                    const count = slot.main.filter(id => {
                      const card = allMainCards.find(c => c.id === id)
                      return card?.faction === key
                    }).length
                    if (count === 0) return null
                    return (
                      <div
                        key={key}
                        style={{ width: `${(count / slot.main.length) * 100}%`, background: f.color }}
                        title={`${f.icon} ${localName(f)}: ${count}`}
                      />
                    )
                  })}
                </div>
              )}
            </motion.div>
          )})}
        </div>

        {/* Quick start with test deck */}
        {!manageOnly && !starter?.openingIds && <div className="mt-6 text-center">
          <button
            className="text-xs text-gray-500 hover:text-gray-300"
            onClick={() => {
              onSelectDeck(null) // use default test deck
            }}
          >
            {t('deck.defaultDeck')}
          </button>
        </div>}
      </div>
    )
  }

  // === Deck editor ===
  return (
    <div className="deck-editor w-full max-w-4xl mx-auto px-4 py-4 min-h-screen flex flex-col" data-help-topic="edit">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="min-w-0 flex items-center gap-3">
          <button
            className="text-sm px-2 py-1 min-h-11 whitespace-nowrap bg-gray-700 hover:bg-gray-600 text-gray-300 rounded"
            onClick={() => setEditing(false)}
          >
            {t(fromDraw ? 'deck.switch' : 'deck.back')}
          </button>
          <h2 className="min-w-0 text-lg font-bold text-white [overflow-wrap:anywhere]">{fromDraw ? activeName : t('deck.editing', { n: activeSlot + 1 })}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2 whitespace-nowrap">
          <span className={`text-sm font-bold ${mainDeck.length === DECK_SIZE ? 'text-green-400' : 'text-yellow-400'}`}>
            {t('deck.mainCards')} {mainDeck.length}/{DECK_SIZE}
          </span>
          <span className={`text-sm font-bold ${spDeck.length <= SP_DECK_SIZE ? 'text-blue-400' : 'text-red-400'}`}>
            {t('deck.spCards')} {spDeck.length}/{SP_DECK_SIZE}
          </span>
          <button
            className={`text-sm px-3 min-h-11 py-1 rounded font-bold ${
              deckReady ? 'bg-green-600 hover:bg-green-500 text-white' : 'bg-gray-700 text-gray-500 cursor-not-allowed'
            }`}
            disabled={!deckReady}
            onClick={saveToSlot}
          >
            {t('deck.save')}
          </button>
        </div>
      </div>

      {fromDraw && <DrawnCards cards={recent} deck={{ main: mainDeck, sp: spDeck }}
        onPick={pickCard} onFill={mainDeck.length < DECK_SIZE ? fillRemaining : null}
        message={notice || (drafts[activeSlot] && !edited ? t('deck.draftOpen') : '')} />}
      {!fromDraw && notice && <p className="draw-notice" role="status">{notice}</p>}
      {pendingSwap && <ReplaceCard {...pendingSwap} resolve={resolveCard}
        onPick={pickCard} onCancel={() => setPendingSwap(null)} />}
      {mainDeck.length < DECK_SIZE && <p className="mb-2 text-sm" role="status">{t('deck.draftHint', { n: DECK_SIZE - mainDeck.length })}</p>}
      {!fromDraw && mainDeck.length < DECK_SIZE && (
        <div className="draw-choices">
          <p>{lang === 'en'
            ? 'Tap cards below, or let the game fill the open slots. It keeps your picks. SP cards are optional.'
            : '可以点下面的卡自己选，也可以让游戏补齐。选好的牌会保留，觉醒卡可以不选。'}</p>
          <button type="button" className="draw-action" onClick={fillRemaining}>{t('deck.fillRemaining')}</button>
        </div>
      )}
      {!deckReady && mainDeck.length >= DECK_SIZE && <p role="status" className="mb-2 text-sm">{t('deck.checkCopies')}</p>}
      {drafts[activeSlot] && <button type="button" className="self-start text-sm underline mb-2" onClick={() => {
        if (window.confirm(t('deck.confirmDiscard'))) {
          updateDraft(activeSlot, null)
          setEditing(false)
        }
      }}>{t('deck.discardDraft')}</button>}

      {/* Current deck display */}
      <div className="bg-gray-800/60 rounded-xl p-3 mb-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-gray-400">{t('deck.currentDeck')}</span>
          <div className="flex gap-2">
            {/* Cost curve mini */}
            <div className="flex items-end gap-0.5 h-8">
              {[1, 2, 3, 4, 5].map(cost => {
                const count = costCurve[cost] || 0
                const maxH = 20
                const h = count > 0 ? Math.max(4, (count / Math.max(8, ...Object.values(costCurve))) * maxH) : 0
                return (
                  <div key={cost} className="flex flex-col items-center">
                    <div
                      className="w-3 bg-blue-400 rounded-t"
                      style={{ height: `${h}px` }}
                      title={t('deck.costCountTip', { cost, count })}
                    />
                    <span className="text-[8px] text-gray-500">{cost}</span>
                  </div>
                )
              })}
            </div>
            {/* Faction distribution */}
            <div className="flex gap-1 items-center">
              {Object.entries(FACTIONS).map(([key, f]) => {
                const count = factionDist[key] || 0
                if (count === 0) return null
                return (
                  <span key={key} className="text-[10px]" style={{ color: f.color }}>
                    {f.icon}{count}
                  </span>
                )
              })}
            </div>
          </div>
        </div>

        {(mainDeck.length > 0 || spDeck.length > 0) && <p className="mb-2 text-sm text-gray-300">{t('deck.removeGuide')}</p>}
        {/* Deck cards (compact list) */}
        <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
          {mainDeck.map((id, i) => {
            const card = resolveCard(id)
            if (!card) return null
            const faction = FACTIONS[card.faction]
            return (
              <motion.button
                key={`${id}_${i}`}
                className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-md min-h-8 text-xs cursor-pointer hover:opacity-70"
                style={{ background: `${faction?.color}22`, border: `1px solid ${faction?.color}44` }}
                aria-label={t('deck.removeNamed', { name: cardName(card) })}
                onClick={() => removeCard(i)}
                title={t('deck.removeTip')}
                whileTap={{ scale: 0.9 }}
              >
                <CardPortrait card={card}><span>{faction?.icon}</span></CardPortrait>
                <span className="text-white truncate max-w-[60px]">{cardName(card).split(/[·:]/)[0]}</span>
                <span className="text-gray-400">({card.cost})</span>
              </motion.button>
            )
          })}
          {!showSp && mainDeck.length === 0 && <span className="text-gray-600 text-xs">{t('deck.addHint')}</span>}
        </div>

        {/* SP deck */}
        {spDeck.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2 pt-2 border-t border-gray-700">
            <span className="text-[10px] text-yellow-400 mr-1">{t('deck.spCards')}</span>
            {spDeck.map((id, i) => {
              const card = resolveCard(id, true)
              if (!card) return null
              return (
                <motion.button
                  key={`sp_${id}_${i}`}
                  className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-md min-h-8 text-xs cursor-pointer hover:opacity-70 bg-yellow-500/10 border border-yellow-500/30"
                  aria-label={t('deck.removeNamed', { name: cardName(card) })}
                  onClick={() => removeCard(i, true)}
                  whileTap={{ scale: 0.9 }}
                >
                  <CardPortrait card={card}><span>🌟</span></CardPortrait>
                  <span className="text-yellow-200 truncate max-w-[70px]">{cardName(card)}</span>
                </motion.button>
              )
            })}
          </div>
        )}
      </div>

      {/* Filters + recommended */}
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {/* Main / SP toggle */}
        <div className="flex bg-gray-800 rounded-lg overflow-hidden">
          <button
            className={`px-3 py-1 text-xs font-bold ${!showSp ? 'bg-blue-600 text-white' : 'text-gray-400'}`}
            onClick={() => setShowSp(false)}
          >
            {t('deck.mainCards')}({ownedMainCards.length})
          </button>
          <button
            className={`px-3 py-1 text-xs font-bold ${showSp ? 'bg-yellow-600 text-white' : 'text-gray-400'}`}
            onClick={() => setShowSp(true)}
          >
            {t('deck.spCards')}({ownedSpCards.length})
          </button>
        </div>

        {/* Faction filter */}
        <select
          className="bg-gray-800 text-xs text-gray-300 rounded px-2 py-1 border border-gray-700"
          value={filterFaction}
          onChange={e => { setFilterFaction(e.target.value); setFilterSubType('all') }}
        >
          <option value="all">{t('deck.allFaction')}</option>
          {Object.entries(FACTIONS).map(([key, f]) => (
            <option key={key} value={key}>{f.icon} {localName(f)}</option>
          ))}
        </select>

        {/* SubType filter (when faction selected) */}
        {filterFaction !== 'all' && SUBTYPES[filterFaction] && (
          <select
            className="bg-gray-800 text-xs text-gray-300 rounded px-2 py-1 border border-gray-700"
            value={filterSubType}
            onChange={e => setFilterSubType(e.target.value)}
          >
            <option value="all">{t('deck.allSubType')}</option>
            {SUBTYPES[filterFaction].map(st => (
              <option key={st.key} value={st.key}>{localName(st)}</option>
            ))}
          </select>
        )}

        {/* Type filter — 生物/事件（仅主卡组；SP 区无事件卡）*/}
        {!showSp && (
          <select
            className="bg-gray-800 text-xs text-gray-300 rounded px-2 py-1 border border-gray-700"
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
          >
            <option value="all">{t('deck.allType')}</option>
            <option value="character">{t('deck.typeBio')}</option>
            <option value="event">{t('deck.typeEvent')}</option>
          </select>
        )}

        {!showSp && (
          <select
            className="bg-gray-800 text-xs text-gray-300 rounded px-2 py-1 border border-gray-700"
            value={filterRarity}
            onChange={e => setFilterRarity(e.target.value)}
          >
            <option value="all">{t('deck.allRarity')}</option>
            <option value="R">{rankName('R')}</option>
            <option value="SR">{rankName('SR')}</option>
            <option value="SSR">{rankName('SSR')}</option>
          </select>
        )}

        {/* Sort */}
        <select
          className="bg-gray-800 text-xs text-gray-300 rounded px-2 py-1 border border-gray-700"
          value={sortBy}
          onChange={e => setSortBy(e.target.value)}
        >
          <option value="cost">{t('deck.sortCost')}</option>
          <option value="atk">{t('deck.sortAtk')}</option>
          <option value="rarity">{t('deck.sortRarity')}</option>
        </select>

        {/* Recommended decks */}
        <div className="flex gap-1 ml-auto">
          <button
            className="text-xs px-3 py-1.5 bg-blue-700 hover:bg-blue-600 text-white rounded-lg font-bold"
            onClick={() => applyRecommended('body', 'tech')}
            title={t('deck.comboBodyTech')}
          >
            {t('deck.recommend')} · {t('deck.comboBodyTech')}
          </button>
          <button
            className="text-xs px-3 py-1.5 bg-green-700 hover:bg-green-600 text-white rounded-lg font-bold"
            onClick={() => applyRecommended('nature', 'pathogen')}
            title={t('deck.comboNaturePathogen')}
          >
            {t('deck.recommend')} · {t('deck.comboNaturePathogen')}
          </button>
        </div>
      </div>

      {/* Card pool */}
      <div className="flex-1 overflow-y-auto">
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 pb-4">
          {filteredCards.length === 0 && <div className="col-span-full text-center py-5 text-sm" role="status">
            {showSp && ownedSpCards.length === 0 ? <>
              <p>{t('deck.noSp')}</p>
              <button className="underline py-2" onClick={() => setShowSp(false)}>{t('deck.returnMain')}</button>
            </> : <>
              <p>{t('deck.noMatches')}</p>
              <button className="underline py-2" onClick={() => {
                setFilterFaction('all'); setFilterType('all'); setFilterSubType('all'); setFilterRarity('all')
              }}>{t('deck.clearFilters')}</button>
            </>}
          </div>}
          {filteredCards.map((card) => {
            const currentCount = showSp
              ? spDeck.filter(id => id === card.id).length
              : mainDeck.filter(id => id === card.id).length
            const maxCount = showSp ? MAX_SAME_SP : MAX_SAME_CARD
            const atLimit = currentCount >= maxCount
            const deckFull = showSp ? spDeck.length >= SP_DECK_SIZE : mainDeck.length >= DECK_SIZE

            const canAdd = !atLimit

            const isHighlighted = recent.some(draw => draw.id === card.id && draw.isNew)

            return (
              <motion.div
                key={card.id}
                className={`relative ${canAdd ? 'cursor-pointer' : 'cursor-default'} ${atLimit ? 'opacity-50' : ''} ${isHighlighted ? 'ring-4 ring-yellow-400 rounded-xl' : ''}`}
                whileHover={canAdd ? { scale: 1.05 } : {}}
                whileTap={canAdd ? { scale: 0.95 } : {}}
                animate={isHighlighted ? { boxShadow: ['0 0 0 0 rgba(250,204,21,0.0)', '0 0 18px 4px rgba(250,204,21,0.7)', '0 0 0 0 rgba(250,204,21,0.0)'] } : {}}
                transition={isHighlighted ? { duration: 1.6, repeat: Infinity } : {}}

              >
                {isHighlighted && (
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-30 bg-yellow-400 text-black text-[9px] font-black px-1.5 py-0.5 rounded-full shadow">{t('card.new')}</div>
                )}
                <button type="button" className="block w-full text-left" disabled={!canAdd}
                  aria-label={t(deckFull ? 'deck.replaceWith' : 'deck.addNamed', { name: cardName(card) })} onClick={() => pickCard(card)}>
                  <BattleCard catalogFace="shelf" card={card} hp={card.hp || 0} maxHp={card.hp || 1} isPlayer={true} isActive={false} />
                </button>
                <button
                  className="block w-full min-h-[44px] min-w-[44px] text-sm text-center rounded border border-current/30"
                  onClick={() => setDetailCard(card)}
                  title={t('common.viewDetails')}
                >
                  {t('common.viewDetails')}
                </button>
                {currentCount > 0 && (
                  <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-green-500 text-white text-[10px] font-black flex items-center justify-center">
                    ×{currentCount}
                  </div>
                )}
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* 卡牌详情弹窗 — 通用 CardDetailModal + "加入卡组" actions slot */}
      {detailCard && (() => {
        const isSp = detailCard.type === 'sp'
        const deck = isSp ? spDeck : mainDeck
        const max = isSp ? MAX_SAME_SP : MAX_SAME_CARD
        const limit = isSp ? SP_DECK_SIZE : DECK_SIZE
        const canAdd = deck.filter(id => id === detailCard.id).length < max
        return (
          <CardDetailModal
            card={detailCard}
            onClose={() => setDetailCard(null)}
            context="deck"
            ownership={{ count: collection?.[detailCard.id] || 0 }}
            actions={
              <div className="flex gap-2 mt-1">
                {canAdd && (
                  <button
                    className="flex-1 text-sm py-2 rounded-lg font-bold bg-blue-600 hover:bg-blue-500 text-white"
                    onClick={() => { setDetailCard(null); pickCard(detailCard) }}
                  >
                    {t(deck.length >= limit ? 'deck.swap' : 'deck.detail.addToDeck')}
                  </button>
                )}
                <button
                  className={`${canAdd ? 'flex-1' : 'w-full'} text-sm py-2 rounded-lg font-bold bg-gray-700 hover:bg-gray-600 text-gray-300`}
                  onClick={() => setDetailCard(null)}
                >
                  {t('deck.detail.close')}
                </button>
              </div>
            }
          />
        )
      })()}
    </div>
  )
}
