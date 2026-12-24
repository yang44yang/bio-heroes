// Audit the current checkout in an isolated browser. Optionally keep the measured results with QA_OUT.
import { build } from 'vite'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { writeFile } from 'node:fs/promises'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const bundle = await build({
  configFile: false,
  logLevel: 'error',
  define: { 'process.env.NODE_ENV': '"production"' },
  // Use the same import.meta.glob transform as the game (including sound clips).
  build: {
    write: false, copyPublicDir: false,
    lib: {
      entry: fileURLToPath(new URL('./fixtures/skill-audit.js', import.meta.url)),
      name: 'SkillAudit', formats: ['iife'],
    },
  },
})
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', msg => { if (msg.type() === 'warning' && msg.text().includes('[skillTrigger]')) errors.push(msg.text()) })
  await page.setContent('<div id="app"></div>')
  await page.addScriptTag({ content: [bundle].flat().flatMap(result => result.output).find(chunk => chunk.isEntry).code })
  if (errors.length) throw Error(errors.join('\n'))
  const focus = ['death','shield','auras','colony'].find(name => process.argv.includes('--' + name))
  const { inventory, cases } = await page.evaluate(only => SkillAudit.run(only), focus ?? process.argv.includes('--settlement'))
  for (const row of inventory) {
    if (!row.registered) errors.push('Missing registry entry: ' + row.key)
  }
  const failed = cases.filter(c => !c.passed)
  const result = { inventory, cases, errors }
  if (process.env.QA_OUT) await writeFile(process.env.QA_OUT, JSON.stringify(result, null, 2) + '\n')
  console.log('Skill entries:', inventory.length, 'checks:', cases.length, 'mismatches:', failed.length)
  for (const c of failed) console.log(c.id, JSON.stringify(c.expected), '→', JSON.stringify(c.actual))
  for (const e of errors) console.error(e)
  if (errors.length || failed.length) process.exitCode = 1
} finally {
  await browser.close()
}
