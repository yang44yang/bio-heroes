# 玩家反馈收件与提醒

## 玩家看到什么

营地设置和经典首页「更多」都有「反馈问题」。教学、联机大厅、战斗菜单、结算和错误恢复页也能打开。玩家选一个类别，可以补充 240 字以内的描述。提交前显示页面、关卡、回合、阶段、主题、设备类别和前端构建版本。反馈组件不读取存档、卡牌、房间码、日志、截图或联系方式。联机时对局继续。

只有点发送才会尝试保存一份本机草稿。网络失败或丢失回执后可重试或删除。重试保留原场景和提交 ID，改动文字或类别后生成新 ID。收到有效编号后清掉草稿，超过 7 天的草稿在下次打开时丢弃。草稿不随存档导出。重置游戏时一并清除。

## 收件端

- 正式双站和本机预览使用同源 `POST /api/feedback`。独立静态镜像隐藏入口。中继的 HTTP 入口与联机消息分开，不修改对局协议或缓存规则。
- 只接收 JSON，限制 4096 字节、固定字段和合法场景。每分钟每个来源地址最多 8 次，全站 60 次。仅在内存中计数，反馈文件不记录 IP。公网入口由 Caddy 转发到本机，来源检查不能替代限流。
- 单实例收件，每份反馈对应一个文件，目录权限 0700，文件权限 0600。文件写入、同步并以提交 ID 原子发布后才回执。相同 ID 和内容返回同一编号，内容冲突返回 409。存储不可用或满 10000 条时返回 503，玩家保留草稿。
- 收件目录启动时及每 24 小时清理满 90 天的记录，包括尚未投递的记录。第三方副本和备份有独立的保留策略。通知默认关闭。启用后会处理目录中仍在保留期且该渠道未投递的记录，切勿与测试目录混用。

## 配置与发布

正式发布前按 [部署说明](../DEPLOY.md) 核对当前主站、两个游戏域名和中继。确认游戏没有活跃连接，备份站点、中继和原服务配置。游戏已有同源代理。为 `bio-relay.service` 添加独立的 systemd drop-in，收件目录留在部署目录外。示例配置如下。

```ini
[Service]
StateDirectory=bio-heroes
StateDirectoryMode=0700
Environment=BIO_FEEDBACK_DIR=/var/lib/bio-heroes/feedback
EnvironmentFile=-/etc/bio-heroes/feedback.env
```

通知密钥只在服务器权限 0600 的环境文件内设置，不放进 Git、前端、Notion 文档或聊天。只开通经确认的目的地。

| 目的地 | 服务器变量 | 行为 |
| --- | --- | --- |
| 服务器收件箱 | `BIO_FEEDBACK_DIR` | 未设置时使用用户主目录下的 `.local/share/bio-heroes/feedback` |
| Notion Bug Tracker | `BIO_NOTION_SOURCE`、`BIO_NOTION_TOKEN` | 使用数据源 UUID 和独立的内部连接，限定到该库并授权读取、插入。聊天里的 Notion 连接不等于服务器凭据 |
| 企业微信群机器人 | `BIO_WECOM_KEY` | 只填 webhook 的 key，推送编号和场景摘要 |
| Telegram | `BIO_TELEGRAM_TOKEN`、`BIO_TELEGRAM_CHAT` | 未配置企业微信时启用，只推送摘要 |

Notion 使用 [2025-09-03 数据源 API](https://developers.notion.com/guides/get-started/upgrade-guide-2025-09-03)。每次先按「反馈编号」[查询](https://developers.notion.com/reference/query-a-data-source)，不存在时才[新建](https://developers.notion.com/reference/post-page)。`Bug` 为标题，`反馈编号` 为文本，`收到时间` 为日期，`Priority` 为选择，`Status` 沿用库默认。卡住和卡牌奖励问题优先。默认只同步摘要，玩家原文留在收件箱。确认数据库仅授权给处理人员后，才可选设 `BIO_NOTION_INCLUDE_MESSAGE=1` 写入 `Expected vs Actual`。手机提醒从不包含原文。[Telegram 接口](https://core.telegram.org/bots/api#sendmessage)使用纯文本。

工作进程每 2 秒分别检查两个渠道，失败 15 秒后重试并逐步退避到 1 小时，重启后根据文件恢复。相同版本、页面、关卡、阶段和类别的同批手机提醒合并并计数，每份反馈独立保存。手机服务确认前断线可能产生重复提醒，请以编号为准。30 秒内收到提醒是常规网络下的验收目标。

先发布 `relay/server.js`、`relay/feedback*.js` 和 `relay/lib/feedbackSchema.js`，重载服务配置并在无对局时重启。确认健康、目录权限、双站 GET 收件路径均为 405，再发布前端。核对两站构建、同一 ID 重试、手机到达时间、Notion 唯一记录和双端联机。回退先还原首页，保留静态资源和收件目录。如需回退中继，确认没有对局再恢复旧文件及原服务配置，已打开的新页面发送失败仍可保留草稿。

## 查看与回验

在有权限的服务器终端运行以下命令。默认列出最近 20 条摘要，持续监听时只输出新增编号，按编号单独查原文。没有公网读取接口。

```sh
cd /opt/bio-relay
export BIO_FEEDBACK_DIR=/var/lib/bio-heroes/feedback
node feedback-list.js --watch
node feedback-list.js BH-0123456789AB
```

本地验证使用独立目录、无外部通知凭据的中继和构建预览。各进程在不同终端运行，浏览器测试沿用 [验证说明](VERIFY.md) 的 Playwright 配置。

```sh
npm test
npm run lint
npm run build
npm --prefix relay run smoke
BIO_FEEDBACK_DIR="$(mktemp -d)" npm --prefix relay start
npm run preview -- --host 127.0.0.1 --port 4317 --strictPort
node scripts/audit-feedback.mjs
QA_REPORT=1 node scripts/audit-camp-home.mjs
```

`audit-feedback` 仅允许本机 URL，会实际写入一份合成反馈。自动测试替换外部请求，覆盖回执丢失、重启后查重、合并通知、限流、过期和存储错误。真实通知需在目的地确认后另行回验。
