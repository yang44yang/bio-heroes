import { campaignDive } from './oceanCampaignDecks.js'

// Free practice keeps its original short, guided encounters.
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
      readyBrief: '看看海龟和寄居蟹身上的盾值，接下来可以发起攻击。',
      readyBriefEn: 'Check the shields on the turtle and the crab, then attack.',
    },
  },
  {
    id: 'stage_5_2', number: '5-2', name: '谁点亮了灯？', nameEn: 'Who Lit the Lantern?', portrait: 'anglerfish',
    clue: '安康鱼亮起小灯。它在守护时，你的普通攻击能选谁？',
    clueEn: 'An anglerfish lights its lure. Who can you target while it guards?',
    trial: {
      deck: ['hermit_crab', 'electric_eel_battery', 'jellyfish_stealth', 'sea_star', 'octopus_genius',
        'clownfish_anemone', 'hermit_crab', 'jellyfish_stealth', 'electric_eel_battery', 'cleaner_shrimp'],
      enemyDeck: ['clownfish_anemone', 'hermit_crab', 'jellyfish_stealth', 'sea_star', 'octopus_genius', 'hermit_crab'],
      leaderHP: 7500, aiStrength: 0.45, bossPreplaced: 'anglerfish',
      opening: { energy: 4, ally: 'octopus_genius', enemySupport: 'jellyfish_stealth' },
      brief: '章鱼已经就位。你可以先出牌，再点「{attack}」，选章鱼，看看敌方谁会亮起来。',
      briefEn: 'Your octopus is ready. Play your cards, tap “{attack}”, then select the octopus to see who lights up.',
      readyBrief: '点「{attack}」，再选我方章鱼。安康鱼守护着水母和队长，普通攻击只能选安康鱼。',
      readyBriefEn: 'Tap “{attack}” and choose your octopus. The anglerfish guards the jellyfish and the captain, so only it can be targeted.',
    },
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
      readyBrief: '水母和蜜蜂都就位了。点「{attack}」，看看水压会改变谁的攻击。',
      readyBriefEn: 'Both are in position. Tap “{attack}” to see what pressure changes.',
    },
  },
  {
    id: 'stage_5_4', number: '5-4', name: '没有阳光的花园', nameEn: 'A Garden Without Sunlight', portrait: 'tube_worm_vent',
    clue: '来到黑暗的热泉旁。让自然系队友撑到回合末，观察深海管虫怎样帮它们回血。',
    clueEn: 'Keep your nature allies alive until the end of the turn to see how the vent tube worm heals them.',
    trial: {
      deck: ['tube_worm_vent', 'jellyfish_stealth', 'sea_star', 'hermit_crab', 'clownfish_anemone',
        'octopus_genius', 'jellyfish_stealth', 'blue_ringed_octopus', 'hermit_crab', 'electric_eel_battery'],
      enemyDeck: ['hermit_crab', 'jellyfish_stealth', 'sea_star', 'hermit_crab', 'octopus_genius', 'jellyfish_stealth'],
      leaderHP: 9000, aiStrength: 0.5,
      opening: { energy: 7, ally: 'octopus_genius', allyHp: 2000, discard: ['hermit_crab', 'sea_star'] },
      brief: '章鱼只剩 2000 生命。弃牌堆已有两枚自然标记，先出深海管虫，让它陪章鱼撑到回合末。',
      briefEn: 'Your octopus has 2,000 HP left. Two nature markers are ready in the discard pile. Play the tube worm and keep them together until the turn ends.',
      readyBrief: '记住章鱼的生命。点「{attack}」，再点「让对方行动」，看看管虫帮它补回多少。',
      readyBriefEn: 'Check the octopus’s HP. Tap “{attack}”, then “Pass turn” to see how much the tube worm restores.',
      observation: '热泉旁没有阳光。管虫体内住着细菌伙伴，它们靠化学能制造养分，和管虫一起生活。',
      observationEn: 'Sunlight never reaches the vents. Bacteria living inside the tube worm use chemical energy to make food for their partnership.',
    },
  },
  {
    id: 'stage_5_5', number: '5-5', name: '深渊追踪', nameEn: 'Into the Abyss', portrait: 'giant_squid',
    clue: '借用抹香鲸追踪大王乌贼，在它缠住队友之前选好出牌时机。',
    clueEn: 'Borrow a sperm whale to track the giant squid. Time your play before its arms stun an ally.',
    trial: {
      deck: ['sperm_whale', 'sea_turtle_navigator', 'electric_eel_battery', 'jellyfish_stealth', 'sea_star',
        'blue_ringed_octopus', 'octopus_genius', 'hermit_crab', 'electric_eel_battery', 'jellyfish_stealth'],
      enemyDeck: ['hermit_crab', 'blue_ringed_octopus', 'jellyfish_stealth', 'sea_star', 'octopus_genius', 'hermit_crab'],
      leaderHP: 12000, aiStrength: 0.65, bossPreplaced: 'giant_squid',
      opening: { energy: 8, ally: 'jellyfish_stealth', discard: ['sea_star', 'cleaner_shrimp'] },
      brief: '乌贼露面了！弃牌堆已备好两枚自然标记。先出抹香鲸，看看它用回声找到乌贼后，乌贼掉了多少血。再让海龟上场守护。',
      briefEn: 'The squid is here! Two nature markers are ready. Play the whale and see how much HP the squid loses when the whale finds it by echo. Then play the turtle to guard.',
      readyBrief: '抹香鲸刚刚出场。先让水母攻击大王乌贼，下一回合轮到鲸出手。',
      readyBriefEn: 'The whale just arrived. Attack the giant squid with the jellyfish first. The whale can attack next turn.',
    },
  },
]

export const oceanChapter = {
  id: 'ch5', name: '海洋深渊', nameEn: 'Ocean Abyss', icon: '🌊', difficulty: 5,
  description: '用自己的卡组，或借一副海洋卡组，从珊瑚礁一路潜到深海。击败每一站的对方队长，前往下一站。',
  descriptionEn: 'Take your deck or borrow an ocean deck for the dive. Defeat each opposing captain to continue.',
  unlockCondition: 'ch4_complete',
  stages: oceanStops.map((stop, index) => {
    const encounter = campaignDive(stop, index)
    const last = index === oceanStops.length - 1
    const firstCoins = 400 + 100 * index
    return {
      ...stop, encounter, clue: encounter.objective, clueEn: encounter.objectiveEn, type: last ? 'boss' : 'battle',
      enemyConfig: { deck: encounter.enemyDeck, spDeck: encounter.enemySp, leaderHP: encounter.leaderHP, bossPreplaced: encounter.bossPreplaced },
      rewards: { firstClear: { coins: firstCoins, ...(last && { diamonds: 20 }) }, threeStars: { coins: firstCoins / 2 } },
      starConditions: true,
    }
  }),
}
