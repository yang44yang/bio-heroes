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
      import DeckRecommendations, { deckOptions } from './components/DeckRecommendations'
      import cards from './data/cards'
      import eventCards from './data/eventCards'
      export function render(props) {
        return renderToStaticMarkup(<LanguageProvider><DeckBuilder {...props}/></LanguageProvider>)
      }
      export function options(owned, props = {}) {
        const pool = [...cards, ...eventCards].filter(c => owned[c.id])
        return renderToStaticMarkup(<LanguageProvider><DeckRecommendations options={deckOptions(pool, [])}
          mainCount={0} spCount={0} {...props}/></LanguageProvider>)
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
assert.match(view({ ...first, starterStage: 'free' }), /不知道怎么选牌[\s\S]*用推荐的牌开始[\s\S]*一键组卡[\s\S]*新建/)
const manage = view({ ...first, manageOnly: true, starterStage: 'free' })
assert.match(manage, /点「新建」[\s\S]*点「推荐一」[\s\S]*回到营地/)
assert.doesNotMatch(manage, /用推荐的牌开始|一键组卡/)
assert.match(view({ manageOnly: true, collection: { ...collection, flu_virus: 0 } }), /再点「推荐二」/)
assert.doesNotMatch(view({ manageOnly: true, collection: {} }), /再点「推荐/)
const { options } = mod.exports
const full = options(collection)
assert.match(full, /直接点「推荐一」[\s\S]*推荐一 · 进攻队[\s\S]*推荐二 · 守护队/)
assert.equal((full.match(/data-recommend=/g) || []).length, 2)
assert.doesNotMatch(full, /disabled|用已有卡补齐主卡组/)
const partial = options({ ...collection, flu_virus: 0 })
assert.match(partial, /直接点「推荐二」[\s\S]*data-recommend="attack"[^>]*disabled[\s\S]*还差 1 张/)
assert.match(partial, /data-recommend="guard"[^>]*data-primary="true"/)
const sparse = options({ bee_worker: 1 })
assert.equal((sparse.match(/disabled=/g) || []).length, 2)
assert.doesNotMatch(sparse, /直接点|保存并出战/)
assert.match(sparse, /用已有卡补齐主卡组/)
assert.match(options(collection, { mainCount: 1 }), /还差 24 张[\s\S]*用已有卡补齐主卡组/)
assert.match(options(collection, { mainCount: 25, selected: 'attack' }), /已选好 25 张主卡[\s\S]*保存这套牌/)
assert.match(options(collection, { mainCount: 25, selected: 'guard', canBattle: true }), /保存并出战/)
view(first, { lang: 'en' })
assert.match(options(collection), /Tap Team 1[\s\S]*Team 1 · Attack[\s\S]*Team 2 · Guard/)
console.log('PASS first deck, saved team, draft, borrowed cards, stage, free battle, management and recommendations')
