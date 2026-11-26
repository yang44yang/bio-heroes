import React from 'react'
import { useLanguage } from '../../i18n/LanguageContext'
import LessonBoard, { LessonIllustration } from './LessonBoard'
import './battle-layout.css'

function Toolbar({ turn, phase, streak, enemyHand, muted, onSound, onLog, onRestart, onExit }) {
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
        <button onClick={onSound}>{muted ? (en ? 'Sound on' : '开启声音') : (en ? 'Mute' : '静音')}</button>
        {onRestart && <button onClick={onRestart}>{t('battle.restart.confirm')}</button>}
        <button onClick={onExit}>{en ? 'Leave battle' : '退出战斗'}</button>
      </div>
    </details>
  </div>
}

function Leader({ isEnemy, title, hp, maxHp, bank, targetable, onAttack }) {
  const { lang } = useLanguage()
  const en = lang === 'en'
  const side = isEnemy ? (en ? 'Enemy' : '敌方') : (en ? 'Ally' : '我方')
  return <div className="field-leader" data-side={isEnemy ? 'enemy' : 'player'}>
    <span>{side}</span><strong>{title || (isEnemy ? (en ? 'Opponent' : '对手') : (en ? 'My team' : '我的队伍'))}</strong>
    {targetable && <button onClick={e => { e.stopPropagation(); onAttack() }}>{en ? 'Target leader' : '攻击主将'}</button>}
    <span className="field-vital" title={hp+' / '+maxHp}>♡ {hp.toLocaleString()}</span>
    {bank && <span>{bank.intact ? (en ? 'Bank ' : '蓄能 ') + bank.stored : (en ? 'Bank broken' : '蓄能已破')}</span>}
    <progress aria-label={side+(en ? ' HP' : '生命')} value={Math.max(0,hp)} max={maxHp}/>
  </div>
}

function Actions({ phase, selectedHand, selectedAttacker, canPlay, canAttack, onNext }) {
  const { lang, t, cardName } = useLanguage()
  const en = lang === 'en'
  let hint
  if (phase === 'main') {
    if (selectedHand?.type === 'event') hint = t('battle.useEvent')
    else if (selectedHand) {
      const name = cardName(selectedHand).split(/[·:]/)[0]
      hint = en ? `Place ${name} in an ally slot.` : `已选${name}，点我方阵位。`
    } else if (!canPlay) hint = en ? 'No playable cards. Move to attack.' : '暂无可出的手牌，可以进入攻击。'
    else hint = en ? 'Choose a card from your hand.' : '选一张手牌出场。'
  } else if (phase === 'battle') {
    if (selectedAttacker) hint = en ? 'Choose an enemy target.' : '点选敌方攻击目标。'
    else if (canAttack) hint = en ? 'Choose an ally to attack.' : '点一张己方卡发起攻击。'
    else hint = en ? 'No attacks left this turn.' : '本回合没有可攻击的卡。'
  } else return null
  return <div className="field-actions"><span role="status">{hint}</span>
    <button onClick={onNext}>{phase === 'main' ? (en ? 'Attack →' : '进入攻击 →') : t('battle.endTurn')}</button>
  </div>
}

function fieldColumns(player, enemy) {
  return player.map((unit, i) => unit?.currentHp > 0 || enemy[i]?.currentHp > 0
    ? 'minmax(44px, 1.7fr)' : 'minmax(44px, .8fr)').join(' ')
}

export const fieldGuideLayout = { id: 'field-guide', Toolbar, Leader, Actions, LessonBoard, LessonIllustration, fieldColumns }
