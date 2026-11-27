// 样本从已试听的 A/B/C 导出，按游戏事件命名。内嵌后，离线试玩也能直接解码。
const clips = import.meta.glob('./clips/*.mp3', { eager: true, import: 'default', query: '?inline' })
const decoded = new Map()
const auditionVolume = 0.5
let audioCtx
let masterGain
let volume = auditionVolume
let muted = false
let muteRevision = 0

function context() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)()
    masterGain = audioCtx.createGain()
    // 样本本身已经录下了游戏默认音量。
    masterGain.gain.value = muted ? 0 : volume / auditionVolume
    masterGain.connect(audioCtx.destination)
  }
  return audioCtx
}

function loadClip(path) {
  if (!decoded.has(path)) {
    const encoded = clips[path].split(',')[1]
    const bytes = Uint8Array.from(atob(encoded), char => char.charCodeAt(0))
    const pending = audioCtx.decodeAudioData(bytes.buffer).catch(error => {
      decoded.delete(path)
      throw error
    })
    decoded.set(path, pending)
  }
  return decoded.get(path)
}

// 在确认起手牌或点击抽卡的手势内解锁声音，并预解码短样本。
export function initAudio() {
  try {
    const ctx = context()
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
    for (const path of Object.keys(clips)) loadClip(path).catch(() => {})
  } catch {
    // 设备禁用声音时仍可继续对局。
  }
}

export async function playSound(name, { delayMs = 0, signal } = {}) {
  const path = './clips/' + name + '.mp3'
  if (muted || !clips[path]) return
  const revision = muteRevision
  const dueAt = performance.now() + delayMs
  try {
    const ctx = context()
    const [buffer] = await Promise.all([
      loadClip(path),
      ctx.state === 'running' ? undefined : ctx.resume(),
      delayMs ? new Promise(resolve => setTimeout(resolve, delayMs)) : undefined,
    ])
    // 标签页或音频设备恢复之后，跳过已经错过动画的提示音。
    if (signal?.aborted || muted || revision !== muteRevision || performance.now() - dueAt > 400) return
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(masterGain)
    source.onended = () => source.disconnect()
    source.start()
  } catch {
    // 音效加载失败不影响战斗结算。
  }
}

function updateGain() {
  if (masterGain) masterGain.gain.setTargetAtTime(muted ? 0 : volume / auditionVolume, audioCtx.currentTime, 0.004)
}

export function setVolume(value) {
  volume = Math.min(1, Math.max(0, value))
  updateGain()
}

export function getVolume() {
  return volume
}

export function toggleMute() {
  muted = !muted
  muteRevision++
  updateGain()
  return muted
}

export function isMuted() {
  return muted
}
