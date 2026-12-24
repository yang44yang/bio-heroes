import React, { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { captureContext, categories, forgetDraft, isReportOrigin, keepDraft, MAX_MESSAGE, readDraft, submitReport } from '../utils/feedback'
import './feedback.css'

// ErrorBoundary renders outside the language provider, so the form also works on its own.
const labels = {
  stuck: ['点不动', 'Stuck'], reward: ['卡牌或奖励不对', 'Cards or rewards'],
  connection: ['联机断了', 'Disconnected'], display: ['画面不对', 'Display'], other: ['其他', 'Other'],
  home: ['营地', 'Camp'], battle: ['战斗', 'Battle'], tutorial: ['教学', 'Lesson'],
  error: ['游戏出错', 'Game error'], lobby: ['联机大厅', 'Lobby'], online: ['联机', 'Multiplayer'], guide: ['入门指引', 'Guide'],
  intro: ['介绍', 'Intro'], main: ['出牌', 'Play'], attack: ['攻击', 'Attack'], target: ['选目标', 'Aiming'],
  place: ['放牌', 'Placing'], waiting: ['等待', 'Waiting'], mulligan: ['换牌', 'Opening hand'],
  result: ['结算', 'Results'], play: ['练习', 'Practice'], classic: ['经典', 'Classic'],
  watercolor: ['水彩', 'Watercolor'], phone: ['手机', 'Phone'], tablet: ['平板', 'Tablet'], desktop: ['电脑', 'Desktop'],
}

function ReportForm({ en, context, onClose }) {
  const dialog = useRef(null)
  const busy = useRef(false)
  const [saved, setSaved] = useState(readDraft)
  const [category, choose] = useState(saved?.category || '')
  const [message, edit] = useState(saved?.message || '')
  const [status, setStatus] = useState('')
  const [ticket, setTicket] = useState('')
  const pending = status === 'sending'
  const retry = saved && saved.category === category && saved.message === message.trim()
  const t = (zh, english) => en ? english : zh
  const label = key => labels[key]?.[en ? 1 : 0]
  const info = saved?.context || context
  const details = [label(info.screen), info.stage, info.turn && t('第 ' + info.turn + ' 回合', 'Turn ' + info.turn),
    label(info.phase), label(info.theme), label(info.device), info.version].filter(Boolean).join(' · ')
  useLayoutEffect(() => {
    const panel = dialog.current
    panel.showModal()
    return () => panel.close()
  }, [])

  function discard() {
    forgetDraft(saved.id)
    setSaved(null)
    choose('')
    edit('')
    setStatus('')
  }

  async function send(event) {
    event.preventDefault()
    if (busy.current || !category || ticket) return
    busy.current = true
    setStatus('sending')
    let persisted = false
    try {
      const text = message.trim()
      const report = retry ? saved : { id: crypto.randomUUID(), category, message: text, context: info, created: Date.now() }
      setSaved(report)
      persisted = keepDraft(report)
      const receipt = await submitReport(report)
      forgetDraft(report.id)
      setTicket(receipt)
      setStatus('')
    } catch (error) {
      setStatus(!persisted ? 'unsaved' : error.message === 'limit' ? 'limit' : 'failed')
    } finally { busy.current = false }
  }

  const close = () => { if (!busy.current) onClose() }
  return createPortal(
    <dialog className="feedback-dialog" aria-labelledby="feedback-title" ref={dialog}
      onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}
      onCancel={e => { e.preventDefault(); close() }}>
      <form onSubmit={send}>
        <header><h2 id="feedback-title">{t('反馈问题', 'Report a problem')}</h2>
          <button type="button" disabled={pending} aria-label={t('关闭反馈', 'Close report')} onClick={close}>×</button>
        </header>
        {ticket ? <div role="status" className="feedback-done">
          <strong>{t('收到了，谢谢你！', 'Thanks, we got it!')}</strong>
          <p>{t('反馈编号', 'Report ID')} <b>{ticket}</b></p>
          <button className="feedback-send" type="button" onClick={close}>{t('返回游戏', 'Back to game')}</button>
        </div> : <>
          {saved && !pending && <div className="feedback-draft">
            <span>{t('上次的反馈还没确认收到', 'Unconfirmed report')}</span>
            <button type="button" onClick={discard}>{t('删除草稿', 'Delete draft')}</button>
          </div>}
          <fieldset disabled={pending}>
            <legend>{t('哪里不对劲？', 'What happened?')}</legend>
            <div className="feedback-options">{categories.map(key =>
              <label key={key}><input type="radio" name="issue" value={key} checked={category === key}
                onChange={() => choose(key)}/>{label(key)}</label>)}</div>
            <label className="feedback-message">{t('想再说一句吗？（选填）', 'Anything else? (optional)')}
              <textarea rows="2" maxLength={MAX_MESSAGE} value={message} onChange={e => edit(e.target.value)}
                placeholder={t('比如：我点了蚂蚁，没看到空格', 'Example: I tapped Ant but saw no spaces')}/>
            </label>
          </fieldset>
          <p>{t('发给游戏开发者。别填姓名、电话或房间码。不会上传存档、手牌或截图。', 'Sent to the game team. Leave out names, contact details and room codes. No saves, hands or screenshots are sent.')}</p>
          <p className="feedback-info">{t('同时发送', 'Included')} · {details}</p>
          {context.screen === 'online' && context.phase !== 'result' && <p>{t('联机对局还在继续。', 'The match is still running.')}</p>}
          {status && !pending && <p role="alert">{status === 'unsaved'
            ? t('没能确认收到，也无法保存草稿。请在这里重试。', 'Could not confirm or save. Retry here.')
            : status === 'limit' ? t('发得太快了。草稿已保存，请稍后重试。', 'Draft saved. Please wait and retry.')
            : t('还没确认收到。草稿保存在这台设备上，联网后点重试。', 'Not confirmed. Your draft is on this device. Retry when online.')}</p>}
          <button className="feedback-send" type="submit" disabled={pending || !category}>
            {pending ? t('正在发送…', 'Sending…') : retry ? t('重试发送', 'Retry') : t('发送反馈', 'Send report')}
          </button>
        </>}
      </form>
    </dialog>, document.body)
}

export default function FeedbackButton({ lang = 'zh', className = '', compact, icon, ...location }) {
  const [context, setContext] = useState(null)
  if (!isReportOrigin(window.location.origin)) return null
  const en = lang === 'en'
  const title = en ? 'Report a problem' : '反馈问题'
  return <>
    <button type="button" className={'feedback-open ' + className} aria-label={title}
      aria-haspopup="dialog" onClick={() => setContext(captureContext(location))}>
      {icon}{compact ? (en ? 'Report' : '反馈') : title}
    </button>
    {context && <ReportForm en={en} context={context} onClose={() => setContext(null)} />}
  </>
}
