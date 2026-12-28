# 验证与部署纪律（VERIFY）

> 从 SESSION.md 抽出来的「怎么证明它真的对了」。这些不是会话状态，是每次改完代码都要走的固定流程。
> 会话状态看 `SESSION.md`，架构看 `ARCHITECTURE.md`，部署步骤看 `DEPLOY.md`。

## 主目录与 GitHub 对齐

Git 的第一个工作树是主目录。独立工作树有各自的文件和分支。从其中一个工作树推送到 GitHub 后，另一个目录仍可能停在旧版本。

1. 接手时查看 `git status --short --branch` 和 `git worktree list`。在当前工作树根目录运行 `python3 scripts/sync-main.py`，再读主目录的 [SESSION.md](../SESSION.md)。功能分支另用 `git rev-list --left-right --count HEAD...origin/main` 比较。
2. 验证后检查 `git diff --cached`，仅交付本次修改。按[协作约定](../AGENTS.md)推送到 GitHub main。每次主线更新后，包含合入 PR 和追加发布记录，都要重新运行同步脚本。若从独立工作树推送，检查主目录是否已经快进，确认依赖与构建是最新版本。
3. 收尾运行 `python3 scripts/sync-main.py --check`。它重新获取远端，只核对，不改变工作树。确认主目录领先 0、落后 0，单独列出未提交内容。正式站对照获准发布的游戏构建，另记发布提交和后续文档提交。
4. 主目录未检出 main、有本地独有提交、暂存内容、代码改动、同名草稿或文档冲突时，先查差异，备份并校验，再做处理。不要强推或通过清理工作树消除差异。离线时注明主线未核验。

### 可选的本机命令和提醒

脚本仅依赖 Python 3 和 Git。新克隆可直接使用上述命令。若要让尚未合入脚本的旧工作树也能使用 `git sync-main`，可在可信的主目录中安装一份副本。在终端核对已有别名和文件，避免覆盖其他配置。脚本升级后按需更新本机副本。

```sh
common=$(git rev-parse --path-format=absolute --git-common-dir)
mkdir -p "$common/bio-local"
cp -i scripts/sync-main.py "$common/bio-local/sync_main.py"
git config --local alias.sync-main '!python3 "$(git rev-parse --path-format=absolute --git-common-dir)/bio-local/sync_main.py"'
git sync-main --check
```

可选的[提醒钩子](../scripts/git-hooks/reference-transaction)在 Git 更新 `origin/main` 且主目录落后或领先时打印提示，不联网、不改文件。没有后台轮询。先安装别名，确认没有自定义 `core.hooksPath` 和同名钩子，再在上面的终端执行以下命令。

```sh
if ! git config --get core.hooksPath && test ! -e "$common/hooks/reference-transaction"; then
  mkdir -p "$common/hooks"
  install -m 755 scripts/git-hooks/reference-transaction "$common/hooks/reference-transaction"
fi
```

修改同步逻辑后运行 `python3 scripts/test-sync-main.py`。它只使用临时本地仓库，覆盖正常快进、仅核对、文档冲突、代码和暂存修改、未跟踪和忽略的同名文件、分叉、错误分支、提醒及断网。

## 1. 自动化守卫

- `npm test`（`scripts/test-*.mjs`）+ `npm run lint`（只开 `no-undef`）。CI 同样三步：lint → test → build。
- 动过 `relay/lib/*` 或 `relay/server.js` 必须另跑 `cd relay && npm run smoke`（不进主 CI）。
- **假绿铁律**：fixture 从真模块改，绝不手搓「长得像」的对象；engine 测试的 ctx 必须与生产调用点逐字段一致；
  相对 import 带 `.js`（Node ESM 不补扩展名，漏了守卫就静默失效）。
- **新守卫必须配变异测试**：先在未修的代码上变红，再提交。
- **grep 型断言一律跑在去掉注释的源码上**。本项目已三次被自己写的注释骗出假绿/假红。
- 数字型 grep 必须带边界（`2%` 会匹配到 `12%`）。
- 教学守卫 `test-tutorial-solvable` 是规则复刻，不跑真组件：改了 `TutorialScreen` 的判定要同步改它的 `successors()`；
  别把兜底逃生阀加进模拟器（那等于把守卫阉割成永远绿）。
- 新增 `useState/useRef` 到 PvP host 引擎要登记进 `matchSnapshot` 的清单，否则 `test-match-snapshot` 红。
- 新增 localStorage key 要登记进 `saveManager.SAVE_KEYS`（或 `NON_SAVE_KEYS`），否则 `test-save-manager` 红。
- 新增教学 highlight 区域必须同时给出渲染分支和 `data-tut-lit` 标记；箭头方向不许写回数据（量出来的才不会和布局漂移）。
- 卡内新增任何一行都要挂 `data-cq` 钩子，否则它就是「无钩子的固定 px」（守卫 `test-hand-card-cq`）。

