import assert from 'node:assert/strict'
import { campaignData } from '../src/data/campaignData.js'
import { getHomeJourney } from '../src/data/homeJourney.js'

const chapters = campaignData.chapters
function target(stageStars = {}, homeResume, completedLevels = []) {
  return getHomeJourney({ stageStars, homeResume }, { completedLevels }).stage?.id ?? null
}
assert.equal(target(), 'stage_1_1')
assert.equal(target({}, undefined, [1]), 'stage_1_2')
assert.equal(target({}, undefined, [1, 2, 3]), 'stage_2_1')
const progress = { stage_2_1: 2, stage_2_2: 1 }
assert.equal(target(progress), 'stage_2_3')
assert.equal(target(progress, { id: 'stage_2_1', finished: false }), 'stage_2_1', 'resume an interrupted replay')
assert.equal(target(progress, { id: 'stage_2_1', finished: true }), 'stage_2_3')
assert.equal(target(progress, { id: 'stage_4_8' }), 'stage_2_3', 'ignore locked bookmarks')
assert.equal(target(progress, { id: 'daily_2026-11-30' }), 'stage_2_3')
assert.equal(target({ stage_2_8: 1 }), 'stage_3_1', 'historic boss clear unlocks next chapter')
assert.equal(target({}, { id: 'stage_1_4' }, [1,2,3]), 'stage_1_4')
assert.equal(target({}, { id: 'stage_1_4', finished: true }, [1,2,3,4]), 'stage_1_5')
const all = Object.fromEntries(chapters.flatMap(ch => ch.stages.map(stage => [stage.id, 1])))
const required = { ...all }
delete required.stage_1_4
delete required.stage_1_5
assert.equal(target(required), 'stage_1_4', 'offer remaining optional lessons after the main campaign')
assert.equal(target(all), null)
assert.equal(target(all, { id:'stage_3_2', finished: false }), 'stage_3_2')
