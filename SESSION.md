# Bio Heroes Session State
## 营地标志、设置与教学（2026-12-05）
- 叶片罗盘与设置线条图标已随 [be509c8](https://github.com/yang44yang/bio-heroes/commit/be509c89257a68af01137f18a1cf7930e5791474) 上线，正式站已验新旧缓存和 203 个文件。[设置画面](outputs/ui-review/营地设置·手机.png)。营地已按方案二上线「抽卡」和「每日挑战」两张活动卡。正式站已验手机、桌面、经典和水彩双主题的入口与返回，以及 201 个公开文件。游戏版本 [8916f76](https://github.com/yang44yang/bio-heroes/commit/8916f767f649a1c83d2fb5db3532a49b1d2b3658)，详见[变更记录](CHANGELOG.md)。
- [新版教学邀请](https://bio.socialcontract.capital/?home=camp&edition=first-battle)已向所有存档开放一次。正式站已验已毕业、曾跳过和新玩家，旧缓存普通刷新后可见，重玩保留第五章续关位置。游戏版本 [c09a4ae](https://github.com/yang44yang/bio-heroes/commit/c09a4ae0771dfefb92018d2ff117c39fddc8aa43)。第一课已接入四步战前指南。蚂蚁的「刚上场」和「可以出击」随真实回合切换，提示覆盖经典、水彩及中英文。已随 [5bfbf03](https://github.com/yang44yang/bio-heroes/commit/5bfbf0331575541ef757342f8612a17880bbe6dd) 正式上线，201/201 文件一致，正式站已通关五课并验领奖。
- 第四关已统一称呼，沙袋详情关闭图标已居中。已随 [0652fe8](https://github.com/yang44yang/bio-heroes/commit/0652fe867ffd4b738a27df75058ebb50540e9f6c) 正式上线，201/201 文件一致，正式站验过五课及详情关闭。
- 正式站已上线 [840c4b1](https://github.com/yang44yang/bio-heroes/commit/840c4b1d501229a8e6bcb91de66c1ab20457140b)。已逐张检查图鉴 157 张卡，验证 25 张主卡加觉醒霸王龙的存取、实战选靶和日志复制。201/201 个公开文件已校验。详见[变更记录](CHANGELOG.md)。
## 当前工作 · 2026-12-03
- 首次营地邀请函已随 `627a57b` 同步 GitHub main 并上线[正式站](https://bio.socialcontract.capital/)。正式域名回验了新档一键进入第一战、刷新续接第二课、老档续关和从设置重看。200/200 个公开文件校验一致，回退包见[变更记录](CHANGELOG.md)。
- [v0.3.0 正式版](https://github.com/yang44yang/bio-heroes/releases/tag/v0.3.0)已上线，游戏提交 `0056916`。第五章逐关自组或借牌，正式站通关 5/5，共 10 星，200/200 文件校验一致。难度对照、回退包和通关截图见[发布记录](CHANGELOG.md)。后续家庭试玩重点观察 5-2 的守护空档和 5-5 的半血增援。
- 探险营地已随 `8c75629` 同步 GitHub main 并发布[正式站](https://bio.socialcontract.capital/)。85 套守卫、lint、构建及 [CI](https://github.com/yang44yang/bio-heroes/actions/runs/46346105458) 通过，正式域名全部 197 个文件哈希吻合。新档教学、老档续关、图鉴、组牌、双端联机均已在线回验。上线前归档 313 个文件，已演练同档回退和已打开旧标签页的刷新。下一步观察孩子能否独立续关、找到新卡。[回退手册](docs/home-rollback.md)
- 第 5 章「海洋深渊」已随 `57176ee` 上线 [正式站五关航线](https://bio.socialcontract.capital/?preview=ocean)。用旧版实际抽过卡的测试档从首页连过五站，13 个存档项前后一致。GitHub CI 通过，正式域名 197/197 个文件与构建一致。回退包为 `/var/backups/bio-heroes/pre-ocean-20261128.UntQJW/site.tar.gz`，对应 `9b359c3`。下一步家庭试玩可观察孩子能否独立找到守护目标、看出管虫的回血时机。[离线试玩](outputs/ui-review/第五章·海洋深渊试玩.html)
- 上次正式发布修复 AI 遇到标记或隐身守护时漏攻，以及测试场能误关原生守护的问题。10 张守护卡已逐张验过。发布前版本为 `e365283`，回退包为 `/var/backups/bio-heroes/pre-guard-targets-20261127.F221L1/site.tar.gz`。[正式发布及睫毛对局记录](https://app.notion.com/p/324264d1849280d2a69bfe448e64ff26)
- 水彩战场和教学的守护卡在只有守护时也显示阵营外罩，另有护盾时才标剩余点数。[睫毛实战对照](outputs/ui-review/睫毛·守护与护盾.png)中左卡只有守护，右卡另有 3000 护盾。此修补的上一版为 `5ddbfa4`，发布前归档在 `/var/backups/bio-heroes/pre-guard-art-20261127.Eg3FRC/site.tar.gz`。
- 教学毕业页采用双联奖票，两张分别展示 500 金币和够十连抽的 900 金币。Chrome 手机、平板视口走完五关，首次领取增加 1400 金币，重玩显示已领。[手机画面](outputs/ui-review/教学毕业·手机.png) · [平板画面](outputs/ui-review/教学毕业·平板.png)
- [界面清晰度审计与复查](outputs/01a20cd0-ec2f-73d3-821f-a568b88c9ca9/界面清晰度审计与复查.xlsx)覆盖 10 个主界面。U04–U25 已修复，U01–U03 已回归，25/25 本地复测通过。工作簿内有逐条复测记录、62 张初审与修后截图，以及单独的设备与家测记录。
- 经典与水彩在手机窄屏走查过组牌、教学退出、导入确认、首页键盘和战役指路。两个独立客户端经本机中继核对换牌、交接回合的立即与延迟续局，两主题共 8 个场景。断网打开离线文件，用 v3 档抽齐一组成就后重进成功。自动测试 83/83、lint 和构建通过。
- 水彩战场的四阵营护盾已改用整张卡的内边框限位。人体和病原的圆膜取卡内短边作直径，自然系水纹和科技系磨砂盾沿卡边展开，文字与纸签位于护盾上层。[六槽实战](outputs/ui-review/护盾·六槽实战.html)可与右侧仅有守护的敌方皮肤对照。已在 Chrome 六种视口走查，实体 iPad 待测。
- 护盾的受击和破裂按实际吸收结果播放，材质取自受击卡。六槽试玩可切换敌方第 3 格，依次用红细胞和皮肤攻击可重看两个阶段。[三种材质的实战录像](outputs/ui-review/三种护盾·实战六段.mp4)包含六段动作。手机减少动态效果时只显示结算文字。
- 今日上线记录见[变更记录](CHANGELOG.md)。正式站清晰度版整合了主线的 26 个音效样本。首个整合提交 `c2b57a7` 经正式域名逐项比对 195 个文件，浏览器实测毕业领奖、组牌草稿、旧档导入及护盾与回血音效。旧版静态资源保留供已打开的页面继续加载。
- 发布前已完整归档旧站的 240 个文件，回退包为 `/var/backups/bio-heroes/pre-clarity-20261127.k0NLQJ/site.tar.gz`，同目录有逐文件 SHA-256 清单。先恢复资源、最后切回归档首页。实体双机弱网、iPad Safari 与外放、儿童独立试玩待测。
- 线上回验发现连续按 Esc 可能遇到一帧焦点空档，现已改为取消导入后在菜单重绘前归位。相同的浏览器检查在旧版复现，新版经典旧档与水彩新档均走通确认、取消和刷新。最终发布版本及线上校验记录见 Notion「生物英雄传 开发」。
- 11 月 26 日水彩正式版整合主线协作文档与水彩预览提交 `25b29fa`。五关教学引导已纳入[离线试玩](outputs/ui-review/生物英雄传·全游戏试玩.html)，从「开始教学」进入。当前版本用 `git log -1 --oneline` 确认。
- 四阵营全卡面、抽卡与教学已走查，双方战场和手牌可点稀有度纸签查看详情。实测范围和截图见[试玩记录](docs/watercolor-playtest.md)。
- [技能审计](docs/skill-effects-audit.md)覆盖 175 种技能和 16 张事件卡。本批修完苔藓、普通感冒和心脏的死亡效果，原审计列出的 17 项差异已全部复测通过。死亡技能双侧专项 72/72，全卡审计 397/397，本机已从离线试玩首页进入测试场验证。
- 本版联机协议为 v6，双方主将的剩余护盾随对局同步。两台设备需使用相同版本。已验证同机客方回合结束消息、座位镜像及主机续局；实体双机待补。
- 下一步是在实体 iPad Safari 复测触控、横竖屏切换和从主屏启动。请孩子独立完成第一关出牌与第三关守护选靶，观察是否还需要口头提示。现有五种视口的结果来自桌面浏览器模拟。
- 11 月 26 日水彩版的发布目标为 GitHub `main` 和 [国内正式站](https://bio.socialcontract.capital/)。上线前已归档原站 29 个静态文件。已与 `ec5f975` 的回退包逐文件比对一致。发布校验和服务器备份位置见 Notion「生物英雄传 开发」。
<details>
<summary>9 月主线交接快照 · 当时的提交、设备反馈与技术备注</summary>
> 更新: 2026-09-26：战斗引擎压测三条路（反击 / AOE 群杀 / 状态 tick）全部收尾，顺手修两处「日志说假话」
> （全球大流行 `spend_all_energy` 读到扣费前能量、毒发致死无日志），`ec5f975` 已上生产并按 VERIFY §3 回验。
> 验证/部署纪律在 `docs/VERIFY.md`，结构与约束在 `ARCHITECTURE.md`。本文件只留活的交接（≤100 行，替换不堆积）。
>
> 🔴 **当前瓶颈仍是齐齐的反馈**：积压一个多月只来过一条（09-10 竖屏教学箭头，已修上线），其余（教学能否打通、横屏观感、虎鲸、
> 钻石提示、SP 新门槛手感）一条没收。观察清单 `docs/PLAYTEST.md`。守卫防得住回归、防不住方向错。
## 项目位置
- 路径 `/Users/YangYANG/Projects/Bio-heroes/`（Mac mini）· GitHub yang44yang/bio-heroes (main)
- CI：push 自动 lint → test → build · 生产 `bio.socialcontract.capital`（`npm run deploy`）⚠️ 齐齐玩这个
- 本地试玩：`cd relay && npm start`（3002）+ `npm run dev`（或 preview 4174）→ 主菜单「🔗 联机对战」
- 压测用 🧪 测试场：主菜单「⚙️ 更多」→「测试场」，家长门 **56**；两侧摆卡，点已放的卡可挂 护盾/标记/中毒/沉睡/隐身/守护
## 9 月主线的发布记录
- 当时在主线工作。最后一个改动构建产物的提交是 `ec5f975`（09-26 引擎修复）；之后的「更新状态」提交只动文档。
- **生产 = `ec5f975` 的构建产物**。09-26 按 VERIFY §3 回验：`index.html` 资源引用与线上逐条相同，
  `index-D8vIYsvg.js` + `index-L_ekeLmc.css` + `BattleScreen-BYNXOUSX.js`（承载修复的 lazy chunk）+ `sw.js` md5 一致；
  线上 chunk 里 `毒发倒下`×1、`都投了进去`×1、反向哨兵 `消耗所有剩余能量`×0。
- `relay/` 代码自 `83421c5`（07-22 host 断线重连）起未变，本次没跑 `deploy:api`。
- 测试 77/77 绿 · lint 干净（`no-undef` 覆盖 src + relay）· `npm audit --omit=dev` 0 条（09-26 复核）。
- ⚠️ `PROTOCOL_VERSION = 4`（本次未动）：两台 iPad 只刷一台就「连不上 / 开不了局」且不弹错（旧版按版本拒收新快照，中继盲转不报错）。
  要两台都 Cmd+Shift+R；想看新图标重新「加到主屏」。
- ⚠️ Caddyfile 只在磁盘（`Personal website dev/spacev/deploy/Caddyfile`，无 git）。改 spacev 别覆盖 bio 的 `/api/*` handle。
## 当时待跟进的事项
1. **收齐齐的真机反馈**（最高优先，卡在人不在代码）：竖屏再走 L1（气泡贴手牌上方、▼ 落在蚂蚁上）+ **中途转一下屏**
   （旋转重量只能真机验，Browser 面板的 CDP 模拟不派发 resize，见 VERIFY §2）；教学五关能否打通；iPad 横屏观感；虎鲸新数值；
   钻石按钮灰着时那句提示；**SP 新门槛**（`spEarliestSummonTurn = max(4, spCost−2)` + 事件卡 `maxCost = 本卡费+3`）打几局的手感。
2. 当时有一批临时工作树待核对。处理前重新查看当前工作树和未提交改动。
3. 🟡 guest 侧看不到 SP **数**：`useGuestBattle` 两个 spDeck 恒 EMPTY（wire 故意 strip `spDeck`，隐藏信息）。
   要显示得把计数提进公开树 → 必须 bump `PROTOCOL_VERSION` → 两台强制双刷。为一个数字不值，等下次真要改协议时顺手带上。
4. 🧹 横屏还想让卡更大：先动纯装饰（VS 分隔 44px + 底部日志 44px ≈ +11% 卡面），别做侧栏重排（实测不值）。
5. 📄 给老师的课纲说明 `outputs/curriculum-basis-for-teachers.pdf`（09-10）等回音。里面的统计（157 卡 / 805 题…）是写死的，
   改卡或题库后要跑 `outputs/build-curriculum-doc.py` 重生成；逐卡逐题标课标编号（KP_ID / NGSS / 课标三标签）仍未做。

## 已知问题（未修）
- 🟡 全球大流行 `spend_all_energy` 口径**按原行为定死**：能召 SP 的费用上限 = 出牌时能量（含本卡 5 费），本回合能量清零。
  要削就把 `playEventCard` 的 `remainEnergy = energyBefore` 改成 `energyBefore - card.cost`（5 费卡要 ≥10 能量才召得出最小 SP，接近死规则），
  `test-sp-chain` 的口径断言 + `docs/sp-combos.md` 要同步改。
- ℹ️ 中毒绕过护盾直接扣 HP（护盾只挡攻击，`processStatuses` 不看 shield）—— 与主流卡牌游戏一致，不是 bug；7 岁会不会困惑「有盾怎么还掉血」待齐齐。
- 🟡 虎鲸「协同猎杀」新数值待试玩校准（满自然场觉醒 32000 ≥ 主人 30000 可秒）。要调就动 `skillRegistry` 的 `Coordinated Hunt` amount。
- 🟡 手机横屏 45px 溢出是劝退到竖屏，不再修。
- 🟡 续局只保 host 一侧（guest 刷新要重输 4 位码）；快照 6 小时过期、已分胜负的局不提示、写入节流 1.2s。
- 🟡 预设卡组平衡待和齐齐手挑微调（自然系 raw ATK 偏强、科技系诊断卡偏多）。
- 🟡 `derivePhase` 硬编码读 `state.player.phase` → guest 回合 1 派生为 `init`，已用等待横幅兜住表现。
- 🟡 「精简模式」从未实现（设计目标）；`react-vendor` chunk 仅 3.6KB（React 实际在 framer 块）。
- 🟡 `QUIZ_CHANCE` / `AWAKEN_PARTIAL` 是死常量（见 rules）。
- ℹ️ **不是 bug，别动**：17 张卡的 `evolutionTo` = 3 个已实现（接进 `EVOLUTION_CHAINS`）+ 14 个决策2「逐季补全」的计划目标，
  `test-evolution-integrity` 的 `PLANNED_EVOLUTIONS` 白名单自 06-29 起守着。09-05 审计报告的「悬空还在涨、建议置 null」是数错了，
  照做会把守卫的「无僵尸条目」检查打红。

## 关键文件（结构与约束见 ARCHITECTURE.md；验证纪律见 docs/VERIFY.md）
- **引擎**：`src/hooks/useBattle.js`（`tryQuiz` / `answerQuiz`；能量公式在 `startPlayerTurn` / `beginEnemyTurn` = `Math.min(newTurn, ENERGY_CAP)`）·
  `src/engine/{battleReducer,rules,sides,wire,quizGate,aiTarget,matchSnapshot,statusEffects}.js`
  - ⚠️ `useReducer` 的 dispatch 不 eager：同一次同步调用里 dispatch 之后读 `battleStateRef` 仍是旧值。要用「扣完之后」的数就在
    dispatch **前**快照（`playEventCard` 的 `energyBefore`；`processEndOfTurnEffects` 的本地 `nextField` 同理）。
  - 死卡统一由「提交后 useEffect」扫 `currentHp <= 0` 清场 + 进弃牌堆 + 触发 onDeath（`processedDeathsRef` 按 uid 去重）；
    各死亡路径自己**不**清场，日志也得自己说（毒发致死的「→ 毒发倒下！」在 `processStatuses` 里）。
  - `quizGate.js` 问答纯核心：每侧节流 + 脱敏投影 + host 判卷。答案卡只活在 useBattle 的 `quizKeyRef`，永不上 wire。
  - `matchSnapshot.js` 两张清单是「必须恢复什么」的单一真相源；`battleReducer` 的 `HYDRATE` 按初始形状收口（多一个键会让 guest 静默冻屏）；
    `BattleScreen` 的 `skipInit` 是恢复路径的头号敌人（那个初始化 effect 会把刚恢复的一切清成新局）。
- **PvP**：`src/net/{relayClient,lobbyProtocol}.js` · `src/hooks/{usePvpHost,useGuestBattle}.js` ·
  `src/components/{PvpLobby,PvpDeckPicker,PvpHostBattleScreen,GuestBattleScreen,HostBattleScreen}.jsx` · `relay/`
  - `usePvpHost` 的 `case 'endTurn'`：挂着未答的问答攻击 → 就地 ×1 结算 + `clearQuiz`（兜底）。
- **UI**：`src/components/{BattleScreen,QuizModal,TutorialScreen}.jsx` · `src/index.css`。
  QuizModal 是由题目对象驱动的两阶段（`rightIdx` 到达才揭晓），guest 拿不到 correct，别改回本地即时揭晓。
  `TutorialScreen` 提示气泡：**方向和纵向位置都是量出来的**（`useLayoutEffect` 取 `data-tut-lit` 高亮并集 → `arrow` / `bubblePos`），
  别写回关卡数据、别改回固定 top/bottom（守卫 ③-11 / ③-12）；每处 `ring-yellow-400` 高亮必须同时摊开 `litAttr`。
  教学迷你卡内联渲染、不走 `Card.jsx`（主战场视效在教学里默认看不见）—— 约束与做法见 ARCHITECTURE §2。
- **经济**：`useEconomy` 里扣款函数必须用同步 `stateRef` 模式。`pullCards` 是覆盖式 setState，函数式 updater 会被整份覆盖 →「抽卡不花钱」，已踩两次。
- **存档**：`utils/saveManager.js`（`SAVE_KEYS` 单一真相源）· `utils/matchStore.js`（PvP 快照在 `NON_SAVE_KEYS`，绝不进存档）。
- **测试**：`scripts/test-*.mjs` 77 套（64 套跑真代码 / 13 套纯 source-grep，口径见 ARCHITECTURE §6）· relay smoke `cd relay && npm run smoke`。
- **文档**：`DEPLOY.md`（§4 PvP 权威 + §5 排障）· `CHANGELOG.md`（历史）· `docs/PLAYTEST.md`（试玩观察清单）· `docs/sp-combos.md`。
</details>
