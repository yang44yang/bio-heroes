import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gameHelp } from '../src/data/gameHelp.js'
import { DECK_SIZE, STARTING_HAND } from '../src/data/deckRules.js'

const topics = ['title', 'campaign', 'encounter', 'tutorial', 'starter', 'deckBuilder', 'borrow', 'manage', 'edit',
  'opening', 'play', 'attack', 'battle', 'collection', 'gacha', 'daily', 'pvp', 'oceanLoadout', 'ocean', 'testArena']
for (const lang of ['zh', 'en']) {
  const t = JSON.parse(readFileSync(new URL('../src/i18n/' + lang + '.json', import.meta.url)))
  const guide = topic => gameHelp(topic, lang)
  const { questions } = guide('title')
  const headings = new Set()
  for (const topic of topics) {
    const { title, lead, steps, related } = guide(topic)
    assert(!headings.has(title), topic + ' should have its own help')
    headings.add(title)
    assert(lead && steps.length && steps.every(Boolean))
    assert.equal(new Set(related).size, related.length)
    for (const key of related) assert(questions[key], topic + ' links to missing FAQ ' + key)
    if (lang === 'en') assert.doesNotMatch(JSON.stringify(guide(topic)), /[\u4e00-\u9fff]/)
  }
  for (const [question, answer] of Object.values(questions)) assert(question && answer)
  for (const key of ['tutorial.endTurn', 'battle.enterAttack', 'battle.endTurn']) {
    assert(guide('title').steps.join(' ').includes(t[key]), 'Home help must match ' + key)
  }
  for (const topic of ['opening', 'starter']) {
    const { lead, steps } = guide(topic)
    assert([lead, ...steps].join(' ').includes(t['mulligan.skip']))
  }
  assert(questions.cards[1].includes(String(DECK_SIZE)))
  assert(questions.cards[1].includes(String(STARTING_HAND)))
  assert(questions.target[1].includes(t['battle.enterAttack']))
}
console.log('PASS contextual help, linked questions and current controls in both languages')
