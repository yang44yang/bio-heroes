#!/usr/bin/env node
// 闯关战役奖励「只领一次」回归测试
// 修 bug：某关可反复刷首通奖励（退回地图→重进→再赢→又领 1400）。根因是「已领标记」
//   没能可靠落盘（旧写法先发放、最后才 saveCampaignProgress，中途异常/打断就丢标记）。
// 直接执行游戏战役结算，验证领取标记、历史存档和中断恢复。
import assert from 'node:assert/strict'
import { settleCampaignResult, recoverCampaignResult } from '../src/data/oceanCampaignRewards.js'

// mock localStorage（必须在 import campaignData 前装好）
const store = {}
globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v } }
const { loadCampaignProgress, campaignData } = await import('../src/data/campaignData.js')
const KEY = 'bio-heroes-campaign'

let pass = 0, fail = 0
const ok = (name, cond) => { if (cond) pass++; else { fail++; console.error(`❌ ${name}`) } }

let attempt = 0
function clearStage(stageConfig, stars, econ) {
  const result = { won: true, leaderHPPercent: stars === 3 ? 100 : 20, turnsPlayed: 3 }
  settleCampaignResult({ ...stageConfig, id: stageConfig.stageId }, result, ++attempt,
    { diamonds: 0, ...econ }, wallet => Object.assign(econ, wallet))
  delete econ.pendingOceanResult
}

const stage = { stageId: 'stage_4_4', rewards: { firstClear: { coins: 1400 }, threeStars: { coins: 700 } } }

// ① 首通只发一次：连打 5 次（模拟退回地图重进再赢），只在第一次拿 1400+700
{
  delete store[KEY]
  const econ = { coins: 0 }
  for (let i = 0; i < 5; i++) clearStage(stage, 3, econ)
  ok('① 重进同一关 5 次：首通+三星只发一次（1400+700=2100，不叠加）', econ.coins === 2100)
}

// ② 首通标记落盘：第一次后 localStorage 里就有 stage_4_4_first
{
  delete store[KEY]
  const econ = { coins: 0 }
  clearStage(stage, 3, econ)
  const saved = JSON.parse(store[KEY])
  ok('② 首通后 claimedRewards.stage_4_4_first 已落盘', saved.claimedRewards?.stage_4_4_first === true)
  ok('② 首通后 threeStars 标记已落盘', saved.claimedRewards?.stage_4_4_three === true)
}

// ③ 老档兜底：缺 claimedRewards 的 v2 存档 load 后不抛、且补出 claimedRewards={}
{
  store[KEY] = JSON.stringify({ _idMigrationVersion: 2, stageStars: { stage_4_4: 3 } }) // 无 claimedRewards
  const prog = loadCampaignProgress()
  ok('③ 缺 claimedRewards 的老档 → 兜底为 {}', prog.claimedRewards && typeof prog.claimedRewards === 'object')
  ok('③ 缺 stageStars 的兜底同理（读属性不抛）', prog.stageStars && typeof prog.stageStars === 'object')
  // 且在该老档上首通仍只发一次
  const econ = { coins: 0 }
  clearStage(stage, 3, econ)  // 之前没领过 → 发一次
  clearStage(stage, 3, econ)  // 重进 → 跳过
  ok('③ 老档补兜底后：首通仍只发一次', econ.coins === 2100)
}

// ④ 迁移一次性 + 键随迁移映射（老 4-3 = 现 stage_4_4）
{
  store[KEY] = JSON.stringify({ stageStars: { '4-3': 3 }, claimedRewards: { '4-3_first': true } }) // v0
  const prog = loadCampaignProgress()
  ok('④ 老 4-3 存档迁移后 claimedRewards 映射到 stage_4_4_first', prog.claimedRewards?.stage_4_4_first === true)
  const econ = { coins: 0 }
  clearStage(stage, 1, econ)  // 已领（迁移后）→ 跳过
  ok('④ 迁移后已领的关：重打不再发首通', econ.coins === 0)
}

// 首胜后补星、同局重试、跨存储写入中断后的恢复。
for (const failure of ['wallet', 'progress', 'cleanup']) {
  delete store[KEY]
  let wallet = { coins: 3000, diamonds: 10 }
  const boss = { ...campaignData.chapters[3].stages.at(-1), unlockSpId: 'sp_quantum_healer' }
  const result = { won: true, leaderHPPercent: 20, turnsPlayed: 12 }
  const write = w => { wallet = structuredClone(w) }
  const set = localStorage.setItem
  if (failure === 'progress') localStorage.setItem = () => { throw Error('interrupted') }
  let writes = 0
  assert.throws(() => settleCampaignResult(boss, result, 'first', wallet, w => {
    if (++writes === (failure === 'wallet' ? 1 : failure === 'cleanup' ? 2 : 0)) throw Error('interrupted')
    write(w)
  }), /interrupted/)
  localStorage.setItem = set
  recoverCampaignResult(wallet, write)
  settleCampaignResult(boss, result, 'first', wallet, write)
  assert.equal(wallet.battlesTotal, 1)
  assert.equal(wallet.coins, 3000 + boss.rewards.firstClear.coins)
  assert.equal(wallet.pityCounter ?? 0, 0)
  assert.equal(wallet.collection[boss.unlockSpId], 1)
  assert.equal(loadCampaignProgress().stageStars[boss.id], 1)
  const three = { ...result, leaderHPPercent: 100, turnsPlayed: 4 }
  for (const id of ['second', 'second', 'third']) settleCampaignResult(boss, three, id, wallet, write)
  assert.equal(wallet.battlesTotal, 3)
  assert.equal(wallet.coins, 5400)
  assert.equal(wallet.diamonds, 30)
  assert.equal(wallet.pityCounter, 49)
  assert.equal(loadCampaignProgress().stageStars[boss.id], 3)
}
if (fail) process.exit(1)
console.log('campaign rewards', pass, 'checks plus interruption scenarios')
