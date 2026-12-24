// Bio Heroes 教学关卡数据
// Sprint 21: 3 基础 + 2 进阶教学关卡
//
// ☠️ 提示气泡的箭头方向**不在这里**：曾有 54 个手写 arrow 字段，组件 0 处引用（纯装饰性死字段），
//    而且已经和布局漂移了（hand_card_0 标 'up'，可那一步气泡在屏幕顶部、手牌在最底部 —— 指反）。
//    现在方向由 TutorialScreen 量「被高亮元素 vs 气泡」的相对位置得出，改布局自动跟着对。
//    别把方向写回数据（守卫 ③-11 会判红）。

// ⚠️ 相对 import 必须带 .js：Vite 两种写法都认，Node ESM 只认显式扩展名 ——
//    漏了就等于把本文件锁在 npm test 之外（scripts/test-tutorial-solvable.mjs 要 import 它）。
import cards from './cards.js'
import { ENERGY_CAP, MAX_FIELD_SLOTS } from './deckRules.js'
import eventCards from './eventCards.js'
import spCards from './spCards.js'

const cardById = (id) => {
  const c = cards.find(c => c.id === id)
    || eventCards.find(c => c.id === id)
    || spCards.find(c => c.id === id)
  if (!c) throw new Error(`Tutorial card not found: ${id}`)
  return { ...c, baseAtk: c.atk, currentHp: c.hp, maxHp: c.hp, statuses: [], uid: `tut_${id}_${Math.random().toString(36).slice(2, 6)}` }
}

// 生成一张基于真实卡牌但覆盖部分属性的教学用卡（保留外观/技能，降低伤害）
const tutorialCard = (id, atkOverride = null, hpOverride = null) => {
  const c = cards.find(c => c.id === id)
    || eventCards.find(c => c.id === id)
    || spCards.find(c => c.id === id)
  if (!c) throw new Error(`Tutorial card not found: ${id}`)
  const atk = atkOverride ?? c.atk
  const hp = hpOverride ?? c.hp
  return { ...c, atk, hp, currentHp: hp, maxHp: hp, statuses: [], uid: `tut_${id}_${Math.random().toString(36).slice(2, 6)}` }
}

// 生成一张自定义弱卡（教程对手用）
const weakCard = (name, atk, hp, faction = 'pathogen', nameEn = name, idName = name) => ({
  id: `tut_weak_${idName}`,
  name,
  nameEn,
  type: 'character',
  faction,
  cost: 1,
  rarity: 'R',
  atk,
  hp,
  currentHp: hp,
  maxHp: hp,
  skills: [],
  statuses: [],
  uid: `tut_weak_${Math.random().toString(36).slice(2, 8)}`,
})

// 生成一张带技能的自定义弱卡（教程守护敌人用）
const weakCardWithSkills = (name, atk, hp, faction, nameEn, skills) => ({
  id: `tut_weak_${name}`,
  name,
  nameEn,
  type: 'character',
  faction,
  cost: 1,
  rarity: 'R',
  atk,
  hp,
  currentHp: hp,
  maxHp: hp,
  skills,
  statuses: [],
  uid: `tut_weak_${Math.random().toString(36).slice(2, 8)}`,
})

