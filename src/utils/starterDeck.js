// 推荐队只决定带哪些卡和换牌前能看到哪些伙伴。玩家换牌、主动选自己的卡组时不干预。
const openings = {
  stage_2_1: ['ant_soldier', 'white_blood_cell'],
  stage_2_2: ['ant_soldier', 'platelet_guardian'],
  stage_2_3: ['ant_soldier', 'white_blood_cell'],
  stage_2_4: ['ant_soldier', 'microscope_eye'],
  stage_2_5: ['ant_soldier', 'white_blood_cell'],
}

export function hasStarterTeam(stageId) {
  return Object.hasOwn(openings, stageId)
}

export function starterDeck(stageId, collection) {
  const free = stageId === 'free'
  if (!free && !hasStarterTeam(stageId)) return null
  const shield = !free && stageId !== 'stage_2_1'
  const reveal = stageId === 'stage_2_4' || stageId === 'stage_2_5'
  const counts = {
    ant_soldier: 3, red_blood_cell: 3, white_blood_cell: 3, stomach_acid: 3,
    skin_barrier: 3, mimosa_timid: 3, bee_worker: 2, cheetah_sprinter: 1,
    [shield ? 'platelet_guardian' : 'stethoscope_listener']: 2,
    [reveal ? 'microscope_eye' : 'event_lab_observation']: 2,
  }
  // 缺少初始礼包的老存档只能临时借队。自由对战仍从自己的收藏里组牌。
  const borrowed = Object.keys(counts).some(id => !collection?.[id])
  if (borrowed && free) return null
  const main = Object.entries(counts).flatMap(([id, count]) => Array(count).fill(id))
  return { main, sp: [], borrowed, openingIds: openings[stageId] }
}
