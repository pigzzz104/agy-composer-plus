# 更新日志

本文件记录 Composer Plus（`agy-composer-plus`）的版本演进与关键变更。`v1.0.0` 为首个稳定发行基线，后续版本号与前端注入 Bundle 版本号（`BUNDLE_VERSION`）保持一致。

## v1.5.7

### 临时预测与润色会话彻底清理
- 修正 `HeliumInferenceManager._cleanSingleConversation` 的清理成功判定：当 `agy conversations clean` 输出 `Skipped`、`locked` 或 `marked active`，或对应 `conversations/<cid>.db` 仍存在于磁盘时，即使退出码为 `0` 也保留账本记录并在 3 秒后自动重试，避免临时会话永久滞留。
- 在 `.db` 清理成功后同步删除 `antigravity-cli/brain/<cid>` 及其在 `presence`、`annotations`、`implicit` 中的衍生残留文件，并严格校验 UUID 与目录边界。
- 守护进程启动回收阶段自动巡检并清理已无 `.db` 且包含插件专属提示词指纹的历史孤儿 `brain` 目录。

## v1.5.6

### 进度条与斜杠命令补全弹窗层级避让
- 将 `[data-agy-cp="bar-stack"]` 的 `z-index` 从 `12` 下调至 `5`，低于输入框包装容器的 `z-index: 10`，防止进度条与操作横幅反盖在斜杠命令或 `@` 提及补全弹窗之上。
- 新增纯 CSS `:has()` 避让规则：当后续兄弟容器内存在可见 `[role="listbox"]`、`[role="menu"]` 或 `[contenteditable="true"][aria-expanded="true"]` 时，以 `opacity: 0` 与 `visibility: hidden` 隐藏 `bar-stack`，在不改变布局高度的前提下彻底消除半透明玻璃弹窗底部的穿字重影。

## v1.5.5

### 流式输出与侧栏动画期防重排优化
- 优化 `isBlockingOverlayOpen()`：增加结果缓存与侧栏动画期短路逻辑，扫描 `body > div, body > section` 前先按内联样式与类名预过滤非 `fixed` 节点，消除流式对话期间每轮心跳触发全量 `getComputedStyle` / `getBoundingClientRect` 同步样式重算的问题。
- 在检测到 `[data-main-content-body="true"][data-gwt-resizing="1"]` 时自动顺延 `sendHeartbeat()` 260ms，并临时关闭 `[data-agy-cp="progress-bar"]` 与 `[data-agy-cp="action-banner"]` 的 `backdrop-filter`，避免与侧边栏展开/收起动画争抢主线程与 GPU 合成层。
- 同步 `plugin.json`、`BUNDLE_VERSION` 与单元测试版本断言至 `1.5.5`。

## v1.5.4

### 润色、交接与导出性能全面提速
- 一次性推理子进程（草稿润色、交接摘要）改为收到 `result` 后立即返回，后台异步清理临时 CLI 会话，`dispose` 完整等待账本回收与备用进程释放。
- 新增输入草稿与展开菜单时的按意图 `/api/prewarm` 预热机制，支持备用一次性进程免重拉领用，显著缩短首次润色与交接响应延迟。
- 交接事务改为按窗口隔离、激活后单目标原子领取与防并发双领，长对话交接上下文切片改为按优先级分配预算（保留首轮目标与最近两轮修正结论）。

## v1.5.2 – v1.5.3

### 幽灵补全防重叠与窄输入框适配
- 修复 Lexical 拦截 `paste` 且不触发 `input`、或直接通过 DOM 变更写入文本/空格/换行时幽灵建议与正文短暂重叠的问题，在 `beforeinput`、`drop`、`MutationObserver` 与 `Tab` 采纳提交前即时隐藏补全，同时保持仅粘贴图片附件时建议可见不闪烁。
- 窄输入框下将幽灵补全约束为单行省略并固定右侧 `Tab` 徽章位置，补充幽灵补全实测截图。

## v1.0.0

### 首个稳定发行版本
- **核心架构**：零外部依赖 Node.js ESM、0 工具 MCP Stdio 宿主、全局单实例租约守护进程、本地回环 HTTP 桥接与短连 CDP 实时注入，全面兼容 macOS、Windows 与 Linux。
- **主对话任务阶段进度条**：按主对话视口隔离支线提问与子代理，挂载于输入区上方原生 Flex 流，支持步骤百分比、四段子状态（思考中、后台生成工具参数、运行中工具目标、流式输出）、流式字速、等待云端响应与静默卡死告警，空闲自动收起；遇到灯箱/弹窗自动退让。
- **空输入框意图预测补全**：固定调用本机 `agy` CLI（`gemini-helium-low`）同会话复用预测热进程，支持 `Tab` 单次写入采纳、`Esc` 隐藏、`/` 与 `@` 菜单自动让出以及无 Hook 场景自然收尾兜底。
- **草稿一键润色与干净导出/新对话交接**：支持模型栏右侧星标按钮与 `Alt+Shift+P` 原地润色（附撤销/重试条与内联引用节点保护）、一键复制或原生保存框导出干净 Markdown，以及生成结构化交接摘要并保留原始日志与归档路径。
- **跨平台体验与主题自适应**：内置跨平台 CDP 启动器自动探测、互认复用与精准卸载（`setup-launcher.mjs`），支持 Windows 默认 `agy.exe` 路径发现、一键 `doctor` 环境自检与深浅日夜主题及 `glass-wallpaper-theme` 玻璃变量自适应。