// ================================================================
// 关卡1（基础 1/3）：第一次战斗 — 只教出牌和攻击
// ================================================================
export const LEVEL_1 = {
  id: 1,
  title: '第一次战斗',
  titleEn: 'First Battle',
  icon: '⚔️',
  category: 'basic',
  intro: [
    '欢迎来到《生物英雄传》！',
    '你是队长，蚂蚁是你的伙伴。打败对方队长就赢了！',
  ],
  introEn: [
    'Welcome to Bio Heroes!',
    'Lead your partner Ant. Defeat the opposing captain to win!',
  ],
  summary: '选伙伴，点空格。下一回合进入攻击，把对方队长的生命打到 0！',
  summaryEn: 'Choose a partner, then an empty space. Attack on a later turn to bring the opposing captain’s health to 0.',
  playerEnergy: 1,
  playerLeaderHp: 30000,
  enemyLeaderHp: cards.find(card => card.id === 'ant_soldier').atk,
  getPlayerHand: () => [
    cardById('ant_soldier'),  // 1费
  ],
  getEnemyField: () => {
    const field = Array(MAX_FIELD_SLOTS).fill(null)
    field[2] = weakCard('训练假人', 300, 1000, 'pathogen', 'Training Dummy')
    return field
  },
  playerField: () => Array(MAX_FIELD_SLOTS).fill(null),
  enemySpDeck: [],
  playerSpDeck: [],
  steps: [
    {
      id: 'meet_captains',
      highlight: 'enemy_leader',
      text: '下方是你，上方是对方队长。练习时对方生命少，方便你试招。打到 0 就赢！',
      textEn: 'You are below. The other captain starts with less health for practice. Bring it to 0 to win!',
      waitFor: 'acknowledge',
    },
    {
      id: 'play_card_1',
      highlight: 'hand_card_0',
      text: "下面是你的手牌。蚂蚁左上角的 1 表示要花 1 点能量。先点蚂蚁。",
      textEn: "These are your hand cards. The 1 at the top left is the energy cost. Tap Ant.",
      waitFor: 'play_card',
    },
    {
      id: 'explain_turn',
      highlight: 'end_turn_btn',
      text: "蚂蚁上场，花了 1 点能量。现在点「进入攻击」。",
      textEn: "Ant joined for 1 energy. Now tap Attack.",
      waitFor: 'enter_attack',
    },
    {
      id: 'ant_rest',
      highlight: 'end_turn_btn',
      text: '蚂蚁还在准备中。点「结束回合」，下回合它就能出击。',
      textEn: 'Ant needs to rest this turn. End your turn to let Ant attack next time.',
      waitFor: 'end_turn',
    },
    {
      id: 'ant_ready',
      highlight: 'end_turn_btn',
      text: `每回合开始多 1 点能量，最多 ${ENERGY_CAP} 点。这次从 1 变成 2。点「进入攻击」。`,
      textEn: `Each turn starts with 1 more energy, up to ${ENERGY_CAP}. You went from 1 to 2. Tap Attack.`,
      waitFor: 'enter_attack',
    },
    {
      id: 'your_attack',
      highlight: 'player_field',
      text: "蚂蚁准备好了！剑旁是攻击力。点蚂蚁，再点训练假人。",
      textEn: "The sword shows attack power. Tap Ant, then the dummy.",
      waitFor: 'attack',
    },
    {
      id: 'rest_after_dummy',
      highlight: 'end_turn_btn',
      text: "假人也会还手。爱心是剩下的生命。每位伙伴每回合只能出击一次。",
      textEn: "The dummy hits back. The heart shows health. Each partner can attack once per turn.",
      waitFor: 'end_turn',
    },
    {
      id: 'ant_finish',
      highlight: 'end_turn_btn',
      text: '现在有 3 点能量了。蚂蚁又能出击了！点「进入攻击」。',
      textEn: 'You now have 3 energy. Ant can attack again! Tap Attack.',
      waitFor: 'enter_attack',
    },
    {
      id: 'enemy_defeated',
      highlight: 'enemy_leader',
      text: '先点蚂蚁，再点对方队长。',
      textEn: 'Tap Ant, then the opposing captain.',
      waitFor: 'direct_attack',
    },
    {
      id: 'victory',
      highlight: 'none',
      text: '对方队长的生命降到 0，你赢了！🎉',
      textEn: 'The opposing captain has 0 health. You won! 🎉',
      waitFor: 'acknowledge',
    },
  ],
}

