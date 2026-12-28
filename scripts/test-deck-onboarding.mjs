// Render the real deck selection screen with disposable save data.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { runInThisContext } from 'node:vm'
import { buildSync } from 'esbuild'
import { STARTER_COLLECTION, STARTER_EVENT_CARDS } from '../src/data/starterPack.js'
import { DECKS_STORAGE_KEY, DRAFTS_KEY } from '../src/utils/decks.js'
import { starterDeck } from '../src/utils/starterDeck.js'

const bundle = buildSync({
  stdin: {
    contents: `
      import React from 'react'
      import {renderToStaticMarkup} from 'react-dom/server'
      import {LanguageProvider} from './i18n/LanguageContext'
      import DeckBuilder from './components/DeckBuilder'
      export function render(props) {
        return renderToStaticMarkup(<LanguageProvider><DeckBuilder {...props}/></LanguageProvider>)
      }
    `,
    resolveDir: resolve('src'), loader: 'jsx',
  },
  loader: { '.css': 'empty', '.webp': 'dataurl' },
  define: { 'import.meta.env.DEV': 'false' },
  platform: 'node', packages: 'external', bundle: true, write: false, format: 'cjs',
})
const mod = { exports: {} }
runInThisContext('(function(require,module){' + bundle.outputFiles[0].text + '\n})')(createRequire(import.meta.url), mod)
const collection = Object.fromEntries([...STARTER_COLLECTION, ...STARTER_EVENT_CARDS].map(id => [id, 1]))
const first = { starterStage: 'stage_2_1', collection }
function view(props, { lang = 'zh', decks = [], drafts = [] } = {}) {
  const saved = { 'bio-heroes-lang': lang, [DECKS_STORAGE_KEY]: JSON.stringify(decks), [DRAFTS_KEY]: JSON.stringify(drafts) }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: key => saved[key] ?? null } })
  return mod.exports.render(props)
}

const start = view(first)
assert(start.includes('用推荐的牌开始'), 'First battle should not require building a deck')
assert.match(start, /挑战蛀牙军团[\s\S]*data-starter-deck="stage_2_1"[\s\S]*卡组是什么？[\s\S]*我想自己选牌/)
assert.doesNotMatch(start, /空卡组|新建/)
assert.match(view(first, { lang: 'en' }), /What is a deck\?/)
assert.match(view({ ...first, collection: { bee_worker: 1 } }), /只用这一场/)
assert.match(view(first, { decks: [{ ...starterDeck('free', collection), name: '个人队伍' }] }), /只用这一场[\s\S]*个人队伍/)
assert.match(view(first, { drafts: [{ main: ['bee_worker'], sp: [] }] }), /继续编辑草稿/)
assert.match(view({ ...first, starterStage: 'stage_2_2' }), /血小板/)
assert.match(view({ ...first, starterStage: 'free' }), /一键组卡/)
const manage = view({ ...first, manageOnly: true, starterStage: 'free' })
assert.match(manage, /回到营地[\s\S]*新建/)
assert.doesNotMatch(manage, /用推荐的牌开始|一键组卡/)
console.log('PASS first deck, saved team, draft, borrowed cards, stage, free battle and management')
