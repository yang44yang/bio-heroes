import assert from 'node:assert/strict'
import { ALL_DEX_CARDS } from '../src/data/dexSets.js'
import { chineseGameText, rarityName, cardTagName } from '../src/i18n/gameCopy.js'

for (const card of ALL_DEX_CARDS) {
  for (const tag of card.tags || []) {
    assert.match(cardTagName(tag, 'zh'), /\p{Script=Han}/u, tag)
  }
  for (const text of [card.effectDescription, ...(card.skills || []).map(skill => skill.description)].filter(Boolean)) {
    assert.doesNotMatch(chineseGameText(text), /(?<![a-z])(?:HP|ATK|cost|SP|R)(?![a-z])/i, card.id)
  }
}
assert.equal(chineseGameText('ATK -500，损失 500HP'), '攻击 -500，损失 500生命')
assert.equal(chineseGameText('SP 卡组已空'), '觉醒卡组已空')
assert.equal(chineseGameText('global_warming atk -500'), '全球变暖 攻击 -500')
assert.equal(chineseGameText('清除了 immune_tech 状态'), '清除了 免疫科技伤害 状态')
assert.equal(chineseGameText('CAR-T细胞与CRISPR'), 'CAR-T细胞与CRISPR')
assert.equal(rarityName('SP', 'zh'), '觉醒')
assert.equal(rarityName('SP', 'en'), 'SP')
assert.equal(cardTagName('insect', 'zh'), '昆虫')
console.log('PASS Chinese rules copy, rarity labels and all catalog tags')
