# Composer Plus

Antigravity 桌面端与 IDE 的输入增强和主对话进度插件。插件基于零外部依赖的 Node.js ESM、0 工具 MCP 宿主与短连 CDP 注入实现，兼容 macOS、Windows 与 Linux，并自适应 Antigravity 原生日夜主题与 `glass-wallpaper-theme` 磨砂变量。

## 功能概览与依赖边界

四项核心模块均可在下拉菜单或 CLI 中独立开关：

| 模块 | 主要能力 | 是否依赖 `agy` CLI |
| :--- | :--- | :--- |
| **主对话任务阶段进度条** | 位于输入区与排队消息面板正上方，按主对话视图隔离分支提问与子代理；支持步骤百分比、思考中、后台生成工具参数、运行中工具目标、流式字速、接收中、等待云端响应与静默卡死告警，空闲自动收起 | 否 |
| **导出干净 Markdown** | 过滤系统提示与 `MODEL` 工具日志噪音，支持一键复制或弹出系统原生保存框导出 | 否 |
| **空输入框意图预测补全** | 每轮对话结束后调用本机 `agy` CLI 的 `gemini-helium-low` 预测下一句操作建议，按 `Tab` 填入待确认发送，按 `Esc` 隐藏，仅粘贴图片时保持可见 | 是 |
| **草稿一键润色与新对话交接** | 点击模型选择器右侧星标按钮或按 `Alt+Shift+P` 原地润色草稿并附撤销重试条；新对话交接生成结构化摘要并在末尾保留原始日志与干净归档路径 | 是 |

未安装 `agy` CLI 时，进度条与干净 Markdown 导出仍可独立正常工作，后台不会反复崩溃；完成 `agy` 安装并登录后，预测、润色与交接摘要会自动恢复可用。

## 实测截图

### 空输入框意图预测补全

![空输入框意图预测补全](assets/screenshots/ghost-predict.png)

### 主对话任务阶段进度条

![主对话任务阶段进度条](assets/screenshots/progress-bar.png)

### 下拉菜单与日夜主题自适应

| 日间浅色主题 | 夜间深色主题 |
| :---: | :---: |
| ![日间浅色主题下拉菜单](assets/screenshots/menu-light.png) | ![夜间深色主题下拉菜单](assets/screenshots/menu-dark.png) |

## 环境要求

1. **Node.js 22 及以上版本**：插件使用 Node.js 原生 ESM 与内置全局 `WebSocket`。
2. **Antigravity 桌面端或 IDE**：需携带 `--remote-debugging-port=0` 启动以提供本机 CDP 调试端口。
3. **Antigravity CLI `agy`**，用于意图预测、草稿润色与新对话交接摘要。插件固定调用本机 `agy` CLI 中的 `gemini-helium-low`，无需另配第三方 API Key。

## 步骤 1：安装并登录 `agy` CLI

若本机尚未安装 `agy` CLI，请先按系统执行官方安装命令。

### macOS 与 Linux

```bash
curl -fsSL https://antigravity.google/cli/install.sh | bash
```

默认安装路径为 `~/.local/bin/agy`。

### Windows PowerShell

```powershell
irm https://antigravity.google/cli/install.ps1 | iex
```

### Windows CMD

```cmd
curl -fsSL https://antigravity.google/cli/install.cmd -o install.cmd && install.cmd && del install.cmd
```

Windows 默认安装路径为 `%LOCALAPPDATA%\agy\bin\agy.exe`。

### 验证与首次登录

安装完成后，打开新终端验证版本并至少手动启动一次完成账号登录与初始化配置：

```bash
agy --version
agy
```

按屏幕提示完成登录后按 `Ctrl+D` 两次或输入 `/exit` 退出。插件后续调用非交互推理模式时会自动复用本机已保存的登录凭据。

若 `agy` 安装在非默认目录且未加入 `PATH`，可通过环境变量 `AGY_BIN` 指定完整可执行文件路径。

## 步骤 2：安装插件

将本仓库克隆到 Antigravity 全局插件目录并启用：

### macOS 与 Linux

```bash
git clone https://github.com/pigzzz104/agy-composer-plus.git ~/.gemini/config/plugins/agy-composer-plus
```

### Windows PowerShell

```powershell
git clone https://github.com/pigzzz104/agy-composer-plus.git "$env:USERPROFILE\.gemini\config\plugins\agy-composer-plus"
```

