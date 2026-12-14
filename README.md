# 生物英雄传 · Bio Heroes

一款面向亲子共玩的生物科学卡牌游戏。孩子通过收集、组队和对战认识生物及其特性。游戏提供单人战役、教学、抽卡、图鉴和双人联机，可切换经典与浅色水彩主题。

**[开始游戏](https://bio.impermanence.cc/) · [原地址](https://bio.socialcontract.capital/)**

两个网址可以用同一个房间码对战。浏览器按网址分别保存进度。想换到新网址继续玩，先在原地址的「设置」里选「导出存档」，再到新网址的「设置」里选「导入存档」，核对后确认恢复。旧版首页从「更多」进入。两个网址的后续进度不会自动同步。

## 本地运行

协作开发时先用 `git status --short --branch` 查看当前改动。在仓库根目录运行 `python3 scripts/sync-main.py`，把主目录安全快进到 GitHub 主线。只核对可加 `--check`。新克隆无需安装 Git 别名，详见[同步和可选提醒](docs/VERIFY.md#主目录与-github-对齐)。

使用 Node.js 22.12 或更新的兼容版本，在仓库根目录运行：

```sh
npm ci
npm run dev
```

按终端显示的地址打开游戏。要试玩双人联机，在另一个终端运行 `npm --prefix relay ci` 和 `npm --prefix relay start`。日常单机开发只需前端。离线试玩、平板测试与主题切换见[水彩试玩指南](docs/watercolor-playtest.md)。

## 接手项目

| 你要做什么 | 从哪里开始 |
| --- | --- |
| 第一次参与开发，或换一个 AI 工具 | 阅读[协作约定](AGENTS.md)，再看[当前交接](SESSION.md)。也可以把这两个文件直接交给工具阅读。 |
| 确认关卡与线上版本 | 正式战役共 5 章、34 关、102 星。见[第五章玩法](docs/game-rules.md#第五章海洋深渊)和[版本核验](docs/VERIFY.md#主目录与-github-对齐)。 |
| 理解游戏、设计新卡 | [现行玩法](docs/game-rules.md)、[卡牌设计手册](docs/card-design.md)、[新卡绘画标准与样张](docs/card-art.md) |
| 找到代码入口或更换技术框架 | [架构地图](ARCHITECTURE.md)说明当前界面、战斗引擎、数据、存档和联机的边界。 |
| 验收、发布或回查历史 | [验证方法](docs/VERIFY.md)、[部署说明](DEPLOY.md)、[变更记录](CHANGELOG.md) |
