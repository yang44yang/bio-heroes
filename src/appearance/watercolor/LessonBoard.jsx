import React, { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import BattleCard from '../../components/Card'
import AntTurnBadge from '../../components/AntTurnBadge'
import BattleCardInfo from '../../components/BattleCardInfo'
import CardDetailModal from '../../components/CardDetailModal'
import { SlotFeedback } from '../BattleFeedback'
import { useLanguage } from '../../i18n/LanguageContext'
import { FACTIONS } from '../../data/deckRules'
import { cardHasGuard } from '../../utils/guardSkill'
import './lesson-board.css'

const lessonSubjects = ['ant_soldier', 'white_blood_cell', 'tut_weak_守卫兵', 'electric_eel_battery', 'sp_trex']

export function LessonIllustration({ level, art }) {
  const subject = art[lessonSubjects[level.id - 1]]
  return subject ? <img className="lesson-specimen" src={subject.src} alt="" /> : level.icon
}

function Damage({ events, side, slot }) {
  return events.filter(f => f.side === side && f.slot === slot).map(f =>
    <span key={f.id} className="lesson-damage">{f.text}</span>)
}

function LessonField({ side, units, prompt, actionAt, actionLabel, statusAt, selected, onField, onInspect, floating, antState, antSpot, reminded, onCheckAnt, firstTarget }) {
  const { cardName, lang } = useLanguage()
  const cues = floating.filter(f => f.cue).map(f => ({ ...f, name: f.cue }))
  return <div data-field-area="true" data-side={side} className="lesson-row" data-observe={prompt === side + '_field' || undefined}>
    {units.map((card, i) => {
      const actionable = card && actionAt(i)
      const guided = actionable && actionLabel
      const observing = prompt === side + '_slot_' + i || (prompt === 'sp_entrance' && card?.type === 'sp')
      const showAntBadge = side === 'player' && card?.id === 'ant_soldier' && antState
      return <div data-first-ant={showAntBadge ? true : undefined} data-ant-spot={showAntBadge ? antSpot : firstTarget && actionable ? 'target' : undefined} key={i} data-slot={i} data-observe={observing || undefined} data-attacker={selected === i || undefined}
        data-guard-target={side === 'enemy' && actionable && cardHasGuard(card) || undefined}
        data-attack-target={side === 'enemy' && actionable || undefined}>
        {card ? <>
          <BattleCard card={card} hp={card.currentHp} maxHp={card.maxHp || card.hp} isPlayer={side === 'player'} battleFace="field" />
          <BattleCardInfo card={card} onInspect={onInspect} />
          {showAntBadge && <AntTurnBadge state={antState} reminded={reminded} onCheck={onCheckAnt}/>}
          {!showAntBadge && statusAt?.(card) && <span className="lesson-card-state">{statusAt(card)}</span>}
          {actionable && <button type="button" data-face-action data-lesson-action={guided ? true : undefined}
            aria-label={guided ? actionLabel + ' · ' + cardName(card) : cardName(card)}
            aria-describedby="lesson-instruction" onClick={() => onField(side, i)}>
            {guided && !showAntBadge && <span className="lesson-action-tab" aria-hidden="true">{actionLabel}</span>}
          </button>}
        </> : <span className="lesson-position" aria-hidden="true">{i + 1}</span>}
        <SlotFeedback cues={cues} side={side} slot={i} lang={lang}/>
        <Damage events={floating} side={side} slot={i}/>
      </div>
    })}
  </div>
}

export default function LessonBoard({ layout, level, title, turn, step, stepIndex, instruction, enemyField, playerField,
  hand, energy, enemyHp, playerHp, bank, spCount, discard, markers, floating, selected, summoned, attacked,
  antState, antSpot, endSpot, reminded, onCheckAnt,
  isClickable, leaderTargetable, onSkip, onPlay, onField, onLeader, onEndTurn, onContinue, onBreak, onSummon }) {
  const { t, lang, cardName, localName } = useLanguage()
  const [detailCard, setDetailCard] = useState(null)
  const boardRef = useRef(null)
  const en = lang === 'en'
  const highlight = step?.highlight
  const attackStep = isClickable('player_field')
  const guardSlot = enemyField.findIndex(card => card && card.currentHp > 0 && cardHasGuard(card))
  const canSelect = i => isClickable('player_field') && !summoned.has(playerField[i].uid)
    && (!attacked.has(playerField[i].uid) || step.waitFor === 'direct_attack')
  const canTarget = i => isClickable('enemy_field') && selected !== null && (guardSlot < 0 || i === guardSlot)
  const endTurn = isClickable('end_turn_btn')
  const acknowledge = step?.waitFor === 'acknowledge'
  const observing = acknowledge && highlight
  const choosing = attackStep && selected === null
  const aiming = attackStep && selected !== null
  const breaking = isClickable('power_bank_break')
  const summoning = isClickable('sp_area')
  useLayoutEffect(() => {
    if (acknowledge) return
    if (antSpot === 'landing') {
      boardRef.current.querySelector('[data-first-ant]')?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      return
    }
    const actions = Array.from(boardRef.current.querySelectorAll('button[data-lesson-action]'))
    const visible = actions.some(button => {
      const tab = button.querySelector('.lesson-action-tab') || button
      return tab.getBoundingClientRect().top >= 0 && button.getBoundingClientRect().bottom <= window.innerHeight
    })
    if (!visible) actions[0]?.scrollIntoView({ block: 'center', behavior: 'instant' })
  }, [step?.id, selected, hand.length, acknowledge, antSpot])
  let message = instruction
  if (choosing && step?.id !== 'your_attack') message = en ? 'Tap one of your marked cards to attack.' : '先点我方标着「出击」的卡。'
  if (aiming) {
    if (leaderTargetable) message = en ? 'Now tap “Target captain” above the enemy field.' : '现在点对方队长旁的「攻击队长」。'
    else if (guardSlot >= 0) message = en ? 'Now tap the enemy Guard. It protects the other cards.' : '现在点敌方的守护卡。它挡在其他敌人前面。'
    else if (step?.id === 'your_attack') message = instruction
    else message = en ? 'Now tap a marked enemy to hit it.' : '现在点敌方标着「攻击」的卡。'
  }
  if (step?.id === 'energy_used') message = energy > 0
    ? (en ? `You have ${energy} energy left. Compare it with the costs on your cards.` : `你还剩 ${energy} 点能量，看看哪些手牌还付得起。`)
    : (en ? 'You have 0 energy left. Next, end your turn to refill it.' : '可用能量已经是 0。点继续，下一步结束回合补充能量。')
  if (breaking) message = en ? `Tap “Break bank” to add ${bank.stored} energy this turn.` : `点「破槽取能」，把存好的 ${bank.stored} 点加入本回合。`
  if (step?.id === 'pb_broken') message = en ? `You now have ${energy} energy to play cards. The bank is broken.` : `现在有 ${energy} 点可用能量，可以出高费卡了。蓄能槽已破。`
  const guidanceTitle = attackStep
    ? (choosing ? (en ? '1/2 · Choose attacker' : '第 1 步 · 选出击卡') : (en ? '2/2 · Choose target' : '第 2 步 · 选攻击目标'))
    : (acknowledge ? (en ? 'Take a look' : '看一看') : (en ? 'Your move' : '动手试试'))
  return <div ref={boardRef} className="lesson-board mx-auto" data-battle-container data-board-layout={layout.id}
    data-tutorial-board={level.id} data-tutorial-step={step?.id} data-wait-for={step?.waitFor}
    style={{ '--field-columns': layout.fieldColumns(playerField, enemyField) }}>
    <header className="lesson-heading">
      <div><small>{en ? 'Lesson' : '教学'} {level.id} / 5</small><h2>{title}</h2></div>
      <span>{en ? `Round ${turn}` : `第 ${turn} 回合`}</span>
      <button type="button" onClick={onSkip}>{t('tutorial.leaveLesson')}</button>
    </header>

    <div className="lesson-leader" data-observe={observing === 'enemy_leader' || undefined}>
      <layout.Leader isEnemy hp={enemyHp} maxHp={level.enemyLeaderHp} targetable={leaderTargetable} onAttack={onLeader} guideId="lesson-instruction"/>
      <Damage events={floating} side="enemy" slot={-1}/>
    </div>
    <LessonField firstTarget={step?.id === 'your_attack'} side="enemy" units={enemyField} prompt={observing} actionAt={canTarget}
      actionLabel={aiming && (guardSlot >= 0 ? (en ? 'Guard' : '打守护') : (en ? 'Hit' : '攻击'))}
      onField={onField} onInspect={setDetailCard} floating={floating}/>

    <layout.Leader hp={playerHp} maxHp={level.playerLeaderHp || 30000}/>
    <LessonField antState={antState} antSpot={antSpot} reminded={reminded} onCheckAnt={onCheckAnt} side="player" units={playerField} prompt={step?.id === 'sp_entrance' ? 'sp_entrance' : observing}
      selected={selected} actionAt={canSelect} actionLabel={choosing && (en ? 'Attack' : '出击')}
      statusAt={card => summoned.has(card.uid) ? (en ? 'Fatigued' : '疲劳') : attacked.has(card.uid) && step?.waitFor !== 'direct_attack' ? (en ? 'Acted' : '已攻击') : ''}
      onField={onField} onInspect={setDetailCard} floating={floating}/>

    <div className="lesson-resources">
      <span className="turn-energy" data-observe={observing === 'energy_display' || undefined}><i aria-hidden="true">⚡</i>{en ? 'Available' : '可用能量'} <b>{energy}</b></span>
      <span className="stored-energy" data-bank-state={!bank.intact ? 'broken' : bank.stored ? 'stored' : 'empty'} data-observe={observing === 'power_bank' || undefined}><i aria-hidden="true">🔋</i>{en ? 'Stored' : '蓄能槽'} <b>{bank.intact ? bank.stored : t('tutorial.pbBroken')}</b></span>
      {bank.intact && bank.stored > 0 && <button disabled={!breaking} onClick={onBreak} data-lesson-action={breaking || undefined} aria-describedby="lesson-instruction">{en ? 'Break bank' : '破槽取能'} +{bank.stored}</button>}
      {spCount > 0 && <button disabled={!summoning} onClick={onSummon} data-observe={observing === 'sp_area' || undefined} data-lesson-action={summoning || undefined} aria-describedby="lesson-instruction"><span className="lesson-cardback" aria-hidden="true">✧</span> {summoning ? (en ? 'SP reserve · Summon' : 'SP 区 · 召唤') : (en ? 'SP reserve ×' : 'SP 区 ×') + spCount}</button>}
      {discard > 0 && <span data-observe={observing === 'discard_area' || undefined}>{t('tutorial.discardPile')}{discard}
        {Object.entries(markers).map(([f, n]) => <small key={f}> · {localName(FACTIONS[f])}{en ? ' marker' : '标记'} ×{n}</small>)}</span>}
    </div>

    <div className="lesson-footer">
    <section className="lesson-hand" data-hand-area data-observe={observing === 'hand' || undefined}>
      <h3>{t('battle.hand')} <span>{hand.length}</span></h3>
      <div className="lesson-cards">
        {hand.map(({ card, canClick, locked, dimmed, highlighted }, i) =>
          <div key={card.uid} data-cq-card data-hand-card data-ant-hand={step?.id === 'play_card_1' && canClick || undefined}
            data-ant-spot={step?.id === 'play_card_1' && canClick ? 'hand' : undefined} data-observe={observing && highlighted && highlight !== 'hand' || undefined}
            data-muted={locked || dimmed || (isClickable('hand') && !canClick) || undefined}>
            <BattleCard card={card} hp={card.hp} maxHp={card.hp} isPlayer battleFace="hand" energyGap={Math.max(0, card.cost - energy)} />
            <BattleCardInfo card={card} onInspect={setDetailCard} hand />
            {locked && <span className="lesson-card-state">{en ? 'Locked' : '未解锁'}</span>}
            {canClick && <button type="button" data-face-action data-lesson-action aria-label={(en ? 'Play ' : '出牌 · ') + cardName(card)}
              aria-describedby="lesson-instruction" onClick={() => onPlay(i)}>
              <span className="lesson-action-tab" aria-hidden="true">{en ? 'Play' : '出牌'}</span>
            </button>}
          </div>)}
        {hand.length === 0 && <span className="lesson-empty">{t('battle.handEmpty')}</span>}
      </div>
    </section>

    {step && <aside className="lesson-coach" data-reading={acknowledge || undefined}>
      <div aria-live="polite" aria-atomic="true">
        <small>{guidanceTitle} <b>{stepIndex + 1} / {level.steps.length}</b></small>
        <p id="lesson-instruction">{message}</p>
      </div>
      {acknowledge && <button onClick={onContinue} data-lesson-action aria-describedby="lesson-instruction">{t('tutorial.continue')}</button>}
      {endTurn && <button onClick={onEndTurn} data-ant-spot={endSpot ? 'end' : undefined} data-lesson-action aria-describedby="lesson-instruction">{t('battle.endTurn')}</button>}
    </aside>}
    </div>
    {detailCard && createPortal(<CardDetailModal card={detailCard} context="battle"
      onClose={() => setDetailCard(null)} />, document.body)}
  </div>
}
