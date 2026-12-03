// Each column is a dive. Counts include the reserve, while opening field units are extra.
const enemyRoster = [
  ['hermit_crab', 3, 3, 2, 3, 3],
  ['clownfish_anemone', 3, 2, 2, 2, 2],
  ['jellyfish_stealth', 3, 3, 3, 3, 3],
  ['sea_turtle_navigator', 2, 1, 2, 2, 2],
  ['cleaner_shrimp', 2, 2, 2, 1, 1],
  ['sea_star', 2, 2, 2, 2, 2],
  ['octopus_genius', 2, 2, 2, 2, 2],
  ['blue_ringed_octopus', 0, 2, 1, 3, 2],
  ['diatom', 1, 0, 0, 0, 0],
  ['shark_hunter', 1, 2, 3, 2, 2],
  ['mantis_shrimp_punch', 1, 1, 2, 2, 2],
  ['anglerfish', 0, 1, 0, 0, 1],
  ['sperm_whale', 0, 0, 1, 0, 0],
  ['humpback_whale', 0, 0, 0, 1, 2],
  ['tube_worm_vent', 0, 0, 0, 1, 0],
  ['orca_alpha', 0, 0, 0, 0, 1],
  ['event_ecosystem_recovery', 2, 2, 2, 2, 2],
  ['event_food_chain_burst', 2, 2, 3, 2, 3],
  ['event_cambrian_explosion', 1, 1, 1, 2, 2],
]

const encounters = [
  { leaderHP: 36000, aiStrength: 0.81, aiPersonality: 'aggressive', supportHp: 1000, energy: 4, bossPreplaced: 'jellyfish_stealth', enemySupport: 'sea_turtle_navigator' },
  { leaderHP: 40000, aiStrength: 0.83, energy: 4, bossPreplaced: 'anglerfish', enemySupport: 'jellyfish_stealth', guardBreak: true },
  { leaderHP: 44000, aiStrength: 0.85, aiPersonality: 'aggressive', energy: 3 },
  { leaderHP: 48000, aiStrength: 0.87, aiPersonality: 'aggressive', hunterReady: true, energy: 5, bossPreplaced: 'sea_turtle_navigator', enemySupport: 'blue_ringed_octopus' },
  { leaderHP: 54000, aiStrength: 0.90, aiPersonality: 'aggressive', energy: 6, bossPreplaced: 'giant_squid', reserve: 'sea_turtle_navigator' },
]

const objectives = [
  ['水母会下毒，海龟会守护。保护受伤的队友，找机会突破。', 'The jellyfish poisons and the turtle guards. Protect your injured ally and look for an opening.'],
  ['先看谁在守护。守护倒下后，你想先打主将，还是后排的毒刺？', 'Find the guard. Once it falls, will you attack the leader or the poisonous back row?'],
  ['海星会复活，鲨鱼会追击受伤的队友。选牌时看看水压会怎样改变攻击。', 'The sea star revives and sharks hunt injured allies. Check how pressure changes your cards.'],
  ['小心鲨鱼追击受伤的队友。你打算护住章鱼，还是先清掉海龟和蓝环章鱼？', 'Sharks can pursue injured allies. Protect your octopus or clear the turtle and blue-ringed octopus.'],
  ['乌贼剩下超过一半生命时，会瞄准你的主将。用守护挡住它，或先把它打到半血！敌方主将跌破半血会呼叫海龟。', 'Above half health, the squid aims at your leader. Play a guard or bring the squid down to half health. Below half health the enemy calls a turtle.'],
]

// Fifteen more cards complete each practice hand into a full campaign deck.
const deepLoan = [
  'shark_hunter', 'shark_hunter', 'mantis_shrimp_punch', 'mantis_shrimp_punch',
  'cleaner_shrimp', 'blue_ringed_octopus', 'sea_turtle_navigator', 'humpback_whale',
  'anglerfish', 'orca_alpha', 'clownfish_anemone', 'event_food_chain_burst',
  'event_food_chain_burst', 'event_ecosystem_recovery', 'event_cambrian_explosion',
]

const reefLoan = [
  'diatom', 'diatom', 'sea_star', 'shark_hunter', 'jellyfish_stealth', 'cleaner_shrimp',
  'mantis_shrimp_punch', 'blue_ringed_octopus', 'sea_turtle_navigator', 'anglerfish',
  'clownfish_anemone', 'event_food_chain_burst', 'event_ecosystem_recovery',
  'event_ecosystem_recovery', 'event_cambrian_explosion',
]

export function campaignDive(stop, index) {
  const { energy, enemySupport, supportHp, hunterReady, ...rules } = encounters[index]
  const loanAdditions = index === 0 || index === 4 ? deepLoan : reefLoan
  const enemyDeck = enemyRoster.flatMap(([id, ...counts]) => Array(counts[index]).fill(id))
  const enemySp = ['sp_world_tree']
  if (index === 3) enemySp.push('sp_gaia_restoration')
  if (index === 4) enemySp.push('sp_kraken')
  return {
    ...stop.trial, ...rules, deck: [...stop.trial.deck, ...loanAdditions],
    loanSp: ['sp_world_tree', 'sp_kraken'], enemyDeck, enemySp,
    opening: { ...stop.trial.opening, energy, enemySupport, supportHp, enemyEnergy: 2, enemyOpeningIds: hunterReady ? ['hermit_crab', 'shark_hunter'] : ['hermit_crab'] },
    ...(index === 4 && {
      brief: '先出抹香鲸，看看回声找到了谁。下一回合可以让海龟守护。',
      briefEn: 'Play the whale and see who its echoes find. You can play a turtle next turn.',
    }),
    objective: objectives[index][0], objectiveEn: objectives[index][1],
  }
}