// ================================================================
// 关卡2（基础 2/3）：能量管理 — 只教能量和费用
// ================================================================
export const LEVEL_2 = {
  id: 2,
  title: '能量管理',
  titleEn: 'Energy Management',
  icon: '⚡',
  category: 'basic',
  intro: ['这次练习用完 2 点能量，再出击一次。', '可以选一个花 2 点的伙伴，也可以选两个各花 1 点的伙伴。'],
  introEn: ['Spend 2 energy, then attack once.', 'Try one partner that costs 2 or two partners that cost 1 each.'],
  summary: '2 点能量，能让一个花 2 点的伙伴上场，也能让两个花 1 点的伙伴上场。',
  summaryEn: 'With 2 energy, you can play one 2-cost partner or two 1-cost partners.',
  playerEnergy: 2,
  playerLeaderHp: 30000,
  enemyLeaderHp: 8000,
  getPlayerHand: () => [
    cardById('ant_soldier'),      // 1费
    cardById('red_blood_cell'),   // 1费
    cardById('white_blood_cell'), // 2费
  ],
  getEnemyField: () => {
    const field = Array(MAX_FIELD_SLOTS).fill(null)
    field[1] = weakCard('一号病原兵', 800, 1500, 'pathogen', 'Pathogen A', '病原兵A')
    field[3] = weakCard('二号病原兵', 800, 1500, 'pathogen', 'Pathogen B', '病原兵B')
    return field
  },
  playerField: () => Array(MAX_FIELD_SLOTS).fill(null),
  enemySpDeck: [],
  playerSpDeck: [],
  steps: [
    {
      id: 'try_expensive',
      highlight: 'hand',
      text: "这次练习有 2 点能量。选一位花 2 点的伙伴，或两位各花 1 点的伙伴。",
      textEn: "You have 2 practice energy. Play one partner that costs 2 or two that cost 1 each. Pick one.",
      waitFor: 'play_card',
    },
    {
      id: 'play_second',
      highlight: 'hand',
      text: "还剩 1 点。再选一位左上角写着 1 的伙伴。",
      textEn: "1 energy left. Choose another partner with a 1 at the top left.",
      waitFor: 'play_card',
    },
    {
      id: 'energy_to_attack',
      highlight: 'end_turn_btn',
      text: "还剩 0 点，能量用完了。点「进入攻击」。",
      textEn: "0 energy left. Tap Attack.",
      waitFor: 'enter_attack',
    },
    {
      id: 'end_turn_2',
      highlight: 'end_turn_btn',
      text: '新伙伴还在准备中。结束回合，看看下回合有几点能量。',
      textEn: 'Your new partners need to rest. End your turn and check the energy counter.',
      waitFor: 'end_turn',
    },
    {
      id: 'enemy_turn_2',
      highlight: 'end_turn_btn',
      optionalPlay: true,
      text: '2 点变成了 3 点！可以再出牌，也可以直接进入攻击。只有上回合的伙伴能出击。',
      textEn: 'You went from 2 to 3 energy! Play more cards or tap Attack. Only last turn’s partners can attack now.',
      waitFor: 'enter_attack',
    },
    {
      id: 'attack_enemies',
      highlight: 'player_field',
      text: '选一位伙伴，再点一个病原兵。它也会还手。',
      textEn: 'Choose a partner and tap a pathogen. It will hit back too.',
      waitFor: 'attack',
    },
    {
      id: 'victory_2',
      highlight: 'none',
      text: '练习完成！你用完了 2 点能量，又让伙伴出击了一次。',
      textEn: 'Practice complete! You spent 2 energy and attacked once.',
      waitFor: 'acknowledge',
    },
  ],
}