## 步骤 3：配置 CDP 调试启动器并重启

插件不会在安装时静默修改系统应用目录，也不会后台强杀客户端。

- 若本机已安装 `glass-wallpaper-theme`、`usage-monitor` 等兼容启动器，直接用原有调试启动器打开 Antigravity 即可生效，无需重复安装。
- 若本机尚无任何 CDP 启动器，按平台执行以下两条命令生成轻量启动器并重启 Antigravity：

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

启动器说明：

- `install` 会先扫描已有兼容启动器，检测到时默认直接复用；加 `--force` 才强制生成本插件独立启动器。
- `uninstall` 仅校验并删除本插件自有受管标记的启动器，不影响其他插件启动器。

```bash
node ~/.gemini/config/plugins/agy-composer-plus/scripts/setup-launcher.mjs status
node ~/.gemini/config/plugins/agy-composer-plus/scripts/setup-launcher.mjs uninstall
```

## 步骤 4：一键环境自检

安装并重启后，运行自检命令确认全部依赖就绪：

```bash
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs doctor
```

重点核对以下四项输出：

| 字段 | 正常值 | 异常处理 |
| :--- | :--- | :--- |
| `hasWebSocket` | `true` | 升级 Node.js 至 22 或更高版本 |
| `agyBinary.exists` | `true` | 按步骤 1 安装 `agy` CLI，或设置环境变量 `AGY_BIN` |
| `launcher.cdpConnected` | `true` | 运行 `setup-launcher.mjs install` 与 `relaunch` |
| `daemonLeaseAlive` | `true` | 确认插件已在 Antigravity 中启用并重新打开会话 |

## 常用交互与快捷方式

- **意图预测补全**：每轮主对话结束后在空输入框显示灰色建议，按 `Tab` 填入待发送，按 `Esc` 隐藏；仅粘贴图片时建议保持可见，输入文字后自动隐藏；`/` 或 `@` 菜单弹出时自动让出 `Tab`。
- **草稿一键润色**：点击模型选择器右侧星标图标或按 `Alt+Shift+P` 触发，润色后支持一键撤销或重试；检测到内联引用节点时保留原稿并提供复制或手动确认替换选项。
- **下拉菜单与开关**：点击星标旁下拉箭头展开菜单，可执行交接到新对话窗口、复制或另存干净 Markdown，以及即时开关各项功能。
- **日夜主题自适应**：自动跟随 Antigravity 浅色与深色主题实时切换表面、边框、阴影、告警色与滚动条配色。

## CLI 控制命令

```bash
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs status
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs doctor
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs launcher status
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs toggle progressBar on
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs toggle ghostPredict on
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs toggle draftPolish on
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs toggle exportHandoff on
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs stale-warn 15
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs max-turns 20
node ~/.gemini/config/plugins/agy-composer-plus/scripts/cli.mjs reset-worker
```

## 数据目录与生命周期

- 配置文件：`~/.gemini/agy-composer-plus-data/config.json`
- 干净导出目录：`~/.gemini/agy-composer-plus-data/exports/`
- 交接归档目录：`~/.gemini/agy-composer-plus-data/handoffs/`
- 运行态租约与清理账本：`~/.gemini/agy-composer-plus-data/runtime/`
- 后台守护进程通过租约保持全局单实例，关闭 Antigravity 后会随宿主管道关闭自动退出，并终止全部活动推理子进程、清理临时会话。

## 常见问题

- **安装后页面没有出现润色按钮和进度条**：通常是直接打开了普通 Antigravity 图标而非带调试端口的启动器。执行 `scripts/setup-launcher.mjs status` 查看 `cdpConnected`，为 `false` 时执行 `install` 与 `relaunch`。
- **进度条正常，但 Tab 预测、草稿润色或交接摘要无输出**：运行 `scripts/cli.mjs doctor` 检查 `agyBinary.exists` 是否为 `true`，并在终端手动运行一次 `agy` 确认登录状态有效。
- **需要彻底卸载**：先运行 `scripts/setup-launcher.mjs uninstall` 移除本插件生成的启动器，再在插件目录删除 `agy-composer-plus`；如需清空配置与导出文件，另行删除 `~/.gemini/agy-composer-plus-data/`。

## 版本历史

完整版本演进与变更记录见 [CHANGELOG.md](./CHANGELOG.md)。
