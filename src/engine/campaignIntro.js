// 蓄能从第一战就生效。前几关只分步介绍用法，环境事件仍从 2-5 开启。
export function campaignIntro(stageId) {
  return {
    environment: !['stage_2_1', 'stage_2_2', 'stage_2_3', 'stage_2_4'].includes(stageId),
    introduceBank: ['stage_2_1', 'stage_2_2', 'stage_2_3'].includes(stageId),
    explainBankAtStart: stageId === 'stage_2_3',
    introduceEnvironment: stageId === 'stage_2_5',
  }
}
