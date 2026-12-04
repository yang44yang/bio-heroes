import assert from 'node:assert/strict'

// Walk the four guide pages through the same controls a first-time player sees.
export async function walkFirstBattleGuide(page) {
  for (let n = 1; n <= 4; n++) {
    const guide = page.locator('[data-guide-step="' + n + '"]')
    await guide.waitFor()
    const next = guide.locator('.guide-next')
    assert(await next.isDisabled())
    await guide.locator('.guide-leader, .guide-spot').click()
    assert(await next.isEnabled())
    await next.click()
  }
}
