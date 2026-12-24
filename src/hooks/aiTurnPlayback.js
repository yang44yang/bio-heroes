// A single, sequential wait per AI turn. Tapping only shortens waits, never
// calls the next action. Keep a task boundary so React can commit each move.
export function createTurnClock(isActive) {
  let pending
  let fast = false
  let paused = false
  let cancelled = false
  const stopped = new Error('AI turn ended')
  const running = () => !cancelled && isActive()
  return {
    stopped,
    running,
    delay(ms) {
      return new Promise((resolve, reject) => {
        if (!running()) return reject(stopped)
        const finish = () => {
          pending = null
          if (running()) resolve()
          else reject(stopped)
        }
        let timer
        pending = (skip = false) => {
          clearTimeout(timer)
          if (cancelled) finish()
          else if (!paused) timer = setTimeout(finish, skip ? 0 : fast ? Math.ceil(ms / 3) : ms)
        }
        pending()
      })
    },
    speedUp() {
      if (fast || !running()) return
      fast = true
      pending?.(true)
    },
    pause(value) {
      if (paused === value) return
      paused = value
      pending?.()
    },
    cancel() {
      cancelled = true
      pending?.()
    },
  }
}

// The engine owns targeting (including random redirection) and settlement.
// Hold on to the original cards to identify them after KO removes them.
export async function playEnemyAttack({ clock, aim, attack, show, playSound }) {
  show({ ...aim, phase: 'aim' })
  await clock.delay(500)
  const outcome = attack()
  if (!outcome) {
    show(null)
    return
  }
  const defender = outcome.confusedHit ? aim.allies[outcome.targetSlot] : aim.defender
  const hit = {
    attacker: aim.attacker, from: aim.from, defender,
    to: outcome.confusedHit ? outcome.targetSlot : aim.to,
    confused: !!outcome.confusedHit,
    targetChange: outcome.leaderHit ? -outcome.defActualDmg : outcome.defHpChange,
    actorChange: outcome.atkHpChange ?? 0,
    down: outcome.friendlyKilled || outcome.defKilled || outcome.gameOver,
    attackerDown: outcome.atkKilled,
    attackBonus: outcome.atkFactionBonus,
    returnBonus: outcome.defFactionBonus,
  }
  playSound(outcome.leaderHit ? 'leaderHit' : 'attack')
  if (outcome.gameOver) {
    show({ ...hit, phase: 'result' })
    return outcome
  }
  show({ ...hit, phase: 'hit' })
  await clock.delay(450)
  if (hit.down || hit.attackerDown) playSound('cardKill')
  show({ ...hit, phase: 'result' })
  await clock.delay(850)
  return outcome
}
