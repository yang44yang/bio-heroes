import assert from 'node:assert/strict'

// The captains and first playable card must be on the same battle board.
export async function walkFirstBattleGuide(page) {
  const board = page.locator('[data-tutorial-step="meet_captains"]')
  await board.waitFor()
  const root = await board.elementHandle()
  assert.equal(await page.locator('[data-guide-step]').count(), 0)
  await board.locator('.lesson-coach button, [data-lesson-hint] button').first().click()
  await page.locator('[data-tutorial-step="play_card_1"]').waitFor()
  assert.equal(await root.getAttribute('data-tutorial-step'), 'play_card_1')
}