## 2. 浏览器走查（`vite preview`，端口 4174）

- 用 preview 不用 dev：沙箱里 dev 的 HMR 对懒加载块不可靠。起服务前先查端口，`EADDRINUSE` 会让你对着旧代码测。
- 先 resize 视口再看布局。家长门 prompt 答 56。
- React 状态是异步的：点击和读状态分两次调用。
- 无头 tab 是 `hidden` 的：rAF 不触发、Framer 动画冻在半途，截图会拍到假 bug。先查 `document.visibilityState`；
  注入 `*{opacity:1 !important}` 破掉 framer 冻在 `initial:{opacity:0}` 的元素，再用 JS `.click()` 驱动（React 合成事件收得到）。
- 量布局别信截图，读 `getBoundingClientRect()`：一次 JS 调用就能把容器/卡槽/比例/溢出/滚动条全测完。
- 走查教学和战斗时，从游戏入口开始，按屏幕上的按钮名称、对话框或已有的格位标记定位。打开详情再关闭，确认教学仍在原步骤、原选靶仍可继续。这样更换渲染框架后，同一套操作仍能验收。
- `node scripts/audit-watercolor-lessons.mjs http://127.0.0.1:4174/` 走完五课，检查同一块战场上的亮区、能量预览、六格宽度和毕业奖励。另跑一次 `QA_SIZE=320x568 QA_EXPENSIVE=1 QA_PLAY_MORE=1` 验证第二课先出白细胞，下一回合打完余牌后按钮只显示「准备攻击」。
- `QA_URL=http://127.0.0.1:4174/ QA_CASE=helpFlow node scripts/audit-camp-home.mjs` 检查邀请函、营地和第一课的帮助。用 `QA_CASE=firstCampaign QA_SIZE=320x568` 从新档打开关卡、选牌、编辑、换牌、出牌和攻击帮助，检查关闭后焦点、选牌、已选目标和队长点击区域。试着先点队长、手牌和刚上场的伙伴，确认不丢失操作。用 `QA_OUT` 指定已有的临时目录可留截图。
- `QA_URL=http://127.0.0.1:4174/ QA_CASE=recommendedDecks node scripts/audit-camp-home.mjs` 检查两主题首屏双推荐、选后按钮不跳动、切换队伍、保存、出战及每日挑战快捷开局。`QA_CASE=manualDeck` 从首战选蜜蜂，取消换队，补齐并保存，再从另一页的旧预览开始，检查新存的卡组仍在。`QA_CASE=resumeAfterDaily` 用已过三课和已完成今日挑战的存档，刷新后回营地继续 2-1，核对每日记录不变。
- `QA_URL=http://127.0.0.1:4174/ QA_CASE=bankBurst node scripts/audit-camp-home.mjs` 用隔离存档从「蛀牙军团」连过四回合。双方开局蓄能槽可见，己方从 0 存到 1、3、6、10。第五回合按钮显示「仅一次 · 5 → 15」，取出后能量旁出现 +10，按钮消失，提示淡出后仍有 15 点。改用 `QA_CASE=starsAndBank` 检查两套主题的 0 到 3 星、锁定关、历史最高星数、流感风暴的推荐队与自带世界树的牌组提示。
- `QA_URL=http://127.0.0.1:4174/ QA_CASE=playBeforeAttack QA_SIZE=320x568 node scripts/audit-camp-home.mjs` 检查首战第二回合漏出牌时的提醒、返回选牌、白细胞落位前后的能量和按钮，以及主动跳过后用蚂蚁攻击。
- `QA_URL=http://127.0.0.1:4174/ QA_CASE=firstCampaign node scripts/audit-camp-home.mjs` 从新档走到 2-1 第三回合，检查蚂蚁起手、选牌确认、守护选靶、1500 扣血飘字、白细胞剩余 1040 生命及 3500 攻击，再点标着「出击」的蚂蚁和上方的「对方队长」文字，核对队长已在视野内、扣了 1500 生命且仍是第三回合。重玩验证换牌和「让对方行动」。改用 `QA_CASE=starterTeams` 可检查前五关、自己选队、缺卡借队和草稿保留。用 `QA_SIZE=320x568` 和 `QA_SIZE=1024x768` 复查换牌布局和首战手牌可见性。去掉 `QA_CASE` 可检查完整流程，联机部分需要本机中继。浏览器走查脚本可用 `PLAYWRIGHT_MODULE` 和 `BROWSER_CHANNEL` 指定本机 Playwright 与浏览器。
- `QA_URL=http://127.0.0.1:4174/ QA_CASE=drawToDeck node scripts/audit-camp-home.mjs` 检查 390×844 十连抽、跳过新卡介绍、直接进入满编卡组、取消和确认替换、保存及返回同批结果。确认钱包、收藏和另一槽的草稿保持不变。
- 在 2-2 用推荐队先选血小板，点空位后切回蚂蚁，第 2 回合放血小板。核对目标与实际护盾。对手随机使用「感染爆发」，观察讲解条、两次毒发、加速和毒发倒下。初始手牌有两只蚂蚁时分别试召集和保留，确认只花 1 点能量。可用 `node scripts/test-enemy-actions.mjs` 和 `node scripts/test-partner-play.mjs` 复测固定场面。
- `node scripts/audit-watercolor-skills.mjs` 使用 Vite 在内存中构建技能检查，用隔离浏览器跑实际战斗。另在两种主题选中红细胞攻击蛀牙菌，查看详情再关闭，确认打掉 1200、自己剩 100，选靶时不遮住卡面。对方有守护时普通卡只能预览守护目标。
- 联机测试要在客人提交后暂缓向客人投递房主的回包。确认只有等待状态，恢复后才有对错、讲解和攻击结果。电脑连续出击时，分别尝试加速、打开详情、取消退出和直接离开，核对每位伙伴至多出击一次，正常结束时只交接一次。
- 教学的 hook（`bubbleRef`/`arrow`/`useLayoutEffect`）必须在所有早期 return 之前，放错是 React #310，只有 preview 走查能发现。
- 验「随视口重排」的东西（教学气泡跟着高亮目标走）：Browser 面板的 `resize_window` 改视口**不派发 `resize` / `orientationchange`**，
  靠它们重量的逻辑会看起来"没动"（气泡改横屏后压住手牌就是这样，不是接线错）。先 `window.dispatchEvent(new Event('resize'))` 再量；
  真机旋转必派发，最终以真机为准。

