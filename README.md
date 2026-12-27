# dsh-useragents

> [English](README.en.md) | 中文

**DeepSeek Harness 的用户自定义子智能体：用 Markdown 定义，在设置页编辑，在对话里委派。**

[![npm version](https://img.shields.io/npm/v/dsh-useragents.svg)](https://www.npmjs.com/package/dsh-useragents)
[![DSH](https://img.shields.io/badge/DSH-%5E0.4.0--rc.1-4d6bfe.svg)](https://github.com/deepseek-ai/deepseek-harness)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

DeepSeek Harness（DSH）的用户自定义子智能体。定义以带 YAML frontmatter 的 Markdown 文件形式保存在 `.dsh/agents`；设置页面通过结构化表单编辑它们，并在保存时写回 Markdown。两个模型工具分别提供发现（`list_useragents`）与委派（`subagent_user`）能力。

## 安装

bundle 补丁会插入一条 Host 记录（`id: useragents`，`name: dsh-useragents`）。Host 端负责注册工具、子代理运行时钩子以及 `useragents` Remote；Client 端负责注册 **Useragents / 子智能体** 设置分区及其导航图标。

### 环境要求

| 项目 | 要求 |
|---|---|
| DeepSeek Harness | `^0.4.0-rc.1`（`engines.dsh`）— 0.4 系列；不支持 DSH 0.3.x 及更早版本。 |
| 环境 | 桌面版或 Web 版 profile（需要宿主平面与 `settings.section` 插槽）。 |

### dsh-market 插件市场（推荐）

若安装了 dsh-market 插件，在 **插件市场** 页面搜索 **dsh-useragents** 安装。

### DSH Desktop

1. 打开 **插件** 页面。
2. 选择 **添加插件**，安装 `dsh-useragents`；安装本地源码时选择本插件目录。
3. 启用该 Bundle。如果 DSH 提示，请重新打开窗口或重启 DSH。

### 命令行（Web / 自定义 profile）

安装：

```bash
dsh plugin --profile <profile> add dsh-useragents
```

更新：

```bash
dsh plugin --profile <profile> update dsh-useragents
```

从本地源码安装时，把包名换成插件目录的绝对路径（会以 `link:` 依赖链接）：

```bash
dsh plugin --profile <profile> add "D:\path\to\dsh-useragents"
```

把 `<profile>` 换成目标 profile 名（通常是 `web`）。

**DSH Desktop 的 `desktop` profile 由 Electron 应用自己管理**：请在桌面端的插件页（或 dsh-market）里安装；`dsh` 命令会拒绝管理 `desktop` profile。

### 确认已加载

- **插件** 页面出现 `dsh-useragents` Bundle 及其插件条目；
- **设置 → Useragents / 子智能体** 出现该设置分区；
- 新建会话后，模型可调用 `list_useragents` 与 `subagent_user`。

### 依赖明细

| 类别 | 依赖 | 版本 | 说明 |
|---|---|---|---|
| 运行时 npm 依赖 | `yaml` | `^2.6.0` | 解析与序列化带注释的 YAML frontmatter；安装 bundle 时带入，是唯一的运行时依赖。 |
| 宿主提供（peer） | `@deepseek-ai/cordis` | `~4.3.0` | Cordis 插件框架。 |
| 宿主提供（peer） | `@deepseek-ai/dsh-home-paths` | `^0.4.0-rc.1` | 解析 `$DSH_HOME` 路径。 |
| 宿主提供（peer） | `@deepseek-ai/dsh-system-prompt` | `^0.4.0-rc.1` | 注册角色前缀 `deployment:persona-prefix`。 |
| 宿主提供（peer） | `@deepseek-ai/dsh-tools` | `^0.4.0-rc.1` | 工具限制 `tools.restrict`。 |
| 宿主注入（client） | `@deepseek-ai/dsh-client-locale`、`@deepseek-ai/dsh-client-ui-settings`、`@deepseek-ai/dsh-api-remotes` | 由宿主决定 | 见 `package.json` 的 `dsh.client.inject`，无需单独安装。 |

peer 依赖与 client 注入项均由 DSH 宿主提供；没有额外的 `devDependencies`，`pnpm install` 只拉取 `yaml`，测试使用 Node 内置的 `node --test`。

## 存储与作用域

| 作用域 | 目录 |
|---|---|
| 用户级 | `$DSH_HOME/agents/*.md`（或 `*.markdown`） |
| 工作区级 | `<workspace>/.dsh/agents/*.md`（或 `*.markdown`） |

- 只读取直接子级的 `.md` / `.markdown` 文件（扩展名不区分大小写）；隐藏文件和子目录会被忽略。
- 先加载用户级定义，再加载工作区级定义。工作区中同名（`name`）的子智能体会**整体替换**用户级定义（不做字段合并）。
- 每次列表/工具调用都直接读取磁盘，因此保存表单后立即生效，无需缓存或文件监听。
- 错误文件不会被静默忽略：它们会产生诊断信息，并显示在设置页面中。
- 同一作用域内出现重复的 `name` 时，所有相关文件都会被排除并产生诊断信息。

### Markdown 格式

```markdown
---
name: reviewer
description: 审查代码改动，指出正确性、边界条件与可维护性问题
context: fresh
model: inherit
tools:
  - read
  - glob
  - grep
delegate: false
agentsMd: true
enabled: true
order: 100
---
你是一名严谨的代码审查员。
...
```

- 第一行必须是 `---`；下一个 `---` 行结束 frontmatter。剩余正文会被去除首尾空白，且必须非空。
- 编码为 UTF-8，换行符为 LF。读取时容忍 BOM 和 CRLF 输入。
- `name` 必须等于文件名主干（不含 `.md` / `.markdown`）；若不一致会产生诊断信息，且该文件不会被加载。
- 表单保存时会保留未知的 frontmatter 键。通过 `yaml` 的 Document API 尽最大努力保留 YAML 注释。

## 字段

| 字段 | 类型 / 默认值 | 含义 |
|---|---|---|
| `name` | 字符串，必填 | 唯一标识符；同时也是文件名主干，以及传给 `subagent_user` 的 `agent` 参数值。必须匹配 `^[a-z][a-z0-9-]{2,49}$`。 |
| `description` | 字符串，必填 | 路由说明，展示给模型并作为 GUI 列表摘要。 |
| 正文（Markdown） | 字符串，必填 | 注入子代理的系统提示词 / 角色设定。 |
| `context` | `'fresh' \| 'fork'`，默认 `fresh` | `fresh` 使用 `spawn` provider（空对话）；`fork` 使用 `fork` provider（继承父代理已完成的轮次）。 |
| `provider` | 字符串，可选 | LLM 供应商 id；与 `model` 配对使用；省略表示跟随主对话。 |
| `model` | 字符串，可选 | LLM 模型 id；`inherit` 或省略表示跟随主对话。显式模型必须提供 `provider`。 |
| `reasoningEffort` | 字符串，可选 | 推理强度 id。省略时：继承模型沿用父代理的档位；显式模型使用所选模型的默认值。 |
| `maxTokens` | 正整数，可选 | 每次模型回复的输出 token 上限；省略时继承父代理。 |
| `tools` | `'*' \| string[]`，默认 `'*'` | 工具白名单。`*` 继承全部工具；`[]` 不授予任何工具；数组表示仅允许列出的工具。`run_code` 为保留项，会被拒绝。 |
| `disallowedTools` | `string[]`，默认 `[]` | 工具黑名单，在继承/白名单之后生效。`run_code` 会被拒绝；未知工具名可接受。 |
| `delegate` | 布尔值，默认 `true` | 为 `false` 时，从子代理中移除 `subagent`、`subagent_fork`、`subagent_user`、`list_useragents`，并将 `maxDepth` 限制为子代理自身的深度。 |
| `agentsMd` | 布尔值，默认 `true` | 是否注入 AGENTS.md / CLAUDE.md 上下文。`context: fork` 要求 `agentsMd: true`；`fresh` + `false` 会从子代理的预步骤消息中过滤掉 `agent-instructions` 消息。 |
| `enabled` | 布尔值，默认 `true` | 停用的子智能体仍在设置中可见，但模型无法调用。 |
| `order` | 整数，默认 `100` | 排序权重；数值越小越靠前（相同则按 `name` 排序）。 |

## 模型工具

### `list_useragents`

无参数。解析调用方的工作区，读取生效的用户级 + 工作区级定义，仅保留 `enabled: true` 的子智能体，并按 `order` 再按 `name` 排序。

返回 `{ fieldDocs, agents }`，其中每个子智能体都带有其 `scope`（`user` / `workspace`）和规范化后的生效 YAML frontmatter（已填充默认值，`model: inherit` 或显式值，`tools: '*'` 或数组，不含正文）。渲染文本先列出英文字段定义，再列出每个子智能体的 frontmatter。

### `subagent_user`

参数：

- `agent` —— 已启用的用户自定义子智能体的名称。
- `description` —— 简短任务描述，用作子代理的标签。
- `prompt` —— 完整、自包含的任务描述。
- `name` —— 可选，面向模型的子代理名称（规则与内置 `subagent` 工具相同）。

执行流程：

1. 解析调用方工作区并查找已启用的定义；名称未知或已停用时失败，并返回可用名称列表。
2. `provider = context === 'fork' ? 'fork' : 'spawn'`。
3. 构建 `agentOptions`：
   - 显式模型：`{ provider, model, reasoningEffort?, maxTokens? }`；
   - 跟随主对话：仅包含已配置的 `reasoningEffort` / `maxTokens`（两者都未设置时省略）。
4. 通过 `ctx.subagents.resolveMaxDepth()` 计算 `maxDepth`；`delegate: false` 会将其收紧到子代理当前深度。解析出的上限始终传给 `startActivation`，因此不会绕过 Host 设置。
5. 预留一个 `childId`，将子代理映射持久化到 `$DSH_HOME/state/dsh-useragents/children.json`（原子写入），然后调用 `ctx.subagents.startActivation({ provider, childId, label, name?, prompt, parent, signal, delivery: 'parent', agentOptions?, maxDepth? })`。启动失败时移除映射并重新抛出错误。
6. 返回 `{ kind: 'activation', name }`，渲染为 `started subagent <name>`。

模型无法在调用时覆盖 `provider` / `model` / `reasoningEffort`。

### 子代理运行时（`agent/created`）

当某个子代理匹配到持久化的映射时，其定义会应用到 `agent.ctx`：

- **角色设定**：以正文文本在 deployment persona 顺序上注册 `deployment:persona-prefix`。
- **工具白名单**：当 `tools` 为数组（含 `[]`）时调用 `tools.restrict({ allow })`。
- **工具黑名单 / 委派**：对 `disallowedTools` 调用 `tools.restrict({ deny })`；`delegate: false` 时还会加入委派工具。
- **AGENTS.md 抑制**：当 `agentsMd: false` 时，前置的 `agent/pre-step` waterfall 监听器会过滤掉 `source.kind === 'agent-instructions'` 的消息。
- 由于映射已持久化，使用 `send_message` 冷恢复子代理时，`agent/created` 会再次触发并重新应用定义。

## 设置页面

设置 → **Useragents / 子智能体**（`settings.section` 的 id 为 `useragents`，order 为 `24`，并带有 `settings.section.icon`）。

- **列表视图**：作用域切换（`User` / `Workspace`）、工作区选择器（已注册的工作区；无工作区时禁用）、按名称/说明/模型/工具/作用域搜索、刷新、新建。列表行显示上下文、模型、工具摘要、`Overrides user`（覆盖用户级）徽标、说明、启用开关（`setEnabled`）和编辑按钮。诊断信息显示在可折叠的警告卡片中。加载时使用骨架行；空状态和错误状态均有处理。
- **列表视图细节**：页头显示计数胶囊（`N subagents`、`N disabled`、搜索时的结果数）以及当前作用域的文件路径；搜索框带清除按钮；列表行依次错峰入场，说明文字截断为两行，停用行变淡；空状态使用分区图标。离开编辑器后，焦点返回到刚编辑的那一行（删除后返回“新建”按钮）。
- **编辑视图**：身份、上下文与模型、能力边界、生命周期四张卡片，外加一个只读的可折叠 Markdown 预览（通过 `preview` Remote 防抖 250ms），并带“复制 Markdown”按钮。校验错误内联显示，并通过 `aria-describedby` / `aria-invalid` 关联。变更过的字段在标签旁显示圆点，页头显示“有未保存的修改”胶囊；名称字段预览将要写入的文件名；所选模型显示其目录描述。保存/取消/删除位于吸底的操作坞中。打开编辑器时，新建会聚焦名称输入框，编辑会聚焦标题。
- **Fork 锁定**：选择 `context: fork` 会强制开启 `agentsMd` 并禁用其开关；切回 `fresh` 时解锁并保留当前值。
- **工具编辑器**：`All tools`（全部工具）、`Selected tools`（选中工具）、`All except`（全部除外），带已知工具的复选框网格（危险工具有标记），选中模式下可选的“同时排除”，以及自定义工具名输入框。
- **操作**：保存（旋转图标、短暂显示 ✓ 后返回列表）、取消（有未保存修改时显示内联放弃确认）、删除（内联确认，焦点落在确认按钮上；Escape 取消）。编辑器中按 Escape，干净时返回列表，有修改时显示放弃确认。
- **键盘**：在编辑器任意位置按 `Ctrl`/`Cmd`+`S` 保存；Escape 先退出确认框，再退出编辑器。
- **模型目录**：从 `ctx.remote.models.catalog()` 实时加载。加载失败时页面显示错误和重试按钮，手动填写供应商/模型的输入框仍可用；`Follow main conversation`（跟随主对话）保持可用。
- **国际化**：所有可见文本使用 `useragents` 语言命名空间，包含 `en` 和 `zh` 字典。
- **主题与动效**：颜色来自 `--dsw-alias-*` 主题 token 并带回退值；时长为 120–200ms，缓动为 `cubic-bezier(0.2, 0.8, 0.2, 1)`；`prefers-reduced-motion: reduce` 时动画/过渡压缩为 0.01ms。

Client 端是单个自包含的 `window.__ModuleLoader__.load({ id: 'dsh-useragents', factory })` 文件（DSH 的 client 模块格式在这里无需构建步骤），内部分为 i18n、常量、Remote 描述符、样式、组件和插件入口几个部分。

## Host Remote

命名空间 `useragents`（手写的 Typert 描述符，每个方法一个 `input` 参数）：

| 方法 | 输入 | 结果 |
|---|---|---|
| `list` | `{ scope, workspacePath? }` | `{ agents, diagnostics }` |
| `save` | `{ scope, workspacePath?, originalName?, agent }` | `{ agent, renamedFrom? }` |
| `delete` | `{ scope, workspacePath?, name }` | `{ deleted: true }` |
| `setEnabled` | `{ scope, workspacePath?, name, enabled }` | `{ agent }` |
| `preview` | `{ agent, originalName?, scope?, workspacePath? }` | `{ raw }` |

- 当 `workspaceRegistry` 可用时，工作区请求必须指定一个已注册的工作区（Windows 上路径比较不区分大小写）：工作区目录通过 DSH 0.4 的 `workspaceRegistry.environments.mainDirectory(workspace.defaultEnvironmentId)` 解析，旧版 `Workspace.path` 仅作回退；否则路径必须是已存在的绝对目录。
- `save` 会保留未知的 frontmatter 键，写入前用同一解析器校验生成的 Markdown，采用原子写入（临时文件 + 重命名，并在 Windows 上安全替换/回滚），当 `name` 变化时重命名文件（拒绝覆盖已存在的目标）。
- `setEnabled` 只修改现有 YAML 文档中的 `enabled` 字段，而非重写整个表单。
- `preview` 使用与 `save` 相同的序列化器，且从不写入磁盘。

## 开发

```powershell
pnpm install
node --test test/*.test.js
```

单元测试覆盖 frontmatter 拆分与往返、未知字段/注释保留、模型模式、校验规则、作用域合并与覆盖、诊断、排序、工作区路径辅助函数，以及 Remote 服务（`test/remote.test.js`：save/list/setEnabled/preview/rename/delete、工作区校验与覆盖、fork 锁定、模型字段）。


