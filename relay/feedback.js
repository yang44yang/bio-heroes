// Independent of rooms, save data and WebSocket frames. One relay process per directory.
import { randomBytes, randomUUID } from 'node:crypto'
import { link, mkdir, open, readFile, readdir, rename, unlink } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { urgent } from './feedbackChannels.js'
import { isReportOrigin, validReport } from './lib/feedbackSchema.js'

export const inboxDir = process.env.BIO_FEEDBACK_DIR || join(homedir(), '.local/share/bio-heroes/feedback')
const retention = 90 * 86400000
const limit = 10000
const maxBytes = 4096
const fileFor = (dir, id) => join(dir, id + '.json')

export async function* reports(dir) {
  for (const file of await readdir(dir)) {
    if (!/^[0-9a-f-]{36}\.json$/.test(file)) continue
    try {
      const entry = JSON.parse(await readFile(join(dir, file), 'utf8'))
      if (validReport(entry.report) && file === entry.report.id + '.json') yield entry
    } catch (error) {
      if (error.code !== 'ENOENT') console.error('[feedback] unreadable record')
    }
  }
}

// Publish only complete files. link() cannot overwrite an existing id, even on concurrent retries.
async function store(dir, entry, replace = false) {
  const file = fileFor(dir, entry.report.id)
  const temp = join(dir, '.' + randomUUID() + '.tmp')
  const handle = await open(temp, 'wx', 0o600)
  try {
    await handle.writeFile(JSON.stringify(entry))
    await handle.sync()
    if (replace) await rename(temp, file)
    else await link(temp, file)
  } finally {
    await handle.close()
    await unlink(temp).catch(() => {})
  }
}

export function createInbox({ dir = inboxDir, channels = {}, now = Date.now } = {}) {
  const pending = new Map()
  const ids = new Set()
  let ready
  const processing = new Set()
  const destinations = Object.keys(channels)
  function queue(entry) {
    if (destinations.some(key => !entry.sent[key])) pending.set(entry.report.id, entry)
  }
  async function load() {
    await mkdir(dir, { recursive: true, mode: 0o700 })
    for await (const entry of reports(dir)) {
      ids.add(entry.report.id)
      queue(entry)
    }
  }
  function init() {
    ready ??= load().catch(err => { ready = undefined; throw err })
    return ready
  }
  async function expire() {
    await init()
    for await (const entry of reports(dir)) {
      if (now() - entry.created < retention) continue
      const id = entry.report.id
      pending.delete(id)
      await unlink(fileFor(dir, id))
      ids.delete(id)
    }
  }
  async function accept(report) {
    await init()
    if (ids.has(report.id)) {
      const existing = JSON.parse(await readFile(fileFor(dir, report.id), 'utf8'))
      return isDeepStrictEqual(existing.report, report) ? existing.ticket : null
    }
    if (ids.size >= limit) throw new Error('Inbox full')
    const entry = {
      report, ticket: 'BH-' + randomBytes(6).toString('hex').toUpperCase(),
      created: now(), sent: {}, retry: {},
    }
    try {
      await store(dir, entry)
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
      ids.add(report.id)
      return accept(report)
    }
    ids.add(report.id)
    queue(entry)
    return entry.ticket
  }

  // Acknowledgment never waits for external services. Rebuild the queue on restart.
  async function dispatch(key) {
    if (processing.has(key)) return
    processing.add(key)
    try {
      await init()
      const due = [...pending.values()].filter(e => !e.sent[key] && !(e.retry[key]?.at > now())
        && now() - e.created < retention)
      if (!due.length) return
      const first = due.find(e => urgent(e.report)) || due[0]
      const batch = key === 'phone' ? due.filter(e => ['category', 'version', 'screen', 'stage', 'phase']
        .every(field => e.report[field] === first.report[field])) : [first]
      let ok = true
      try { await channels[key](first, batch.length) }
      catch {
        ok = false
        console.warn('[feedback] delivery deferred', key, first.ticket)
      }
      for (const entry of batch) {
        if (ok) {
          entry.sent[key] = now()
          delete entry.retry[key]
        } else {
          const n = (entry.retry[key]?.n || 0) + 1
          entry.retry[key] = { n, at: now() + Math.min(3600, 15 * 2 ** (n - 1)) * 1000 }
        }
        await persist(entry)
      }
    } finally { processing.delete(key) }
  }
  // Serialize concurrent phone and Notion updates to the same receipt.
  let writing = Promise.resolve()
  function persist(entry) {
    const update = writing.then(async () => {
      const id = entry.report.id
      if (!pending.has(id)) return
      await store(dir, entry, true)
      if (destinations.every(key => entry.sent[key])) pending.delete(id)
    })
    writing = update.catch(() => {})
    return update
  }
  const deliver = () => Promise.all(destinations.map(dispatch))
  return { accept, deliver, expire }
}

function readBody(req) {
  return new Promise(resolve => {
    const chunks = []
    let bytes = 0
    req.setTimeout(10000, () => req.destroy())
    req.on('data', chunk => {
      bytes += chunk.length
      if (bytes > maxBytes) resolve({ status: 413 })
      else chunks.push(chunk)
    })
    req.on('error', () => resolve({ status: 400 }))
    req.on('end', () => {
      try { resolve({ report: JSON.parse(Buffer.concat(chunks).toString('utf8')) }) }
      catch { resolve({ status: 400 }) }
    })
  })
}

export function feedbackHandler(inbox, now = Date.now) {
  // Caddy is the only public ingress. Retain the peer address in memory for one minute only.
  const counts = new Map()
  let total = 0, reset = now() + 60000
  return async (req, res) => {
    const send = (code, ticket) => {
      res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify({ ok: !!ticket, ticket }))
    }
    const { origin, host } = req.headers
    const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) && origin?.startsWith('http://')
    if (req.method !== 'POST') return send(405)
    if (!isReportOrigin(origin) || (!local && origin !== 'https://' + host)) return send(403)
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'])) return send(415)
    if (now() >= reset) { counts.clear(); total = 0; reset = now() + 60000 }
    const ip = req.headers['x-forwarded-for']?.split(',').at(-1).trim() || req.socket.remoteAddress
    const count = counts.get(ip) || 0
    if (count >= 8 || total >= 60) return send(429)
    total++
    counts.set(ip, count + 1)
    if (Number(req.headers['content-length']) > maxBytes) return send(413)
    try {
      const { status, report } = await readBody(req)
      if (status || !validReport(report)) return send(status || 400)
      const ticket = await inbox.accept(report)
      return ticket ? send(200, ticket) : send(409)
    } catch {
      console.error('[feedback] unable to save report')
      return send(503)
    }
  }
}