## 3. 部署回验（`npm run deploy` 的回执不算数，曾整晚没落地）

对 [bio.impermanence.cc](https://bio.impermanence.cc/) 和 [bio.socialcontract.capital](https://bio.socialcontract.capital/) 分别核验。涉及域名或反代变更时，检查两边的 `/api/health` 都返回包含 `ok: true` 的 JSON，再用两个独立浏览器环境分别从两站进入同一房间，确认双方可以交接回合。存档和离线缓存按网址隔离，使用测试存档核对导出和导入。

1. 从获准的游戏提交运行 `npm run build`，按相对路径记录 `dist/` 内每个文件的 SHA-256。发布后只读获取正式域名根路径和每个文件，根路径单独与 `dist/index.html` 比较。记录匹配数，旧版保留资源另列。遇到差异先核对提交、构建环境与扫描范围，再判断是否需要发布。
   - Tailwind 会扫描本地文件。若同一提交生成不同的 CSS，先用干净的源码副本对照。可在本机用 `.ignore` 隔离与项目无关的演示和草稿。它也影响部分搜索工具，Git 仍会显示这些文件。
2. `grep -l 关键字 dist/assets/*.js` 找出承载该功能的 chunk。教学/PvP/抽卡/Card 都在 lazy chunk 里，entry 里搜不到。
3. 到线上取同名文件：既比 md5，又数关键字；再加反向哨兵（被替换掉的旧写法计数为 0）。
4. 样式改动去 `index-*.css` 里验（Tailwind 类名不在 JS 里）；本地 entry 里同样是 0 就说明不是部署问题。
5. 运行时算出来的数（如图鉴总数 157）只能在页面上验，不能在 bundle 里 grep。
6. 数据改动的字面量压缩后常不存在（`playerEnergy:7`），按「关卡名前后取段 + 正则」定位。
7. 旧脚本仍返回 200 时核对响应类型与哈希。可能是为已打开的页面保留的旧脚本，也可能是回退到 HTML。
8. relay 用 `npm run deploy:api`，前端用 `npm run deploy`，两者分开跑（DEPLOY.md §4.3）。
9. 别照抄文档里记的旧 hash，每次自己重新 build + curl。

## 4. 通道纪律

- 工具输出可疑时用 `git status` / `md5` / `lsof` 独立回验，绝不信「成功」回执。
- worktree 里的子代理可能静默停在旧 commit 上，要它给 diff 证明再信「守卫是瞎的」这类结论。
