# 生物英雄传 · 当前交接

## 后续待办

- [ ] [五章剧情与战中发现《来自黑暗花园的明信片》](docs/content-roadmap.md)已收录，暂缓接入。下次先试 3-1 换站位、5-4 找两位寄信人、2-1 三图排序。原电脑的 `SESSION.local.md` 有逐关提案和试玩入口。
- [ ] 讨论第六章《显微镜侦探社》。先用三张旧牌复原黏菌的照片，再决定是否做五关和两张新卡。尚未排期，不改当前游戏。

## 版本与交付（2026-12-12）

- [正式站](https://bio.socialcontract.capital/)的游戏提交为 [904b872](https://github.com/yang44yang/bio-heroes/commit/904b872a5a3b522fd329a90ce0aede3fa4f4af8b)。本次交付协作说明与同步工具。根路径和 203 个构建文件与本次构建一致，另验 17 个旧版脚本。保留线上文件。
- 曾从独立工作树发布，导致主目录落后 61 个提交。已快进至当时的 GitHub 主线 `14e02a7`。以新获取的 `origin/main` 确认当前版本，不要把历史提交号写死在同步命令中。
- 接手和每次更新 GitHub 主线后运行 `python3 scripts/sync-main.py`。收尾加 `--check`，确认主目录领先和落后都为 0。已安装别名的仓库可用 `git sync-main`。见[交付约定](AGENTS.md)和[同步方法](docs/VERIFY.md#主目录与-github-对齐)。
- 私人草稿和独立试玩保留在原电脑。如有 `SESSION.local.md` 和 `CHANGELOG.local.md`，在主目录查阅，避免写入共享历史。

## 游戏与待验证事项

- 正式战役 5 章 34 关，最高 102 星，教学另计 5 关。4-8 至少一星后进入「海洋深渊」，每关可自组或借牌。独立试玩航线的进度单独记录。见[现行玩法](docs/game-rules.md)和[架构地图](ARCHITECTURE.md)。
- 首页面向新档显示教学邀请，旧档可继续上次进度。经典和水彩均在主线。亲子试玩关注孩子能否独立续关、找到图鉴、看出 5-2 的守护空档和 5-5 的半血增援。[观察清单](docs/PLAYTEST.md) · [水彩复测](docs/watercolor-playtest.md)
- 联机协议 v6。仍需实体 iPad 验证 Safari 触控、旋转和主屏启动，双设备复测弱网答题与续局。浏览器模拟与实体设备分开记。
- 11 项审计修复及旧存档兼容已上线。合成旧档的 157 种、313 张卡与 13 项存储数据均保留。详见[发布及回退记录](CHANGELOG.md)。
- 历史交接和 9 月技术备注保留在 [14e02a7 的交接快照](https://github.com/yang44yang/bio-heroes/blob/14e02a7f4196369ef33f14fa18943923dd3128a2/SESSION.md)。
