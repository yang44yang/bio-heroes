import React from 'react'
import { useLanguage } from '../../i18n/LanguageContext'
import TurnEnergy from '../../components/TurnEnergy'
import { MAX_FIELD_SLOTS } from '../../data/deckRules'
import LessonBoard, { LessonIllustration } from './LessonBoard'
import './battle-layout.css'

function Toolbar({ reportButton, turn, phase, streak, enemyHand, muted, onSound, onLog, onRestart, onExit }) {
  const { lang, t } = useLanguage()
  const en = lang === 'en'
  const phases = { main: en ? 'Play' : '出牌阶段', battle: en ? 'Attack' : '攻击阶段',
    enemyTurn: t('battle.enemyTurn'), mulligan: en ? 'Opening hand' : '换卡阶段' }
  return <div data-top-bar="true" className="field-toolbar">
    <strong>{en ? `Round ${turn}` : `第 ${turn} 回合`}</strong>
    <span>{phases[phase]}</span>
    {streak > 0 && <span>🧠 ×{streak}</span>}
    <details className="field-menu">
      <summary aria-label={en ? 'Battle menu' : '战斗菜单'}>•••</summary>
      <div onClick={e => { e.currentTarget.parentElement.open = false }}>
        <small>{t('battle.enemyHand')} {enemyHand}</small>
        <button onClick={onLog}>{t('battle.viewLog')}</button>
        {reportButton}
        <button onClick={onSound}>{muted ? (en ? 'Sound on' : '开启声音') : (en ? 'Mute' : '静音')}</button>
        {onRestart && <button onClick={onRestart}>{t('battle.restart.confirm')}</button>}
        <button onClick={onExit}>{en ? 'Leave battle' : '退出战斗'}</button>
      </div>
    </details>
  </div>
}

function Leader({ isEnemy, title, hp, maxHp, shieldLabel, targetable, onAttack, guideId, focus }) {
  const { lang, t } = useLanguage()
  const en = lang === 'en'
  const side = t(isEnemy ? 'battle.enemy' : 'battle.you')
  return <div className="field-leader" data-focus-lesson={focus || undefined} data-side={isEnemy ? 'enemy' : 'player'}>
    <div className="leader-heading"><strong>{side}{title && ' · ' + title}</strong>
      {shieldLabel}
      {targetable && <button data-lesson-action={guideId ? true : undefined} aria-describedby={guideId}
        onClick={e => { e.stopPropagation(); onAttack() }}>{en ? 'Target captain' : '攻击队长'}</button>}
    </div>
    <div className="leader-health"><span>{en ? 'Health' : '生命'}</span>
      <span className="field-vital">{hp.toLocaleString()} <small>/ {maxHp.toLocaleString()}</small></span>
    </div>
    <progress aria-label={en ? (isEnemy ? 'Opposing captain HP' : 'Your HP') : side + '的生命'} value={Math.max(0,hp)} max={maxHp}/>
  </div>
}

function Resources({ side, energy, capacity, cost, bank, bankGain, onRelease, releaseTitle, releasePreview }) {
  const { lang, t } = useLanguage()
  const en = lang === 'en'
  return <div className="field-resources" data-resources={side}>
    <TurnEnergy enemy={side === 'enemy'} energy={energy} capacity={capacity} cost={cost} bankGain={bankGain}/>
    {bank && <span className="stored-energy" data-bank-state={!bank.intact ? 'broken' : bank.stored ? 'stored' : 'empty'}>
      <i aria-hidden="true">🔋</i>{en ? 'Stored' : '蓄能槽'} <b>{bank.intact ? bank.stored : t('battle.pb.broken')}</b>
    </span>}
    {onRelease && bank?.intact && bank.stored > 0 && <button type="button" onClick={onRelease}
      title={releaseTitle}>
      {t('battle.pb.break')} +{bank.stored}
      <span className="block font-bold">{releasePreview}</span>
    </button>}
  </div>
}

function Actions({ restHint, skipAttack, partnerHint, fullField, phase, endPlayLabel, selectedHand, selectedAttacker, guardTargeting, canPlay, canAttack, onNext }) {
  const { lang, t, cardName } = useLanguage()
  const en = lang === 'en'
  let hint
  if (phase === 'main') {
    if (selectedHand?.type === 'event') hint = t('battle.useEvent')
    else if (selectedHand && fullField) hint = t('battle.pendingFull')
    else if (partnerHint) hint = partnerHint
    else if (selectedHand) {
      const name = cardName(selectedHand).split(/[·:]/)[0]
      hint = en ? `Tap a + space to place ${name}.` : `点「＋」空格，让${name}上场。`
    } else if (restHint) hint = restHint
    else if (!canPlay && skipAttack) hint = en ? 'No plays or attacks available. End your turn.' : '没有能出的牌或能出击的伙伴，可以结束回合。'
    else if (!canPlay) hint = en ? 'No playable cards. Move to attack.' : '暂无可出的手牌，可以进入攻击。'
    else hint = en ? 'Choose a card from your hand.' : '选一张手牌出场。'
  } else if (phase === 'battle') {
    if (selectedAttacker && guardTargeting) {
      const messages = {
        forced: ['先攻击带盾标记的守护单位。', 'Target a guarding unit first.'],
        marked: ['可攻击守护单位，也可绕过守护攻击已标记目标。', 'Target a guard or a marked unit.'],
        bypass: ['精准切除可绕过守护，直接选择目标。', 'Precision Excision can bypass guards.'],
      }
      hint = messages[guardTargeting][en ? 1 : 0]
    } else if (selectedAttacker) hint = en ? 'Choose an enemy target.' : '点选敌方攻击目标。'
    else if (canAttack) hint = en ? 'Choose an ally to attack.' : '点一张己方卡发起攻击。'
    else hint = en ? 'No attacks left this turn.' : '本回合没有可攻击的卡。'
  } else return null
  return <div className="field-actions"><span role="status">{hint}</span>
    <button onClick={onNext}>{phase === 'main' ? endPlayLabel : t('battle.endTurn')}</button>
  </div>
}

function fieldColumns() {
  return `repeat(${MAX_FIELD_SLOTS}, minmax(0, 1fr))`
}

export const fieldGuideLayout = { id: 'field-guide', rarityTags: true, Toolbar, Leader, Resources, Actions, LessonBoard, LessonIllustration, fieldColumns }
