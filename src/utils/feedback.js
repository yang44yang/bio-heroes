// Explicit allowlist. The report must never contain a save, a room link or a battle snapshot.
import { validReport } from '../../relay/lib/feedbackSchema.js'
export { categories, MAX_MESSAGE, isReportOrigin } from '../../relay/lib/feedbackSchema.js'

const DRAFT = 'bio-heroes-feedback-draft'

export function captureContext({ screen, stage, turn, phase }) {
  const entry = document.querySelector('script[type="module"][src]')?.getAttribute('src') || ''
  const version = entry.match(/\/index-([a-zA-Z0-9_-]{8,16})\.js$/)?.[1] || 'local'
  const shortSide = Math.min(window.innerWidth, window.innerHeight)
  const device = shortSide < 600 ? 'phone' : navigator.maxTouchPoints > 0 ? 'tablet' : 'desktop'
  const theme = document.documentElement.dataset.uiTheme === 'watercolor' ? 'watercolor' : 'classic'
  return { screen, stage: stage || '', turn: turn || 0, phase: phase || '', theme, version, device }
}

export function readDraft() {
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT))
    if (draft) {
      const { id, category, message, context, created } = draft
      if (Number.isFinite(created) && created <= Date.now() && Date.now() - created < 7 * 86400000
        && Object.keys(context || {}).length === 7 && validReport({ id, category, message, ...context })) {
        return { id, category, message, context, created }
      }
      localStorage.removeItem(DRAFT)
    }
  } catch { /* 有些浏览器不允许本地存储。 */ }
  return null
}

export function forgetDraft(id) {
  try {
    if (readDraft()?.id === id) localStorage.removeItem(DRAFT)
  } catch { /* 同一编号重试不会重复登记。 */ }
}

export function keepDraft(report) {
  try {
    localStorage.setItem(DRAFT, JSON.stringify(report))
    return true
  } catch { return false }
}

export async function submitReport({ id, category, message, context }) {
  const { screen, stage, phase, turn, theme, version, device } = context
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 10000)
  try {
    const response = await fetch('/api/feedback', {
      method: 'POST', signal: controller.signal, redirect: 'error', credentials: 'omit',
      referrerPolicy: 'origin', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, category, message, screen, stage, phase, turn, theme, version, device }),
    })
    if (!response.ok) throw new Error(response.status === 429 ? 'limit' : 'failed')
    const data = await response.json()
    if (!data.ok || !/^BH-[A-F0-9]{12}$/.test(data.ticket)) throw new Error('failed')
    return data.ticket
  } finally { clearTimeout(timeout) }
}
