import cards from './cards.js'

// 只用于 2-1 的对手。沿用蛀牙菌插图与科普，不进图鉴、抽卡池或联机卡库。
// 攻击和生命与第二课病原兵相同，避免普通蛀牙菌的酸蚀和高反击伤害。
const cavity = cards.find(card => card.id === 'cavity_bacteria')
const recruit = { ...cavity, atk: 800, hp: 1500 }

export const cavityOpening = [
  { ...recruit, id: 'cavity_scout', name: '小蛀牙菌', nameEn: 'Little Cavity Bacterium', cost: 1, skills: [] },
  {
    ...recruit, id: 'cavity_guard', name: '蛀牙守卫', nameEn: 'Cavity Guard', cost: 2,
    skills: [{
      type: 'guard', name: '守护', nameEn: 'Guard',
      description: '守护队友。普通攻击必须先打守卫。',
      descriptionEn: 'Protects teammates. Normal attacks must target a guard first.',
    }],
  },
]
