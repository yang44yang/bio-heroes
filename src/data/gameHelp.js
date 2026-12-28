import { DECK_SIZE, STARTING_HAND, MAX_SAME_CARD, SP_DECK_SIZE, ENERGY_CAP } from './deckRules.js'

// One short answer for the current screen, with the longer explanations below it.
export function gameHelp(topic, lang) {
  const say = (zh, en) => lang === 'en' ? en : zh
  const deck = say(`带进一局的 ${DECK_SIZE} 张主牌叫「卡组」。开局先抽 ${STARTING_HAND} 张，拿在手里能选的牌叫「手牌」。`,
    `Your deck holds ${DECK_SIZE} main cards. The ${STARTING_HAND} you draw at the start are your hand.`)
  const goal = say('你是队长。先把对方队长的生命打到 0，就赢了。也要保护自己的队长。',
    'You are the captain. Bring the opposing captain to 0 health before they do the same to you.')
  const place = say('点手里一张能出的伙伴牌，再点自己场上的「＋」空格。', 'Tap a partner you can afford in your hand, then a + space on your side.')
  const rest = say('刚上场的伙伴通常要等到下回合才能出击。有「迅击」的可以马上行动。',
    'Most partners need to wait until your next turn to attack. Partners with Swift Attack can attack right away.')
  const attack = say('出完牌，点「准备攻击」。点场上标着「出击」的伙伴，再点上方的「对方队长」。',
    'Tap “Prepare to attack”, then a partner marked ATK on your field, then the opposing captain at the top.')
  const guard = say('有「守护」挡着时，先打带盾牌的守护卡。最后一位守护倒下后，就能直接打队长。',
    'If a guard blocks you, attack a card marked Guard. Once the last guard falls you can hit the captain.')
  const pass = say('点「让对方行动」就轮到对方了。还有伙伴想出击，先让它们打完。', '“Pass turn” lets the other side play. Finish any attacks you want to make first.')
  const start = say('第一次玩，选推荐的牌就行。等熟悉了，再试着自己挑牌。', 'Try the suggested team first. You can build your own deck later.')
  const keep = say('想保留手里的牌，点「不换了，直接开始」。', 'Tap “Keep all, start!” to keep every card.')
  const lesson = say('先跟蚂蚁练习出牌和攻击。学完前三课，就能去打「蛀牙军团」。', 'Learn to play and attack with Ant. After the first three lessons you can face the cavity bacteria.')
  const save = say('进度存在当前浏览器里。换手机、浏览器或网址前，先到设置里导出存档，再在新地方导入。恢复前先核对进度。',
    'Progress is stored in this browser. Before changing devices, browsers or sites, export a backup in settings. Check the progress shown before restoring it.')
  const stats = say('左上角是出牌要花的能量。剑旁是攻击力，爱心旁是生命。点卡上的 ⓘ 可以看技能。',
    'The top left shows the energy cost. The sword shows attack and the heart shows health. Tap ⓘ to read the skill.')
  const useNew = say('抽到的卡会进收藏。想带它出战，点「立刻去组队」，选新卡。牌满了就换下一张，再点「保存」。',
    'Drawn cards go to your collection. To play one, tap “Go build your deck” and pick it. If the deck is full, replace a card, then tap Save.')
  const fill = say(`主牌要选满 ${DECK_SIZE} 张，同名最多 ${MAX_SAME_CARD} 张。觉醒卡最多 ${SP_DECK_SIZE} 张，可以先不选。`,
    `Choose ${DECK_SIZE} main cards, up to ${MAX_SAME_CARD} copies of each. You can also take up to ${SP_DECK_SIZE} optional SP cards.`)
  const select = say('还没存过牌？点「用推荐的牌开始」就能玩。已经存过牌，点那套牌旁边的「出战」。',
    'No saved deck yet? Tap “Use these cards” to play. To use a saved deck, tap Battle next to it.')
  const room = say('一人点「创建房间」，把四位房间码告诉家人。另一人输入房间码，点「加入」。',
    'One player creates a room and shares the four-character code. The other enters it and taps Join.')
  const questions = {
    win: [say('怎么才算赢？', 'How do I win?'), goal],
    cards: [say('卡组和手牌有什么区别？', 'Deck or hand?'), deck],
    symbols: [say('卡上的数字怎么看？', 'What do the numbers mean?'), stats],
    cost: [say('能量不够怎么办？', 'What if I need more energy?'),
      say(`先出费用低的牌，或把手里的牌留到下回合。基础能量每回合通常多 1 点，最多 ${ENERGY_CAP} 点。左右滑动手牌可以看更多。`,
        `Play a cheaper card or keep it until next turn. Base energy usually grows by 1 each turn up to ${ENERGY_CAP}. Swipe your hand to see more cards.`)],
    tired: [say('为什么我的伙伴不能出击？', 'Why can’t my partner attack?'),
      say(`${rest}每位伙伴通常一回合只打一次，睡着了也要等。`, `${rest} A partner that is asleep or has already attacked usually needs to wait too.`)],
    target: [say('怎么攻击对方队长？', 'How do I hit the captain?'), attack + ' ' + guard],
    next: [say('什么时候让对方行动？', 'When should I pass?'),
      say('出完牌、打完想打的目标，再交给对方。没有伙伴能出击时可以直接交棒。联机时可能要先点「结束出牌」。教学里点「到下一回合」。',
        'Pass after playing your cards and making your attacks. With no attacks available you can pass right away. In online games you may need to tap Finish play first. Lessons use Next turn.')],
    defence: [say('为什么我的伙伴也掉了生命？', 'Why did my partner lose health?'),
      say('打对方的伙伴时，它也会还手。选好伙伴后，先看「自己剩」再决定打谁。直接打队长时，队长不会还手。',
        'Enemy partners hit back. Check the forecast before choosing a target. The captain does not hit back.')],
    quiz: [say('答错题还能攻击吗？', 'What if I miss a battle question?'),
      say('能。答错照常攻击，答对这次攻击翻倍。看完答案点「继续」，刚才选好的攻击就会打出去。',
        'Yes. A wrong answer still gives a normal attack. A correct one doubles it. Tap Continue after the answer to finish the attack.')],
    bank: [say('蓄能槽里的能量怎么用？', 'How do I use stored energy?'),
      say('没用完的能量会自动存起来。出牌时点「用掉存的能量」会一次取出全部，之后通常就不能再存了。',
        'Unused energy goes into the bank. Release it all while playing cards. Normally you can only do this once per battle.')],
    deck: [say('自己组牌要选几张？', 'How many cards do I need?'), fill],
    draw: [say('怎么用刚抽到的卡？', 'How do I use a card I drew?'), useNew],
    replay: [say('想再练一次怎么办？', 'Can I practise again?'),
      say('回到营地，点「选择关卡」，选第一章。点想练的那一课，再点「开始教学」。',
        'Choose a stage from camp, open Chapter 1, pick a lesson and start it again.')],
    room: [say('怎么跟家人一起玩？', 'How can I play with family?'),
      say('在营地点「去对战」，选「和家人玩」。', 'At camp choose Battle and play with family. ') + room],
    save: [say('换手机后怎么继续玩？', 'How can I move my progress?'), save],
  }

  // [heading, main answer, steps, related questions]
  const pages = {
    title: [say('怎么玩', 'How to play'), goal, [
      place,
      say('刚上场的蚂蚁要等一回合。教学里点「到下一回合」，实战中点「让对方行动」。', 'Ant needs a turn to get ready. Tap “Next turn” in a lesson or “Pass turn” in battle.'),
      attack,
    ], ['cards', 'symbols', 'next', 'target', 'quiz', 'draw', 'room', 'save']],
    encounter: [say('这关怎么打？', 'How do I play this stage?'), goal, [
      say('点「开始战斗」，再选一套牌出战。', 'Tap Start Battle, then choose your team.'),
      say('先争取过关。星星和额外奖励以后可以回来再拿。', 'Try to win first. You can return for extra stars and rewards later.'),
    ], ['cards', 'next', 'target', 'quiz']],
    campaign: [say('从哪一关开始？', 'Where do I start?'), lesson, [
      say('选一关，点「开始教学」或「开始战斗」。锁着的关卡会提示你还要先过哪一关。', 'Pick a stage, then start the lesson or battle. Locked stages tell you what to finish first.'),
      start,
    ], ['win', 'replay', 'cards', 'save']],
    tutorial: [say('跟着亮起来的地方练习', 'Follow the highlights'), lesson, [
      say('一次只做提示里的那一步。点卡片中间可以选它，点 ⓘ 看完资料再关闭，就能接着练。', 'Follow one step at a time. Tap the middle of a card to choose it. Close the ⓘ details to keep practising.'),
      say('伙伴上场后还在准备？按提示点「到下一回合」，下回合点「准备攻击」。', 'If a partner is resting, tap Next turn when prompted, then “Prepare to attack” next turn.'),
    ], ['symbols', 'tired', 'target', 'defence', 'replay']],
    starter: [say('第一次选牌', 'Your first team'), start, [
      say('点「用推荐的牌开始」。游戏会替你保存这套牌，不用先新建，也不花金币。', 'Start with the suggested team. The game saves it for you for free.'),
      keep,
    ], ['cards', 'symbols', 'win']],
    deckBuilder: [say('怎么选牌出战？', 'Choosing a deck'), select, [deck, keep], ['deck', 'symbols', 'draw']],
    borrow: [say('想先试一局？', 'Want to try a team?'),
      say('点「用本关推荐队出战」。这套牌只借给你这一场，你原来的牌和草稿都不会变。', 'Use the suggested team for this battle only. Your decks and drafts will stay as they are.'),
      [say('想用自己的牌，点那套牌旁边的「出战」。', 'To use a saved deck, tap Battle next to it.'), keep], ['cards', 'deck', 'win']],
    manage: [say('我的卡组', 'My decks'), deck, [
      say('第一次组牌，点「新建」，按提示选一套推荐，再点「保存这套牌」。', 'Tap Create, choose the suggested team, then tap Save this deck.'),
      say('想直接玩，回到营地点「继续探险」或「去对战」。第一次玩可以先跟蚂蚁练习。', 'To play, return to camp and continue your adventure or choose a battle. You can start with Ant’s lesson.'),
    ], ['deck', 'draw', 'replay']],
    edit: [say('不知道怎么选牌？', 'Not sure what to pick?'),
      say('点「推荐一」选进攻队，或点「推荐二」选守护队。选好后，点「保存这套牌」或「保存并出战」。', 'Choose Team 1 for attack or Team 2 for guard. Then tap Save this deck or Save and battle.'), [
      say('点下面的卡加入，点上面已选的卡可以取下。取下的卡还在收藏里。', 'Tap a card below to add it. Tap a card in your deck to remove it. It stays in your collection.'),
      say('已经挑了几张？点「用已有卡补齐主卡组」会保留你选的牌。选整套推荐则会换掉草稿里的牌。', 'Filling open slots keeps the cards you picked. Choosing a whole team replaces the cards in your draft.'),
    ], ['deck', 'cards', 'symbols', 'draw']],
    opening: [say('开局要换牌吗？', 'Should I swap cards?'), keep, [
      say('有一位「首回合能出」的伙伴就可以先试试。把想换掉的牌点一下，再点一次能取消。', 'Try keeping at least one partner you can play now. Tap a card to swap it, or tap again to undo.'),
      say('换掉的牌会回到牌堆里，以后还有机会抽到。', 'Swapped cards go back into the deck. You may draw them again.'),
    ], ['cards', 'symbols', 'cost']],
    play: [say('现在怎么出牌？', 'Playing a card'), place, [
      say('点错了就再点一次取消。点已有伙伴的位置会换掉它。选到事件卡时，点「使用事件」。', 'Tap again to cancel. Choosing an occupied space replaces that partner. For an event card, tap Use event.'),
      say('点「准备攻击」后，这回合就不能再出牌了。刚上场的伙伴通常要等下回合才能出击。', 'Tapping “Prepare to attack” ends card play for this turn. New partners usually need a turn to get ready.'),
    ], ['cost', 'next', 'target', 'tired', 'symbols', 'bank']],
    attack: [say('现在怎么攻击？', 'Choosing a target'),
      say('先点场上标着「出击」的伙伴，再点对方的卡或上方的「对方队长」。', 'Tap a partner marked ATK on your field, then an enemy card or the opposing captain above.'),
      [guard, pass], ['tired', 'defence', 'quiz', 'win']],
    battle: [say('轮到对方了', 'Opponent’s turn'), goal, [
      say('等对方行动完。轮到你时，先看刚抽到的手牌和可用能量。', 'Wait for the other player to finish. On your turn check your new card and energy.'),
      place,
    ], ['target', 'tired', 'next', 'bank']],
    collection: [say('图鉴里的卡怎么用？', 'Using your collection'), stats, [
      say('先点卡看详情。想把已有的卡带去战斗，回到营地点「组卡牌」，选一套牌来编辑。', 'Tap a card for details. To play a card you own, edit a deck from camp.'),
      say('找不到卡时，先清掉筛选条件，再试一次。', 'Clear your filters if a card is hard to find.'),
    ], ['cards', 'deck', 'draw']],
    gacha: [say('抽到的卡去哪了？', 'Where do my cards go?'), useNew, [
      say('抽之前先看按钮上的花费。只想玩一局，不用先抽卡。', 'Check the price before drawing. You can play without drawing any new cards.'),
      say('同一张卡收满后，多抽到的会变成碎片。', 'Extra copies become fragments once you reach the limit.'),
    ], ['cards', 'deck', 'symbols', 'save']],
    daily: [say('每日挑战', 'Daily challenge'),
      say('每天有一个新主题。先看今天的特殊规则，再点「开始挑战」。', 'Read today’s special rule, then tap Start Challenge.'),
      [select, say('完成后点「回营地继续玩」，还可以闯关或和电脑对战。', 'After the challenge, go back to camp to play a stage or battle the computer.')], ['next', 'win', 'target', 'quiz']],
    pvp: [say('和家人玩一局', 'Play with family'), room, [
      say('两人各选一套牌，第一次可以直接选一支现成的队。都选好后，房主点「开始对战」。', 'Each player picks a team. Choose a preset to get started. When both are ready the host starts the battle.'),
      say('对战时轮流行动。打开帮助不会暂停另一位玩家的操作。', 'Take turns. Opening help does not pause the other player.'),
    ], ['cards', 'next', 'win']],
    oceanLoadout: [say('深海探险带什么牌？', 'Choosing an ocean team'),
      say('点「借本关推荐卡组」就能出发。借来的牌只在这场使用。', 'Borrow the recommended deck to get started. It only lasts for this battle.'),
      [say('也可以点「用我的卡组」，选一套自己保存的牌。', 'You can also choose one of your saved decks.'), goal], ['cards', 'target', 'deck']],
    ocean: [say('自由练习', 'Practice route'),
      say('选一个地点试试。这里可以借牌练习，不影响正式战役的进度。', 'Choose a stop to practise with borrowed cards. Campaign progress stays separate.'),
      [goal, attack], ['cards', 'target', 'next']],
    testArena: [say('测试场', 'Test arena'), say('这里可以试验不同伙伴交手的结果，不会获得战役奖励。', 'Try different matchups here without earning campaign rewards.'),
      [say('先选双方上场的伙伴，再开始测试。', 'Choose partners for both sides, then start a test.')], ['symbols', 'defence', 'target']],
  }
  const [title, lead, steps, related] = pages[topic] ?? pages.title
  return { title, lead, steps, related, questions }
}
