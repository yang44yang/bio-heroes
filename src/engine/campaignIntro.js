// Only these opening campaign stages defer rules. Free play, daily challenges
// and unfamiliar stage IDs use the full rules regardless of the chosen deck.
export function campaignIntro(stageId) {
  const bank = stageId !== 'stage_2_1' && stageId !== 'stage_2_2'
  return {
    bank,
    environment: bank && stageId !== 'stage_2_3' && stageId !== 'stage_2_4',
    introduceBank: stageId === 'stage_2_3',
    introduceEnvironment: stageId === 'stage_2_5',
  }
}
