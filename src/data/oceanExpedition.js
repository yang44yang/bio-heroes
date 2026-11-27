// The expedition is a loan-deck preview. Its stops do not count towards campaign stars.
export const oceanStops = [
  {
    id: 'stage_5_1', number: '5-1', name: '珊瑚礁避风港', nameEn: 'Reef Refuge', portrait: 'clownfish_anemone',
    clue: '海龟受伤了。小丑鱼和寄居蟹，谁能替它挡一下？',
    clueEn: 'The sea turtle is hurt. Which friend can give it a shield?',
    trial: {
      deck: ['clownfish_anemone', 'hermit_crab', 'jellyfish_stealth', 'sea_star', 'cleaner_shrimp',
        'hermit_crab', 'clownfish_anemone', 'octopus_genius', 'jellyfish_stealth', 'sea_star'],
      enemyDeck: ['hermit_crab', 'sea_star', 'jellyfish_stealth', 'octopus_genius', 'hermit_crab', 'sea_star'],
      leaderHP: 6500, aiStrength: 0.45, bossPreplaced: 'jellyfish_stealth',
      opening: { energy: 4, ally: 'sea_turtle_navigator', allyHp: 1000 },
      brief: '先点小丑鱼，再点我方空位，给受伤的海龟加盾。再出寄居蟹，看看盾落在谁身上。',
      briefEn: 'Play the clownfish in an empty slot to shield the injured turtle. Then play the hermit crab and see who gets its shield.',
    },
  },
  {
    id: 'stage_5_2', number: '5-2', name: '谁点亮了灯？', nameEn: 'Who Lit the Lantern?', portrait: 'anglerfish',
    clue: '安康鱼亮起小灯。它在守护时，你的普通攻击能选谁？',
    clueEn: 'An anglerfish lights its lure. Who can you target while it guards?',
  },
  {
    id: 'stage_5_3', number: '5-3', name: '下潜试压', nameEn: 'Pressure Dive', portrait: 'jellyfish_stealth',
    clue: '水母和蜜蜂的攻击都是 2000。一起下潜后，谁能保持原来的力量？',
    clueEn: 'The jellyfish and bee both have 2,000 attack. Which will keep it on the next dive?',
    trial: {
      deck: ['jellyfish_stealth', 'bee_worker', 'hermit_crab', 'sea_star', 'mimosa_timid',
        'jellyfish_stealth', 'bee_worker', 'sea_turtle_navigator', 'hermit_crab', 'octopus_genius'],
      enemyDeck: ['sea_star', 'hermit_crab', 'octopus_genius', 'sea_star', 'jellyfish_stealth', 'hermit_crab'],
      leaderHP: 7500, aiStrength: 0.5, stageRule: 'deep_sea_pressure',
      opening: { energy: 3 },
      brief: '点手牌看水压预测。把水母和蜜蜂放进两个空位，到你的下回合查看它们的攻击。',
      briefEn: 'Tap a hand card for its forecast. Play the jellyfish and bee in two slots, then check their attack next turn.',
    },
  },
  {
    id: 'stage_5_4', number: '5-4', name: '没有阳光的花园', nameEn: 'A Garden Without Sunlight', portrait: 'tube_worm_vent',
    clue: '来到黑暗的热泉旁。让自然系队友撑到回合末，观察深海管虫怎样帮它们回血。',
    clueEn: 'Keep your nature allies alive until the end of the turn to see how the vent tube worm heals them.',
  },
  {
    id: 'stage_5_5', number: '5-5', name: '深渊追踪', nameEn: 'Into the Abyss', portrait: 'giant_squid',
    clue: '借用抹香鲸追踪大王乌贼，在它缠住队友之前选好出牌时机。',
    clueEn: 'Borrow a sperm whale to track the giant squid. Time your play before its arms stun an ally.',
  },
]
