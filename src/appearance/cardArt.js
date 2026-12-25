// Campaign and skill-generated units keep their runtime identity but inherit the source illustration.
const equivalents = {
  cavity_scout: 'cavity_bacteria',
  cavity_guard: 'cavity_bacteria',
  covid_clone: 'covid_invader',
  ecoli_clone: 'ecoli_thug',
  tut_weak_病原兵A: 'tutorial_soldier',
  tut_weak_病原兵B: 'tutorial_soldier',
  tut_weak_普通兵: 'tutorial_soldier',
  tut_weak_普通兵B: 'tutorial_soldier',
  tut_weak_沙袋A: 'tutorial_sandbag',
  tut_weak_沙袋B: 'tutorial_sandbag',
  tut_weak_沙袋C: 'tutorial_sandbag',
  tut_weak_测试靶A: 'tut_weak_训练假人',
  tut_weak_测试靶B: 'tut_weak_训练假人',
}

export function cardArtId(id) {
  if (!id) return
  if (/^phage_copy_\d+$/.test(id)) return 'bacteriophage_killer'
  const base = id.replace(/(?:_(?:summon|split)_\d+)+$/, '')
  return equivalents[base] || base
}

export function getCardArt(theme, card) {
  return theme.art?.[card?.id] || theme.art?.[cardArtId(card?.id)]
}
