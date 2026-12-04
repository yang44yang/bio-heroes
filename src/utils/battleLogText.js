// Older reconnect snapshots and peers can supply already-rendered battle messages.
export function currentBattleLogText(text) {
  return text.replace(/(?:敌方|对方)(?:主将|主人)/g, '对方队长')
    .replace(/直攻主人/g, '直攻对方队长')
    .replace(/主将|主人/g, '队长')
    .replace(/ *(?:Power Bank|\bPB\b) */g, '蓄能槽')
}
