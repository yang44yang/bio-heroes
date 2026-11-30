# 探险营地首页的回退

## 切换单个设备

在新版首页点右上角设置，选「切换到旧版首页」。想换回来，在旧首页点「更多」→「切换到探险营地」。选择保存在当前浏览器。两个首页共用金币、收藏、卡组和教学、战役进度。

也可以[临时打开旧版首页](https://bio.socialcontract.capital/?home=legacy)或[临时打开探险营地](https://bio.socialcontract.capital/?home=camp)。打开普通网址时，沿用设备保存的首页选择。

## 恢复整站

本次改版前的 Git 主线为 `ba45b69`。2026-11-30 已从正式站归档实际静态文件，在独立目录解包，通过 313 项 SHA-256 核验。以下命令在部署主机执行。先核对当前发布记录，确认需要恢复到这一版。保留公开目录中的历史哈希资源，可供已打开的游戏继续使用。

```sh
set -eu
backup=/var/backups/bio-heroes/pre-expedition-home-20261130.Q5fspn
site=/var/www/bio
restore_dir=$(mktemp -d)
(cd "$backup" && sha256sum -c archive.sha256)
tar -xzf "$backup/site.tar.gz" -C "$restore_dir"
(cd "$restore_dir" && sha256sum --quiet -c "$backup/SHA256SUMS")
rsync -ac --exclude=/index.html "$restore_dir/" "$site/"
entry=$(mktemp "$site/.home-rollback.XXXXXX")
install -m 0644 "$restore_dir/index.html" "$entry"
mv -f "$entry" "$site/index.html"
(cd "$site" && sha256sum --quiet -c "$backup/SHA256SUMS")
curl -fsS --compressed https://bio.socialcontract.capital/ | sha256sum
```

此版首页的 SHA-256 应为 `6e31da378ffd19c8bb39b97648fb2dc6eda64222a89ea853e4881f2625c71e0c`。浏览器重新打开正式站，用已有存档检查金币、图鉴、卡组和关卡。若需要长期恢复旧代码，从当前主线建立修复提交；整站文件切换可以独立于 Git 执行。

## 本地复验

运行生产构建和本地预览，再启动本机中继。设置 `QA_URL` 指向预览、`PLAYWRIGHT_MODULE` 指向可用的 Playwright、`BROWSER_CHANNEL` 指向本机浏览器。运行 `node scripts/audit-camp-home.mjs`。

设置 `QA_BASELINE_DIST` 为备份的解包目录，可在同一浏览器来源加载旧站、访问战役再恢复新版，逐项比对正式存档。可用 `QA_STORAGE_STATE` 传入从旧站创建的独立测试档。关卡书签保存在战役字段 `homeResume`，恢复到该关开头。旧版本继续读取已有星数及领奖记录。
