# Composer Plus

Antigravity 桌面端与 IDE 的对话输入增强与主对话任务进度插件，内置四个可独立开关的模块：

- **主对话任务阶段进度条**：在主对话运行期间实时显示当前步骤百分比、思考中、后台生成工具参数、运行中工具目标与流式回复字速，自动隔离分支提问与子代理，空闲自动收起。
- **空输入框意图预测补全**：每轮对话结束后调用本机 `agy` CLI `gemini-helium-low` 预测下一句操作建议，按 `Tab` 填入待确认发送，按 `Esc` 隐藏，仅粘贴图片时保持可见。
- **草稿一键润色**：位于模型选择器右侧图标按钮，也支持快捷键 `Alt+Shift+P`，原地改写并保留撤销与重试条。
- **导出干净 Markdown 与交接到新对话窗口**：过滤工具日志噪音，支持复制到剪贴板、原生保存框导出，以及生成结构化摘要交接到新对话窗口。

## 首次启用与 CDP 调试启动器

插件通过本机 CDP 端口向 Antigravity 窗口注入界面，不会在安装时静默修改系统目录或自动强杀客户端。

- 若本机已安装 `glass-wallpaper-theme`、`usage-monitor` 等兼容调试启动器，直接通过原有启动器启动 Antigravity 即可自动生效，无需重复安装。
- 若本机尚未配置任何 CDP 启动器，按平台执行以下两条命令生成并重启：

### macOS 与 Linux

```bash
node ~/.gemini/config/plugins/agy-composer-plus/scripts/setup-launcher.mjs install
node ~/.gemini/config/plugins/agy-composer-plus/scripts/setup-launcher.mjs relaunch
```

### Windows PowerShell

```powershell
node "$env:USERPROFILE\.gemini\config\plugins\agy-composer-plus\scripts\setup-launcher.mjs" install
node "$env:USERPROFILE\.gemini\config\plugins\agy-composer-plus\scripts\setup-launcher.mjs" relaunch
```

检查当前状态或仅卸载本插件自行生成的启动器：

```bash
node ~/.gemini/config/plugins/agy-composer-plus/scripts/setup-launcher.mjs status
node ~/.gemini/config/plugins/agy-composer-plus/scripts/setup-launcher.mjs uninstall
```

## 常用控制命令

```bash
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs status
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs doctor
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs toggle progressBar on
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs toggle ghostPredict on
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs toggle draftPolish on
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs toggle exportHandoff on
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs stale-warn 15
```

## 数据目录

- 配置与持久化目录：`~/.gemini/agy-composer-plus-data/`
- 关闭 Antigravity 后，插件守护进程与 MCP 宿主会随宿主管道关闭自动退出并清理临时会话。
