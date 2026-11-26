import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { ALL_DEX_CARDS } from '../src/data/dexSets.js'
import { TUTORIAL_LEVELS } from '../src/data/tutorialData.js'
import { cardArtId, getCardArt } from '../src/appearance/cardArt.js'

const signatures = new Set()
function asset(id) {
  const bytes = readFileSync(new URL('../src/appearance/watercolor/art/' + id + '.webp', import.meta.url))
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', id)
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', id)
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, id)
  return bytes
}
for (const card of ALL_DEX_CARDS) {
  const hash = createHash('sha256').update(asset(cardArtId(card.id))).digest('hex')
  assert(!signatures.has(hash), 'Collectible cards must have individual illustrations: ' + card.id)
  signatures.add(hash)
}
for (const level of TUTORIAL_LEVELS) {
  for (const card of [...level.getPlayerHand(), ...level.getEnemyField(), ...level.playerField(), ...(level.getPlayerSpDeck?.() || [])]) {
    if (card) asset(cardArtId(card.id))
  }
}
for (const [runtime, source] of Object.entries({
  phage_copy_123: 'bacteriophage_killer', ecoli_clone_summon_123: 'ecoli_thug', covid_clone: 'covid_invader',
  ant_soldier_summon_123: 'ant_soldier', jellyfish_stealth_split_0_split_1: 'jellyfish_stealth', spore_token: 'spore_token',
})) {
  asset(source)
  const image = { src: source }
  assert.equal(getCardArt({ art: { [source]: image } }, { id: runtime }), image)
  assert.equal(getCardArt({ art: {} }, { id: runtime }), undefined)
}
console.log(ALL_DEX_CARDS.length, 'unique collectible illustrations; lesson targets and summoned units resolved')
