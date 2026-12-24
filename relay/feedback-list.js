// Operator-only. No public listing or lookup endpoint.
import { watch } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { inboxDir, reports } from './feedback.js'
import { summary } from './feedbackChannels.js'

const arg = process.argv[2]
const seen = new Set()
function show(entry) {
  if (seen.has(entry.ticket)) return
  seen.add(entry.ticket)
  const sent = Object.keys(entry.sent).join(',') || '—'
  const retry = Object.keys(entry.retry).join(',') || '—'
  console.log(new Date(entry.created).toISOString(), summary(entry), '已推送', sent, '待重试', retry)
  if (arg === entry.ticket) console.log(JSON.stringify(entry.report.message))
}

if (arg === '--watch') {
  watch(inboxDir, async (_, file) => {
    if (!/^[0-9a-f-]{36}\.json$/.test(file)) return
    try { show(JSON.parse(await readFile(join(inboxDir, file), 'utf8'))) }
    catch { /* expired or replaced */ }
  })
}
const recent = []
for await (const entry of reports(inboxDir)) {
  if (arg && arg !== '--watch') {
    if (entry.ticket === arg) show(entry)
  } else {
    recent.push(entry)
    recent.sort((a, b) => b.created - a.created)
    if (recent.length > 20) recent.pop()
  }
}
recent.reverse().forEach(show)
