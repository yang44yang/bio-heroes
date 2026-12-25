import { rallyCandidates } from '../engine/skillTemplates.js'

export function planPartnerPlay(hand, field, selected, energy, shieldLesson) {
  const open = field.filter(card => !card || card.currentHp <= 0).length
  const ants = open && selected?.skills?.some(skill => skill.nameEn === 'Pheromone Rally')
    ? rallyCandidates(hand, selected) : []
  const plan = { ants, open }
  if (!shieldLesson || (selected && selected.id !== 'platelet_guardian')) return plan

  const platelet = hand.find(card => card.id === 'platelet_guardian')
  if (!platelet) return plan
  if (open < field.length) {
    plan.hint = energy >= platelet.cost ? 'battle.plateletReady' : 'battle.plateletLater'
  } else if (selected) {
    // A mulligan can remove Ant. Never point to a card the player lacks.
    plan.antIndex = hand.findIndex(card => card.id === 'ant_soldier' && card.cost <= energy)
    plan.hint = plan.antIndex >= 0 ? 'battle.plateletFirst' : 'battle.plateletEmpty'
    plan.warn = true
  }
  return plan
}

// Feedback follows the engine's actual targets. A guest's optimistic play or
// a rally with no free slot has no local result and cannot claim a success.
export function partnerEffect(card, events, field) {
  if (card.id === 'platelet_guardian') {
    const shield = events?.find(event => event.type === 'APPLY_SHIELD' && event.amount > 0)
    const target = shield && field.find(ally => ally?.uid === shield.targetUid)
    if (target) return { kind: 'shield', target, amount: shield.amount }
  }
  const rally = events?.find(event => event.type === 'SUMMON_CARD' && event._removeFromHand)
  if (rally) return { kind: 'rally', target: rally.card }
  return null
}