// ================================================================
// 关卡3（基础 3/3）：技能初体验 — 只教守护和技能
// ================================================================
export const LEVEL_3 = {
  id: 3,
  title: '技能初体验',
  titleEn: 'Skills Introduction',
  icon: '🛡️',
  category: 'basic',
  intro: ['带盾牌的守卫兵会挡住攻击。', '派两个伙伴上场。一个打倒守卫兵，另一个就能攻击队长！'],
  introEn: ['Guard protects the opposing captain.', 'Play two partners. Use one to defeat the guard and the other to hit the captain!'],
  summary: '没有守护时，就算还有普通敌人，也能直接攻击队长。',
  summaryEn: 'With no Guard in the way, you can hit the captain even if other enemies remain.',
  // 任意两张都付得起，才能让两位不同的伙伴在同一回合分别打守卫和队长。
  playerEnergy: 7,
  playerLeaderHp: 30000,
  enemyLeaderHp: 1500,
  getPlayerHand: () => [
    cardById('skeleton_frame'),     // 4费 有守护
    cardById('neuron_messenger'),   // 3费 突触传递
    cardById('white_blood_cell'),   // 2费 有技能
  ],
  getEnemyField: () => {
    const field = Array(MAX_FIELD_SLOTS).fill(null)
    // HP 1500（原 2000）：must_attack_guard 一次攻击就推进步骤，若守护没被一击打死，
    // 会显示「守护被打倒」但它其实还活着。玩家最弱攻击 = 骨架 1500×1.2(克制)=1800 > 1500 → 必一击。
    field[1] = weakCardWithSkills('守卫兵', 1500, 1500, 'pathogen', 'Guard Soldier', [
      { name: '守护', nameEn: 'Guard', description: '对手只能攻击该卡', descriptionEn: 'Opponents must attack this card', type: 'guard' },
    ])
    field[2] = weakCard('普通兵', 1000, 1500, 'pathogen', 'Normal Soldier')
    field[3] = weakCard('二号普通兵', 1000, 1500, 'pathogen', 'Normal Soldier B', '普通兵B')
    return field
  },
  playerField: () => Array(MAX_FIELD_SLOTS).fill(null),
  enemySpDeck: [],
  playerSpDeck: [],
  steps: [
    {
      id: 'show_guard',
      highlight: 'enemy_slot_1',
      text: "技能是伙伴的特别本领。盾牌代表「守护」，它能替队友挡住攻击。要先打倒守卫兵。",
      textEn: "Skills are special abilities. The shield means Guard. It blocks attacks on teammates. Defeat the guard first.",
      waitFor: 'acknowledge',
    },
    {
      id: 'play_cards',
      highlight: 'hand',
      text: "这次练习有 7 点能量。要派两位伙伴，一位打守卫，一位打队长。先选一位。",
      textEn: "You have 7 practice energy. Choose two partners, one for the guard and one for the captain. Pick the first.",
      waitFor: 'play_card',
    },
    {
      id: 'play_more',
      highlight: 'hand',
      text: "再派一位伙伴。每位伙伴一回合只能出击一次。",
      textEn: "Send in another partner. Each one can attack only once per turn.",
      waitFor: 'play_card',
    },
    {
      id: 'guard_to_attack',
      highlight: 'end_turn_btn',
      text: '两位伙伴都上场了。现在进入攻击。',
      textEn: 'Both partners are in place. Enter attack.',
      waitFor: 'enter_attack',
    },
    {
      id: 'end_turn_3',
      highlight: 'end_turn_btn',
      text: '结束回合，让两位伙伴准备好。',
      textEn: 'End your turn to get both partners ready.',
      waitFor: 'end_turn',
    },
    {
      id: 'enemy_turn_3',
      highlight: 'end_turn_btn',
      text: '两位伙伴都准备好了。这次先留着手牌，练习打守卫。点「进入攻击」。',
      textEn: 'Both partners are ready. Save your hand while you practice attacking the Guard. Tap Attack.',
      waitFor: 'enter_attack',
    },
    {
      id: 'must_attack_guard',
      highlight: 'player_field',
      text: '对方有守护卡 🛡️，你必须先打它！点你的卡 → 点守护卡',
      textEn: 'The enemy has a Guard card 🛡️ — you must attack it first! Tap your card → tap the Guard card',
      waitFor: 'attack',
    },
    {
      id: 'guard_down',
      highlight: 'enemy_leader',
      text: '守卫兵退场了！普通兵挡不住你，另一位伙伴可以直接打队长。',
      textEn: 'Guard is gone! The other partner can hit the captain past the ordinary soldiers.',
      waitFor: 'acknowledge',
    },
    {
      id: 'direct_attack_3',
      highlight: 'enemy_leader',
      text: '点还没出击的伙伴，再点对方队长。',
      textEn: 'Choose the partner who has not attacked yet, then hit the captain.',
      waitFor: 'direct_attack',
    },
    {
      id: 'victory_3',
      highlight: 'none',
      text: '队长的生命变成 0，你赢了！三堂基础课都完成了。',
      textEn: 'The captain has 0 health. You won and completed all three basic lessons!',
      waitFor: 'acknowledge',
    },
  ],
}

