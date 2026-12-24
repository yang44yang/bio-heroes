// Local HTTP boundary + real private store + fake third-party transports. No external credentials.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, readdir, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { createInbox, feedbackHandler, reports } from '../relay/feedback.js'
import { feedbackChannels } from '../relay/feedbackChannels.js'
import { keepDraft, readDraft, forgetDraft, submitReport } from '../src/utils/feedback.js'
import { collectSaveData } from '../src/utils/saveManager.js'

const context = {
  screen: 'battle', stage: '2-1', turn: 2, phase: 'target',
  theme: 'watercolor', version: 'z8_Bw-7c', device: 'phone',
}
const draft = { id: randomUUID(), category: 'stuck', message: 'QA 昆虫', context, created: Date.now() }
const report = { id: draft.id, category: draft.category, message: draft.message, ...context }
const storage = new Map([['bio-heroes-economy', '{"collection":{"ant_soldier":3}}']])
Object.defineProperty(globalThis, 'localStorage', { value: {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key),
} })
assert(keepDraft(draft))
assert.deepEqual(readDraft(), draft)
assert(!JSON.stringify(collectSaveData()).includes('QA'))
forgetDraft(randomUUID())
assert(readDraft())
forgetDraft(report.id)
assert.equal(readDraft(), null)
for (const invalid of [{ created: 0 }, { context: { ...context, roomCode: 'omit' } }, { context: { ...context, turn: {} } }]) {
  keepDraft({ ...draft, ...invalid })
  assert.equal(readDraft(), null)
}
assert.equal(storage.size, 1)
globalThis.fetch = async (path, options) => {
  assert.equal(path, '/api/feedback')
  assert.equal(options.credentials, 'omit')
  assert.equal(options.referrerPolicy, 'origin')
  assert.deepEqual(JSON.parse(options.body), report)
  return Response.json({ ok: true, ticket: 'BH-123456ABCDEF' })
}
assert.equal(await submitReport({ ...draft, context: { ...context, hand: [], roomCode: 'omit' } }), 'BH-123456ABCDEF')
globalThis.fetch = () => Response.json({ ok: true })
await assert.rejects(submitReport(draft), /failed/)
globalThis.fetch = () => Response.json({}, { status: 429 })
await assert.rejects(submitReport(draft), /limit/)

