---
name: agy-composer-plus
description: 管理 Composer Plus 插件的任务阶段进度条、空输入框意图预测补全、草稿润色以及干净 Markdown 导出与新对话交接功能。用户要求查看插件状态、切换某项功能开关、调节静默告警阈值或重置预测进程时使用。
---

# Composer Plus 控制技能

本插件采用 0 工具 MCP 宿主、CDP 多窗口注入、跨平台 Node 生命周期钩子与本机 `agy` CLI `gemini-helium-low` 会话隔离推理池。

## 常用命令

```bash
# 查看守护进程、CDP 目标、配置与 Helium 预测进程状态
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs status

# 运行跨平台环境自检
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs doctor

# 检查、生成或复用 CDP 调试启动器，以及重启 Antigravity
node ~/.gemini/config/plugins/agy-composer-plus/scripts/setup-launcher.mjs status
node ~/.gemini/config/plugins/agy-composer-plus/scripts/setup-launcher.mjs install
node ~/.gemini/config/plugins/agy-composer-plus/scripts/setup-launcher.mjs relaunch
node ~/.gemini/config/plugins/agy-composer-plus/scripts/setup-launcher.mjs uninstall

# 独立开关各项功能
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs toggle progressBar on
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs toggle ghostPredict on
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs toggle draftPolish on
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs toggle exportHandoff on

# 调节静默卡死告警阈值与预测热进程最大轮数
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs stale-warn 15
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs max-turns 20

# 重置常驻 Helium 预测进程并触发临时会话清理
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs reset-worker
```

## 首次未生效排查引导

当用户反馈插件安装后页面未出现润色按钮或进度条时，先执行 `scripts/setup-launcher.mjs status` 或 `scripts/cli.mjs doctor`。若 `cdpConnected` 为 `false`，向用户说明需要启用带 `--remote-debugging-port=0` 的兼容启动器；征得用户确认后，依次执行 `install` 与 `relaunch`。若本机已有 `glass-wallpaper-theme` 或 `usage-monitor` 等兼容启动器，`install` 会直接复用，不会重复生成。

## 数据与配置目录

- 配置文件：`~/.gemini/agy-composer-plus-data/config.json`
- 干净导出目录：`~/.gemini/agy-composer-plus-data/exports/`
- 交接归档目录：`~/.gemini/agy-composer-plus-data/handoffs/`
- 运行态租约与清理账本：`~/.gemini/agy-composer-plus-data/runtime/`
