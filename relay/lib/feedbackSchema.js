// Shared by the form and the HTTP handler. Never serialize arbitrary game state.
export const categories = ['stuck', 'reward', 'connection', 'display', 'other']
export const MAX_MESSAGE = 240
// Static mirrors and standalone demos do not have an inbox.
export function isReportOrigin(origin) {
  return origin === 'https://bio.impermanence.cc' || origin === 'https://bio.socialcontract.capital'
    || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
}

const fields = ['id', 'category', 'message', 'screen', 'stage', 'turn', 'phase', 'theme', 'device', 'version']

export function validReport(r) {
  return !!r && fields.length === Object.keys(r).length && fields.every(key => Object.hasOwn(r, key))
    && typeof r.id === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(r.id)
    && categories.includes(r.category) && typeof r.message === 'string' && r.message.length <= MAX_MESSAGE
    && !/[\x00-\x08\x0b-\x1f\x7f]/.test(r.message)
    && ['home', 'tutorial', 'battle', 'lobby', 'online', 'error'].includes(r.screen)
    && typeof r.stage === 'string' && (!r.stage || /^[1-5]-[1-9]$/.test(r.stage))
    && Number.isInteger(r.turn) && r.turn >= 0 && r.turn <= 9999
    && ['', 'guide', 'intro', 'play', 'place', 'target', 'main', 'attack', 'mulligan', 'waiting', 'result'].includes(r.phase)
    && ['classic', 'watercolor'].includes(r.theme)
    && ['phone', 'tablet', 'desktop'].includes(r.device)
    && typeof r.version === 'string' && /^(local|[a-zA-Z0-9_-]{8,16})$/.test(r.version)
}
