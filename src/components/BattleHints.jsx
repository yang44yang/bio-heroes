// BattleHints — 闯关中的即时提示系统（Sprint 21）
// 根据玩家行为弹出一次性提示，不阻断战斗流程

import React, { useState, useCallback, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const HINTS_KEY = 'bio-heroes-hints-seen'

function loadHintsSeen() {
  try {
    return JSON.parse(localStorage.getItem(HINTS_KEY) || '{}')
  } catch { return {} }
}

function saveHintSeen(hintId) {
  const seen = loadHintsSeen()
  seen[hintId] = true
  localStorage.setItem(HINTS_KEY, JSON.stringify(seen))
}

// 提示定义
const HINTS = {
  power_bank: {
    zh: '🔋 回合结束时，没花完的能量会存起来。点「用掉存的能量」一次取出，修好蓄能槽才能再存。',
    en: '🔋 Leftover energy is saved each turn. Tap “Use saved energy” to take it all. Repair the bank to save again.',
    once: true,
  },
  sp_card: {
    zh: '💡 觉醒卡是你的秘密武器！通过事件卡满足条件后可以召唤',
    en: '💡 SP cards are your secret weapon! Summon them when event card conditions are met',
    once: true,
  },
  guard: {
    zh: '🛡️ 守护单位会拦截普通攻击。选中攻击者可查看有效目标。',
    en: '🛡️ Guards intercept ordinary attacks. Select an attacker to see its valid targets.',
    once: true,
  },
  ssr_locked: {
    zh: '💡 史诗卡需要弃牌堆的阵营标记才能出场，先出低费卡积累标记！',
    en: '💡 SSR cards need faction markers from the discard pile. Play cheap cards first to build markers!',
    once: true,
  },
  no_play: {
    zh: '💡 记得出牌！卡牌放到战场才能战斗',
    en: '💡 Remember to play cards! Cards must be on the field to fight',
    once: false,
  },
  skip_attack: {
    zh: '💡 你有卡可以攻击！确定要跳过吗？',
    en: '💡 You have cards that can attack! Sure you want to skip?',
    once: false,
  },
  event_card: {
    zh: '💡 环境事件会影响所有场上的卡牌。有些阵营会受到加强或削弱！',
    en: '💡 Environment events affect all cards on the field. Some factions get buffed or weakened!',
    once: true,
  },
}

/**
 * useBattleHints — hook for managing battle hints
 * Returns { showHint, activeHint, dismissHint }
 */
export function useBattleHints(lang, trialHints) {
  const [activeHint, setActiveHint] = useState(null)
  const seen = useRef(null)
  if (!seen.current) seen.current = trialHints ?? loadHintsSeen()
  const timerRef = useRef(null)

  const dismissHint = useCallback(() => {
    setActiveHint(null)
    if (timerRef.current) clearTimeout(timerRef.current)
  }, [])

  const showHint = useCallback((hintId) => {
    const hint = HINTS[hintId]
    if (!hint) return
    if (hint.once && seen.current[hintId]) return

    if (hint.once) {
      if (!trialHints) saveHintSeen(hintId)
      seen.current[hintId] = true
    }

    const text = lang === 'en' ? hint.en : hint.zh
    setActiveHint({ id: hintId, text })

    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setActiveHint(null), 4000)
  }, [lang, trialHints])

  useEffect(() => {
    return () => { if (timerRef.current) clearTimeout(timerRef.current) }
  }, [])

  return { showHint, activeHint, dismissHint }
}

/**
 * BattleHintOverlay — floating hint display
 */
export function BattleHintOverlay({ hint, onDismiss }) {
  if (!hint) return null
  return (
    <AnimatePresence>
      <motion.div
        key={hint.id}
        data-battle-hint role="status"
        // ☠️ 外层必须 pointer-events-none：这条横幅是 `fixed top-14` 且宽 90%，
        //    实测在 iPad 上正好压住**敌方主人面板** —— 那是「直攻主人」的点击热区。
        //    没有它，提示浮层在时齐齐点主人打不出直攻（点到的是横幅），而横幅本身
        //    只是条提示，没人会想到它在吃点击。内层横幅自己再把事件收回来（auto）。
        className="fixed top-14 left-1/2 -translate-x-1/2 z-[90] max-w-sm w-[90%] pointer-events-none"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
      >
        <button type="button"
          className="bg-yellow-900/95 border border-yellow-500/60 rounded-xl px-4 py-2.5 text-sm text-yellow-100 shadow-lg shadow-yellow-900/30 cursor-pointer pointer-events-auto"
          onClick={onDismiss}
        >
          {hint.text}
        </button>
      </motion.div>
    </AnimatePresence>
  )
}