// ================================================================
// 关卡4（进阶 1）：Power Bank 能量爆发
// ================================================================
export const LEVEL_4 = {
  id: 4,
  title: '用蓄能槽攒能量',
  titleEn: 'Power Bank Energy Burst',
  icon: '🔋',
  category: 'advanced',
  intro: [
    '有些强力卡牌费用很高，一回合的能量不够用！',
    '蓄能槽能帮你攒能量。',
    '回合结束时，没花完的能量会存进蓄能槽。等你需要时，可以一次取出来。',
  ],
  introEn: [
    'Some powerful cards cost a lot — one turn\'s energy isn\'t enough!',
    'But there\'s a secret weapon — the Power Bank!',
    'Unused energy is saved automatically. When you\'ve stored enough, release it all at once!',
  ],
  summary: '🎓 你学会了用蓄能槽存下没花完的能量，需要时一次取出。这一关取出能量后，蓄能槽就坏了。',
  summaryEn: '🎓 You learned: saving energy in the Power Bank, choosing the right moment to break it, flooding the field in one turn. Note: once broken, the Power Bank is gone for the rest of the battle!',
  playerEnergy: 2,
  playerLeaderHp: 30000,
  enemyLeaderHp: 15000,
  getPlayerHand: () => [
    cardById('ant_soldier'),      // 1费
    cardById('bee_worker'),       // 1费
    cardById('mimosa_timid'),     // 1费
    cardById('cheetah_sprinter'), // 3费 SR
    cardById('electric_eel_battery'), // 2费 SR
  ],
  getEnemyField: () => {
    const field = Array(MAX_FIELD_SLOTS).fill(null)
    // HP 2000（原 2500）：clear_field 步骤不能结束回合，每张卡一回合只攻击一次。
    // 2500 时只有猎豹(5000)/电鳗(3000) 能一击，3 个沙袋乱分攻击会剩一个清不掉→卡死。
    // 2000 时蜜蜂(2000)也能一击 → 3 张一击卡(豹/鳗/蜂)刚好对 3 个沙袋，怎么打都清得掉。
    field[1] = weakCard('一号沙袋', 800, 2000, 'pathogen', 'Sandbag A', '沙袋A')
    field[2] = weakCard('二号沙袋', 800, 2000, 'pathogen', 'Sandbag B', '沙袋B')
    field[3] = weakCard('三号沙袋', 800, 2000, 'pathogen', 'Sandbag C', '沙袋C')
    return field
  },
  playerField: () => Array(MAX_FIELD_SLOTS).fill(null),
  enemySpDeck: [],
  playerSpDeck: [],
  steps: [
    {
      id: 'intro_pb',
      highlight: 'hand',
      text: '这回合的能量还不够打出猎豹。蓄能槽能帮你攒能量。',
      textEn: "Your expensive cards can't be played yet. But there's a secret weapon — the Power Bank!",
      waitFor: 'acknowledge',
    },
    {
      id: 'show_pb',
      highlight: 'power_bank',
      text: '看看蓄能槽里的数字。结束回合时，没花完的能量会存进这里。',
      textEn: 'Look at the number in your bank. Unspent energy goes here when you end your turn.',
      waitFor: 'acknowledge',
    },
    {
      id: 'play_1_low',
      highlight: 'hand_card_0',
      text: '先花 1 点能量让蚂蚁上场。结束回合时，剩下的能量会存进蓄能槽。',
      textEn: 'Play a cheap Ant card (1 cost) — the leftover energy will flow into the Power Bank!',
      waitFor: 'play_card',
    },
    {
      id: 'end_turn_3a_enter',
      highlight: 'end_turn_btn',
      text: '这回合不再出牌，先进入攻击。',
      textEn: 'Done playing cards this turn. Enter attack.',
      waitFor: 'enter_attack',
    },
    {
      id: 'end_turn_3a',
      highlight: 'end_turn_btn',
      text: '点「结束回合」，把剩下的能量存进蓄能槽。',
      textEn: 'Tap End Turn to save the energy you have left.',
      waitFor: 'end_turn',
    },
    {
      id: 'enemy_turn_3a',
      highlight: 'none',
      text: '对手回合结束。继续攒能量！',
      textEn: "Opponent's turn is over. Keep saving energy!",
      waitFor: 'acknowledge',
    },
    {
      id: 'end_turn_3b_enter',
      highlight: 'end_turn_btn',
      text: '这回合不再出牌，先进入攻击。',
      textEn: 'Done playing cards this turn. Enter attack.',
      waitFor: 'enter_attack',
    },
    {
      id: 'end_turn_3b',
      highlight: 'end_turn_btn',
      text: '这回合先不出牌。点「结束回合」，把能量都存进蓄能槽。',
      textEn: "Don't play anything this turn — end it! Let all the energy flow into the Power Bank!",
      waitFor: 'end_turn',
    },
    {
      id: 'enemy_turn_3b',
      highlight: 'power_bank',
      text: '蓄能槽里存的能量更多了。',
      textEn: 'The Power Bank is filling up…',
      waitFor: 'acknowledge',
    },
    {
      id: 'break_pb',
      highlight: 'power_bank_break',
      text: '点「用掉存的能量」，一次取出全部。用过后，修好蓄能槽才能再存。',
      textEn: 'Tap “Use saved energy” to take it all out. The bank needs repair before it can save again.',
      waitFor: 'break_power_bank',
    },
    {
      id: 'pb_broken',
      highlight: 'energy_display',
      text: '存的能量都加到了本回合。现在可以用它们出牌了！',
      textEn: 'Your saved energy is available this turn. Use it to play your cards!',
      waitFor: 'acknowledge',
    },
    {
      id: 'play_big_cards',
      highlight: 'hand',
      text: '趁现在能量充足，把剩余卡牌全部铺上场！',
      textEn: 'While you have lots of energy, play all your remaining cards!',
      waitFor: 'play_all',
    },
    {
      id: 'end_and_attack_enter',
      highlight: 'end_turn_btn',
      text: '这回合不再出牌，先进入攻击。',
      textEn: 'Done playing cards this turn. Enter attack.',
      waitFor: 'enter_attack',
    },
    {
      id: 'end_and_attack',
      highlight: 'end_turn_btn',
      text: '结束回合，下回合用强力卡碾压对手！',
      textEn: 'End your turn — next turn, crush the opponent with your powerful cards!',
      waitFor: 'end_turn',
    },
    {
      id: 'enemy_turn_3c',
      highlight: 'end_turn_btn',
      text: '沙袋还在。进入攻击，试试清空所有沙袋。',
      textEn: 'Enter attack and knock out all the training bags.',
      waitFor: 'enter_attack',
    },
    {
      id: 'crush_enemies',
      highlight: 'player_field',
      text: '用你的强力卡碾压对手！攻击所有敌方卡牌！',
      textEn: 'Use your powerful cards to crush the enemies! Attack all enemy cards!',
      waitFor: 'clear_field',
    },
    {
      id: 'victory_3',
      highlight: 'none',
      text: '练习完成！你用攒下的能量让伙伴一起上场，打倒了所有沙袋。',
      textEn: 'Perfect! The Power Bank lets you burst in a single turn! 🎉',
      waitFor: 'acknowledge',
    },
  ],
}

