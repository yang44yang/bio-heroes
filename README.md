# 生物英雄传 · Bio Heroes

一款面向亲子共玩的生物科学卡牌游戏。孩子通过收集、组队和对战认识生物及其特性。游戏提供单人战役、教学、抽卡、图鉴和双人联机。

## 本地运行

使用 Node.js 22.12 或更新的兼容版本，在仓库根目录运行：

```sh
npm ci
npm run dev
```

按终端显示的地址打开游戏。要试玩双人联机，在另一个终端运行 `npm --prefix relay ci` 和 `npm --prefix relay start`。日常单机开发只需前端。主线的验收入口见[试玩观察清单](docs/PLAYTEST.md)。浅色水彩 UI 在本地分支 `codex/bio-theme-preview`，可运行 `git show codex/bio-theme-preview:docs/watercolor-playtest.md` 查看该分支的试玩指南。

## 接手项目

| 你要做什么 | 从哪里开始 |
| --- | --- |
| 第一次参与开发，或换一个 AI 工具 | 阅读[协作约定](AGENTS.md)，再看[当前交接](SESSION.md)。也可以把这两个文件直接交给工具阅读。 |
| 理解游戏、设计新卡 | [现行玩法](docs/game-rules.md)、[卡牌设计手册](docs/card-design.md) |
| 找到代码入口或更换技术框架 | [架构地图](ARCHITECTURE.md)说明当前界面、战斗引擎、数据、存档和联机的边界。 |
| 验收、发布或回查历史 | [验证方法](docs/VERIFY.md)、[部署说明](DEPLOY.md)、[变更记录](CHANGELOG.md) |