const dir = await mkdtemp(join(tmpdir(), 'bio-feedback-'))
let clock = Date.now()
const now = () => clock
const host = 'bio.impermanence.cc'
async function post(handler, body, headers = {}, method = 'POST') {
  const bytes = Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))
  const req = Readable.from([bytes.subarray(0, 3), bytes.subarray(3)])
  req.setTimeout = () => {}
  req.method = method
  req.headers = { host, origin: 'https://' + host, 'content-type': 'application/json', ...headers }
  req.socket = { remoteAddress: '127.0.0.1' }
  const res = {
    writeHead(code, headers) { this.code = code; assert.equal(headers['Cache-Control'], 'no-store') },
    end(body) { this.data = JSON.parse(body) },
  }
  await handler(req, res)
  assert(!JSON.stringify(res.data).includes('QA'))
  return res
}
try {
  const box = createInbox({ dir, now })
  const receive = feedbackHandler(box, now)
  const attempts = await Promise.all([post(receive, report), post(receive, report)])
  const { ticket } = attempts[0].data
  assert.match(ticket, /^BH-[0-9A-F]{12}$/)
  for (const res of attempts) assert.deepEqual(res.data, { ok: true, ticket })
  const other = 'bio.socialcontract.capital'
  assert.equal((await post(receive, report, { host: other, origin: 'https://' + other })).data.ticket, ticket)
  assert.equal((await post(receive, { ...report, message: 'different' })).code, 409)
  assert.equal((await readdir(dir)).length, 1)
  assert.equal((await stat(join(dir, report.id + '.json'))).mode & 0o777, 0o600)
  assert.equal((await post(receive, report, {}, 'GET')).code, 405)
  assert.equal((await post(receive, report, { origin: 'null' })).code, 403)
  assert.equal((await post(receive, report, { origin: 'https://' + other })).code, 403)
  assert.equal((await post(receive, report, { origin: 'https://example.org', host: 'example.org' })).code, 403)
  assert.equal((await post(receive, report, { 'content-type': 'text/plain' })).code, 415)
  assert.equal((await post(receive, 'x'.repeat(4100))).code, 413)
  for (const bad of ['bad', null, { hand: [] }, { ...report, id: '../x' }, { ...report, turn: -1 },
    { ...report, screen: 'private' }, { ...report, rawSave: '{}' }, { ...report, message: '字'.repeat(241) }]) {
    assert.equal((await post(feedbackHandler(box), bad)).code, 400)
  }
  const limited = feedbackHandler(box, now)
  for (let i = 0; i < 8; i++) assert.equal((await post(limited, report)).code, 200)
  assert.equal((await post(limited, report)).code, 429)
  clock += 60000
  assert.equal((await post(limited, report)).code, 200)
  const fails = feedbackHandler({ accept() { throw new Error('disk full') } })
  assert.deepEqual((await post(fails, report)).data, { ok: false })

  await box.accept({ ...report, id: randomUUID(), message: 'QA 同场景' })
  const delivered = [], pages = new Set()
  let queries = 0, creates = 0
  const mock = async (url, options) => {
    const data = JSON.parse(options.body)
    assert(!options.body.includes('QA'))
    if (url.startsWith('https://qyapi.weixin.qq.com/')) {
      delivered.push(data.text.content)
      return Response.json({ errcode: 0 })
    }
    assert(url.startsWith('https://api.notion.com/v1/'))
    if (url.endsWith('/query')) {
      queries++
      assert.equal(data.filter.property, '反馈编号')
      return Response.json({ results: pages.has(data.filter.rich_text.equals) ? [{ id: 'page' }] : [] })
    }
    assert.equal(data.parent.data_source_id, 'source')
    assert.equal(data.properties.Priority.select.name, '🟠 High')
    pages.add(data.properties.反馈编号.rich_text[0].text.content)
    creates++
    if (creates === 1) throw new Error('response lost')
    return Response.json({ id: 'page' })
  }
  assert.deepEqual(feedbackChannels({}), {})
  const channels = feedbackChannels({ BIO_WECOM_KEY: 'demo', BIO_NOTION_TOKEN: 'demo', BIO_NOTION_SOURCE: 'source' }, mock)
  const queue = createInbox({ dir, now, channels })
  await Promise.all([queue.deliver(), queue.deliver()])
  assert.equal(delivered.length, 1)
  assert.match(delivered[0], /同类共 2 条/)
  assert.equal(queries, 1)
  const resumed = createInbox({ dir, now, channels })
  await resumed.deliver()
  assert.equal(creates, 2)
  clock += 16000
  await resumed.deliver()
  assert.equal(queries, 3)
  assert.equal(creates, 2)
  assert.equal(delivered.length, 1)
  for await (const entry of reports(dir)) {
    assert(entry.sent.notion && entry.sent.phone)
    assert.deepEqual(entry.retry, {})
  }
  const tg = feedbackChannels({ BIO_TELEGRAM_TOKEN: 'demo', BIO_TELEGRAM_CHAT: 'chat' }, async (url, options) => {
    assert.equal(url, 'https://api.telegram.org/botdemo/sendMessage')
    assert.equal(JSON.parse(options.body).chat_id, 'chat')
    assert(!options.body.includes('QA'))
    return Response.json({ ok: false })
  })
  await assert.rejects(tg.phone({ ticket, report }), /push failed/)
  clock += 91 * 86400000
  await resumed.expire()
  assert.equal((await readdir(dir)).length, 0)
  console.log('PASS drafts, privacy, origin, receipts, limits, channel retries after restart and expiration')
} finally {
  await rm(dir, { recursive: true, force: true })
}