// ================================================================
// 关卡5（进阶 2）：SP觉醒与阵营标记
// ================================================================
export const LEVEL_5 = {
  id: 5,
  title: '觉醒卡与阵营标记',
  titleEn: 'SP Awakening & Faction Markers',
  icon: '🌟',
  category: 'advanced',
  intro: [
    '📜 事件卡打出后效果立刻生效，还能触发觉醒卡召唤！',
    '🌟 这次用事件卡请出霸王龙！',
    '准备好见证最强生物的登场了吗？',
  ],
  introEn: [
    '📜 Event cards activate instantly and can trigger SP Awakening summons!',
    '🌟 Use an event card to summon T-Rex!',
    'Ready to witness the mightiest creature enter the field?',
  ],
  summary: '事件卡会立刻生效。有些事件卡还能请出觉醒伙伴，比如霸王龙！',
  summaryEn: 'Events take effect immediately. Some can even summon an SP partner like T-Rex!',
  // ☠️ 能量 6 = 手牌总费 1+1+4，一分不多一分不少：step3/step4/step5 三步**各强制打出一张**，
  //    而三步之间没有 end_turn 回能 → 三张必须用同一池能量全部打出，不论孩子按什么顺序点。
  //    原值 5 → 任何顺序都会剩一张出不起，而 play_event **没有**「出不起就放行」的逃生阀
  //    （只有 play_card 有）→ **100% 硬卡死**在 step5。根因是下面那条注释曾写「2费 事件卡」，
  //    而 event_food_chain_burst 的真实 cost 是 4 —— 过期注释把预算算错了。
  //    （scripts/test-tutorial-solvable.mjs 同时钉死能量预算和「注释费用 == 真实费用」。）
  playerEnergy: 6,
  playerLeaderHp: 30000,
  enemyLeaderHp: spCards.find(card => card.id === 'sp_trex').atk,
  getPlayerHand: () => [
    cardById('ant_soldier'),            // 1费 自然系
    cardById('bee_worker'),             // 1费 自然系
    { ...cardById('event_food_chain_burst'), uid: `tut_event_fcb_${Math.random().toString(36).slice(2, 6)}` }, // 4费 事件卡
  ],
  getEnemyField: () => {
    const field = Array(MAX_FIELD_SLOTS).fill(null)
    field[1] = weakCard('一号测试靶', 1000, 3000, 'pathogen', 'Target A', '测试靶A')
    field[3] = weakCard('二号测试靶', 1000, 3000, 'pathogen', 'Target B', '测试靶B')
    return field
  },
  playerField: () => Array(MAX_FIELD_SLOTS).fill(null),
  enemySpDeck: [],
  getPlayerSpDeck: () => [
    { ...cardById('sp_trex'), uid: `tut_sp_trex_${Math.random().toString(36).slice(2, 6)}` },
  ],
  steps: [
    {
      id: 'show_event',
      highlight: 'hand_card_2',
      text: '📜 这张"食物链爆发"是事件卡！和生物卡不同——打出后不上战场，效果立刻生效',
      textEn: '📜 This "Food Chain Burst" is an event card! Unlike creature cards — it doesn\'t go on the field, its effect activates instantly',
      waitFor: 'acknowledge',
    },
    {
      id: 'show_sp_area',
      highlight: 'sp_area',
      text: '看到觉醒区那张面朝下的卡了吗？那是超强的觉醒卡！但它不能直接出牌',
      textEn: "See that face-down card in the SP area? That's a super powerful SP Awakening card! But it can't be played directly",
      waitFor: 'acknowledge',
    },
    {
      id: 'explain_sp_trigger',
      highlight: 'hand_card_2',
      text: '这次用「食物链爆发」召唤自然系觉醒卡！',
      textEn: 'This time, Food Chain Burst can summon a Nature SP card.',
      waitFor: 'acknowledge',
    },
    {
      id: 'play_creature_1',
      highlight: 'hand_card_0',
      text: '先点蚂蚁出牌。等两张生物卡都上场，再打出事件卡。',
      textEn: 'Play Ant first. Save the event until both creatures are on the field.',
      waitFor: 'play_card',
    },
    {
      id: 'play_creature_2',
      highlight: 'hand_card_0',
      text: '现在点蜜蜂出牌，和蚂蚁一起接受增益。',
      textEn: 'Now play Bee so both creatures can receive the bonus.',
      waitFor: 'play_card',
    },
    {
      id: 'play_event',
      highlight: 'hand',
      text: '现在打出事件卡"食物链爆发"！所有自然系伙伴的攻击增加 1500 点！',
      textEn: 'Now play the event card "Food Chain Burst"! All Nature cards ATK +1500!',
      waitFor: 'play_event',
    },
    {
      id: 'event_effect',
      highlight: 'discard_area',
      text: '蚂蚁和蜜蜂各加了 1500 攻击。事件卡进了弃牌堆，留下 1 个自然系标记。',
      textEn: 'Ant and Bee each gained 1500 attack. The event went to the discard pile, adding one Nature marker.',
      waitFor: 'acknowledge',
    },
    {
      id: 'summon_sp',
      highlight: 'sp_area',
      text: '「食物链爆发」触发了召唤。现在点觉醒区，让霸王龙上场！',
      textEn: 'Food Chain Burst unlocked a summon. Tap the SP reserve to bring out T-Rex!',
      waitFor: 'summon_sp',
    },
    {
      id: 'sp_entrance',
      highlight: 'player_field',
      text: '💥 觉醒卡霸王龙登场！登场效果：所有敌方生物失去 3000 点生命！无敌的力量！',
      textEn: '💥 SP T-Rex enters the field! Entrance effect: all enemies -3000 HP! Unstoppable power!',
      waitFor: 'acknowledge',
    },
    {
      id: 'end_turn_sp_enter',
      highlight: 'end_turn_btn',
      text: '这回合不再出牌，先进入攻击。',
      textEn: 'Done playing cards this turn. Enter attack.',
      waitFor: 'enter_attack',
    },
    {
      id: 'end_turn_sp',
      highlight: 'end_turn_btn',
      text: '结束回合，下回合用觉醒卡碾压对手！',
      textEn: 'End your turn — next turn, crush the opponent with your SP card!',
      waitFor: 'end_turn',
    },
    {
      id: 'enemy_turn_4',
      highlight: 'end_turn_btn',
      text: '进入攻击，让霸王龙给队长最后一击。',
      textEn: 'Enter attack and let T-Rex finish the battle.',
      waitFor: 'enter_attack',
    },
    {
      id: 'direct_sp',
      attackerId: 'sp_trex',
      highlight: 'enemy_leader',
      text: '点霸王龙，再点对方队长。',
      textEn: "Tap T-Rex, then the opposing captain.",
      waitFor: 'direct_attack',
    },
    {
      id: 'victory_4',
      highlight: 'none',
      text: '觉醒卡是扭转战局的王牌！🎉',
      textEn: 'SP Awakening cards are the ultimate game-changers! 🎉',
      waitFor: 'acknowledge',
    },
  ],
}

