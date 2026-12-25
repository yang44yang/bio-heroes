import { campaignData, isStageUnlocked, loadCampaignProgress, saveCampaignProgress } from './campaignData.js'
import { loadTutorialProgress } from './tutorialData.js'

const stations = campaignData.chapters.flatMap((chapter, chapterIndex) =>
  chapter.stages.map(stage => ({ chapter, chapterIndex, stage })))

// The victory screen advances exactly one stage, even for replays.
export function followingCampaignStage(id, progress) {
  const index = stations.findIndex(place => place.stage.id === id)
  if (index < 0 || !(progress.stageStars[id] > 0)) return null
  const next = stations[index + 1]
  return next && isStageUnlocked(next.stage.id, progress) ? next : null
}

export function withTutorialStars(progress, tutorial) {
  const missing = tutorial.completedLevels.filter(level => !progress.stageStars[`stage_1_${level}`])
  if (!missing.length) return progress
  const stageStars = { ...progress.stageStars }
  for (const level of missing) stageStars[`stage_1_${level}`] = 3
  return { ...progress, stageStars }
}

export function getHomeJourney(progress, tutorial) {
  const { stageStars } = withTutorialStars(progress, tutorial)
  const completed = ({ stage }) => Number(stageStars[stage.id]) > 0
  const unlocked = ({ stage }) => isStageUnlocked(stage.id, { stageStars })
  const bookmark = progress.homeResume
  const last = stations.find(place => place.stage.id === bookmark?.id && unlocked(place))
  let next = last
  if (!last || bookmark.finished) {
    const after = last ? stations.indexOf(last) : stations.indexOf([...stations].reverse().find(completed))
    const advanced = last?.stage.category === 'advanced'
    const available = place => !completed(place) && unlocked(place)
    const onPath = place => available(place) && (advanced || place.stage.category !== 'advanced')
    next = stations.slice(after + 1).find(onPath) || stations.find(onPath) || stations.find(available)
  }
  const place = next || stations.at(-1)
  const cleared = place.chapter.stages.filter(stage => completed({ stage })).length
  return { ...place, stage: next?.stage ?? null, cleared, firstVisit: !last && !stations.some(completed) }
}

// Practising an earlier lesson must not move the player's campaign bookmark backwards.
export function rememberInvitedLesson(id, finished = false) {
  const next = getHomeJourney(loadCampaignProgress(), loadTutorialProgress())
  if (next.stage?.id === id) rememberStage(id, finished)
}

// One optional field travels in the existing campaign backup. A previous build ignores it.
export function rememberStage(id, finished = false) {
  if (!stations.some(place => place.stage.id === id)) return
  const progress = loadCampaignProgress()
  if (progress.homeResume?.id === id && progress.homeResume.finished === finished) return
  saveCampaignProgress({ ...progress, homeResume: { id, finished } })
}