// ================================================================
// 导出
// ================================================================
export const BASIC_LEVELS = [LEVEL_1, LEVEL_2, LEVEL_3]
export const ADVANCED_LEVELS = [LEVEL_4, LEVEL_5]
export const TUTORIAL_LEVELS = [LEVEL_1, LEVEL_2, LEVEL_3, LEVEL_4, LEVEL_5]

export const TUTORIAL_STORAGE_KEY = 'bio-heroes-tutorial'
const rewardClaimedKey = 'bio-heroes-tutorial-reward-claimed'
export const GRADUATION_REWARD = { bonusCoins: 500, drawCoins: 900 }

export function hasClaimedGraduationReward() {
  return Boolean(localStorage.getItem(rewardClaimedKey))
}

export function claimGraduationReward(addCoins) {
  if (hasClaimedGraduationReward()) return
  localStorage.setItem(rewardClaimedKey, '1')
  addCoins(GRADUATION_REWARD.bonusCoins)
  addCoins(GRADUATION_REWARD.drawCoins)
}

export function loadTutorialProgress() {
  try {
    const raw = localStorage.getItem(TUTORIAL_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      const levels = Array.isArray(parsed?.completedLevels) ? parsed.completedLevels :
        Array.isArray(parsed?.done) ? parsed.done.map(id => Number(String(id).replace(/^t/, ''))) : []
      const completedLevels = TUTORIAL_LEVELS.filter(level => levels.includes(level.id)).map(level => level.id)
      return { ...parsed, completedLevels, graduated: !!parsed?.graduated }
    }
  } catch (e) { /* ignore */ }
  return { completedLevels: [], graduated: false }
}

export function saveTutorialProgress(progress) {
  localStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(progress))
}
