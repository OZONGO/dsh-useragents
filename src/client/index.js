/**
 * Client half of `dsh-useragents`.
 *
 * The ModuleLoader serves this file verbatim as the package's client bundle,
 * so it is written directly in the lazy-CJS factory form: one self-contained
 * file, no build step, React obtained through `require('react')`.
 *
 * It contributes a `settings.section` page (with its navigation icon) for
 * editing `.dsh/agents/*.md` definitions through a structured form, plus the
 * matching hand-written Typert descriptors for the host `useragents` Remote.
 */

window.__ModuleLoader__.load({
  id: 'dsh-useragents',
  factory: (require) => {
    const React = require('react')
    const { useCallback, useEffect, useMemo, useRef, useState } = React
    const h = React.createElement

    const NAME = 'dsh-useragents'
    const NS = 'useragents'
    const REMOTE_PACKAGE = 'dsh-useragents'
    const REMOTE_NAMESPACE = 'useragents'
    const REMOTE_SERVICE = `remote:${REMOTE_NAMESPACE}`

    /* ------------------------------------------------------------------ */
    /* i18n                                                                */
    /* ------------------------------------------------------------------ */

    const en = {
      nav: 'Useragents',
      title: 'Useragents',
      subtitle: 'Definitions live as Markdown in .dsh/agents; saving the form writes back to the file.',
      'scope.user': 'User',
      'scope.workspace': 'Workspace',
      'scope.workspacePlaceholder': 'Select a workspace',
      'scope.noWorkspace': 'No registered workspaces',
      'scope.userHint': 'User-level definitions',
      'search.placeholder': 'Search name, description, model, tools…',
      'search.noResults': 'No subagents match your search.',
      'actions.new': 'New useragent',
      'actions.refresh': 'Refresh',
      'actions.save': 'Save',
      'actions.saving': 'Saving…',
      'actions.saved': 'Saved',
      'actions.cancel': 'Cancel',
      'actions.delete': 'Delete',
      'actions.deleting': 'Deleting…',
      'actions.edit': 'Edit',
      'actions.back': 'Back',
      'actions.retry': 'Retry',
      'actions.add': 'Add',
      'actions.alsoExclude': 'Also exclude tools…',
      'actions.hideAlsoExclude': 'Hide exclusions',
      'actions.addTool': 'Add tool',
      'actions.addExcluded': 'Add excluded tool',
      'actions.remove': 'Remove {tool}',
      'list.overridesUser': 'Overrides user',
      'list.toolsAll': 'All tools',
      'list.toolsNone': 'No tools',
      'list.toolsCount': '{count} tools',
      'list.enabled': 'Enabled',
      'list.disabled': 'Disabled',
      'list.empty.title': 'No useragents yet',
      'list.empty.description': 'Create a subagent to give the model a reusable specialist with its own prompt, model, and tool boundaries.',
      'list.empty.action': 'New useragent',
      'editor.newTitle': 'New useragent',
      'editor.editTitle': 'Edit · {name}',
      'editor.scopeUser': 'Scope: user',
      'editor.scopeWorkspace': 'Scope: workspace · {path}',
      'editor.discardTitle': 'Discard unsaved changes?',
      'editor.deleteConfirm': 'Delete this subagent?',
      'editor.discard': 'Discard changes',
      'editor.keep': 'Keep editing',
      'editor.confirmDelete': 'Delete',
      'editor.cancelDelete': 'Cancel',
      'sections.identity': 'Identity',
      'sections.contextModel': 'Context & model',
      'sections.capabilities': 'Capabilities',
      'sections.lifecycle': 'Lifecycle',
      'fields.name': 'Name',
      'fields.description': 'Description',
      'fields.prompt': 'Body (system prompt)',
      'fields.context': 'Context',
      'fields.modelMode': 'Model',
      'fields.provider': 'Provider',
      'fields.modelId': 'Model',
      'fields.reasoningEffort': 'Reasoning effort',
      'fields.maxTokens': 'Max tokens',
      'fields.toolsMode': 'Tool access',
      'fields.allowedTools': 'Allowed tools',
      'fields.disallowedTools': 'Excluded tools',
      'fields.delegate': 'Allow further delegation',
      'fields.agentsMd': 'Inject AGENTS.md context',
      'fields.enabled': 'Enabled',
      'fields.order': 'Order',
      'fields.customTool': 'Custom tool name',
      'hints.name': '3–50 lowercase letters, digits, or hyphens; must start with a letter and match the filename.',
      'hints.description': 'Tells the model when to delegate to this subagent; also shown as the list summary.',
      'hints.prompt': 'Persona and instructions injected into the child subagent.',
      'hints.context': 'Fresh starts with an empty conversation; Fork inherits the parent\u2019s completed turns.',
      'hints.modelMode': 'Follow the main conversation or pin an explicit provider and model.',
      'hints.model': 'Explicit provider/model pair. Follow main conversation inherits the parent\u2019s model.',
      'hints.reasoningEffort': 'Optional. When omitted, an inherited model inherits the parent\u2019s effort; an explicit model uses its default.',
      'hints.maxTokens': 'Maximum output tokens per reply. Omitted inherits the parent.',
      'hints.tools': 'All tools inherits everything; Selected tools allows only checked tools; All except removes checked tools.',
      'hints.delegateOff': 'Delegation tools are hidden and depth is capped at this subagent.',
      'hints.agentsMd': 'Injects AGENTS.md / CLAUDE.md context into the child.',
      'hints.forkAgentsMd': 'Forked subagents inherit conversation history, so AGENTS.md context is always injected.',
      'hints.enabled': 'Disabled subagents stay visible here but are unavailable to the model.',
      'hints.order': 'Lower numbers come first in the GUI and listings.',
      'hints.preview': 'The file is the single source of truth; saving the form writes back this Markdown.',
      'hints.selectedTools': 'Check the tools this subagent may use. An empty selection grants no tools.',
      'hints.excludeTools': 'Check tools to remove after inheritance.',
      'options.followMain': 'Follow main conversation',
      'options.specifyModel': 'Specify model',
      'options.fresh': 'Fresh',
      'options.fork': 'Fork',
      'options.allTools': 'All tools',
      'options.selectedTools': 'Selected tools',
      'options.allExcept': 'All except',
      'options.inherit': 'Inherit',
      'options.modelDefault': 'Model default',
      'tools.dangerous': 'Dangerous tool',
      'tools.customPlaceholder': 'Custom tool name',
      'tools.excludedCustomPlaceholder': 'Excluded tool name',
      'tools.noneSelected': 'No tools selected',
      'validation.nameRequired': 'Name is required.',
      'validation.nameFormat': 'Use 3–50 lowercase letters, digits, or hyphens, starting with a letter.',
      'validation.nameDuplicate': 'A subagent named "{name}" already exists in this scope.',
      'validation.descriptionRequired': 'Description is required.',
      'validation.promptRequired': 'Body (system prompt) is required.',
      'validation.providerRequired': 'Provider is required when specifying a model.',
      'validation.modelRequired': 'Model is required when specifying a model.',
      'validation.maxTokens': 'Max tokens must be a positive integer.',
      'validation.order': 'Order must be an integer.',
      'validation.runCode': '"run_code" is reserved and cannot be listed.',
      'validation.forkAgentsMd': 'AGENTS.md context must stay enabled for forked subagents.',
      'validation.toolName': 'Enter a non-empty tool name without "*".',
      'validation.toolExists': 'That tool is already listed.',
      'validation.failed': 'Fix the highlighted fields before saving.',
      'warnings.unknownTools': 'Not in the known tool list: {names}. Saving is allowed; the runtime validates tool names.',
      'status.saved': 'Saved "{name}".',
      'status.deleted': 'Deleted "{name}".',
      'status.enabled': 'Enabled "{name}".',
      'status.disabled': 'Disabled "{name}".',
      'status.loading': 'Loading…',
      'errors.loadFailed': 'Failed to load subagents.',
      'errors.saveFailed': 'Failed to save.',
      'errors.deleteFailed': 'Failed to delete.',
      'errors.toggleFailed': 'Failed to update enabled state.',
      'errors.modelCatalog': 'Failed to load the model catalog.',
      'errors.previewFailed': 'Failed to render preview.',
      'diagnostics.title': '{count} file(s) have diagnostics',
      'diagnostics.file': 'File',
      'diagnostics.show': 'Show diagnostics',
      'diagnostics.hide': 'Hide diagnostics',
      'preview.title': 'Markdown preview',
      'preview.hint': 'Read-only. Shows the exact Markdown that will be written.',
      'preview.loading': 'Rendering preview…',
      'preview.invalid': 'Fix validation errors to preview.',
      'preview.error': 'Preview failed',
      'model.catalogRetry': 'Retry model catalog',
      'model.catalogManual': 'Enter provider and model manually.',
      'model.catalogEmpty': 'The model catalog is empty.',
      'model.catalogLoading': 'Loading model catalog…',
      'a11y.backToList': 'Back to useragents',
      'a11y.editAgent': 'Edit {name}',
      'a11y.toggleAgent': 'Enable {name}',
      'a11y.search': 'Search useragents',
      'a11y.scope': 'Scope',
      'a11y.workspace': 'Workspace',
      'a11y.tools': 'Tools',
      'header.count': '{count} subagents',
      'header.countDisabled': '{count} disabled',
      'header.files': 'Files',
      'search.results': '{count} results',
      'actions.clearSearch': 'Clear search',
      'actions.selectAll': 'Select all',
      'actions.clearSelection': 'Clear',
      'actions.copy': 'Copy Markdown',
      'actions.copied': 'Copied',
      'editor.unsaved': 'Unsaved changes',
      'editor.file': 'File',
      'sections.identityDesc': 'How the model discovers and routes to this subagent.',
      'sections.contextModelDesc': 'Conversation context and the model route the child runs on.',
      'sections.capabilitiesDesc': 'Which tools the child may use, and whether it can delegate further.',
      'sections.lifecycleDesc': 'Availability to the model and ordering in listings.',
      'tools.selectedCount': '{count} selected',
    }

    const zh = {
      nav: '子智能体',
      title: '子智能体',
      subtitle: '定义保存在 .dsh/agents 的 Markdown 中；保存表单会同步写回文件。',
      'scope.user': '用户级',
      'scope.workspace': '工作区',
      'scope.workspacePlaceholder': '选择工作区',
      'scope.noWorkspace': '没有已登记的工作区',
      'scope.userHint': '用户级定义',
      'search.placeholder': '搜索名称、说明、模型、工具…',
      'search.noResults': '没有匹配搜索条件的子智能体。',
      'actions.new': '新建子智能体',
      'actions.refresh': '刷新',
      'actions.save': '保存',
      'actions.saving': '保存中…',
      'actions.saved': '已保存',
      'actions.cancel': '取消',
      'actions.delete': '删除',
      'actions.deleting': '删除中…',
      'actions.edit': '编辑',
      'actions.back': '返回',
      'actions.retry': '重试',
      'actions.add': '添加',
      'actions.alsoExclude': '同时排除工具…',
      'actions.hideAlsoExclude': '收起排除项',
      'actions.addTool': '添加工具',
      'actions.addExcluded': '添加排除工具',
      'actions.remove': '移除 {tool}',
      'list.overridesUser': '覆盖用户级',
      'list.toolsAll': '全部工具',
      'list.toolsNone': '无工具',
      'list.toolsCount': '{count} 个工具',
      'list.enabled': '已启用',
      'list.disabled': '已停用',
      'list.empty.title': '还没有子智能体',
      'list.empty.description': '创建一个子智能体，为模型提供可复用的专家角色、独立提示词、模型与工具边界。',
      'list.empty.action': '新建子智能体',
      'editor.newTitle': '新建子智能体',
      'editor.editTitle': '编辑 · {name}',
      'editor.scopeUser': '作用域：用户级',
      'editor.scopeWorkspace': '作用域：工作区 · {path}',
      'editor.discardTitle': '放弃未保存的修改？',
      'editor.deleteConfirm': '删除这个子智能体？',
      'editor.discard': '放弃修改',
      'editor.keep': '继续编辑',
      'editor.confirmDelete': '删除',
      'editor.cancelDelete': '取消',
      'sections.identity': '身份',
      'sections.contextModel': '上下文与模型',
      'sections.capabilities': '能力边界',
      'sections.lifecycle': '生命周期',
      'fields.name': '唯一标识',
      'fields.description': '路由说明',
      'fields.prompt': '正文（系统提示词）',
      'fields.context': '上下文模式',
      'fields.modelMode': '模型',
      'fields.provider': '供应商',
      'fields.modelId': '模型',
      'fields.reasoningEffort': '推理档位',
      'fields.maxTokens': '输出上限',
      'fields.toolsMode': '工具访问',
      'fields.allowedTools': '允许的工具',
      'fields.disallowedTools': '排除的工具',
      'fields.delegate': '允许继续委派',
      'fields.agentsMd': '注入 AGENTS.md 上下文',
      'fields.enabled': '是否启用',
      'fields.order': '排序权重',
      'fields.customTool': '自定义工具名',
      'hints.name': '3–50 个小写字母、数字或连字符；必须以字母开头，并与文件名一致。',
      'hints.description': '告诉模型何时委派给该子智能体；同时作为列表摘要。',
      'hints.prompt': '注入子代理的角色设定与指令。',
      'hints.context': 'Fresh 从空对话开始；Fork 继承父会话已完成的轮次。',
      'hints.modelMode': '跟随主对话，或固定使用指定的供应商与模型。',
      'hints.model': '显式供应商与模型组合。跟随主对话会继承父代理的模型。',
      'hints.reasoningEffort': '可选。省略时，继承模型沿用父代理档位，显式模型使用该模型默认档位。',
      'hints.maxTokens': '单次回复的最大输出 token 数。省略时继承父代理。',
      'hints.tools': '全部工具继承全部；选中工具只允许勾选的工具；全部除外会移除勾选的工具。',
      'hints.delegateOff': '将隐藏委派工具，并把委派深度封顶在当前子代理。',
      'hints.agentsMd': '向子代理注入 AGENTS.md / CLAUDE.md 上下文。',
      'hints.forkAgentsMd': '继承历史时子代理会继承对话历史，因此始终注入 AGENTS.md 上下文。',
      'hints.enabled': '停用后仍在此可见，但模型无法调用。',
      'hints.order': '数字越小越靠前。',
      'hints.preview': '文件是唯一事实来源；保存表单会写回此 Markdown。',
      'hints.selectedTools': '勾选该子智能体可使用的工具。留空表示不授予任何工具。',
      'hints.excludeTools': '勾选要从继承结果中移除的工具。',
      'options.followMain': '跟随主对话',
      'options.specifyModel': '指定模型',
      'options.fresh': 'Fresh',
      'options.fork': 'Fork',
      'options.allTools': '全部工具',
      'options.selectedTools': '选中工具',
      'options.allExcept': '全部除外',
      'options.inherit': '继承',
      'options.modelDefault': '模型默认',
      'tools.dangerous': '危险工具',
      'tools.customPlaceholder': '自定义工具名',
      'tools.excludedCustomPlaceholder': '排除的工具名',
      'tools.noneSelected': '未选择工具',
      'validation.nameRequired': '必填：唯一标识。',
      'validation.nameFormat': '需为 3–50 个小写字母、数字或连字符，且以字母开头。',
      'validation.nameDuplicate': '当前作用域已存在名为“{name}”的子智能体。',
      'validation.descriptionRequired': '必填：路由说明。',
      'validation.promptRequired': '必填：正文（系统提示词）。',
      'validation.providerRequired': '指定模型时必须填写供应商。',
      'validation.modelRequired': '指定模型时必须填写模型。',
      'validation.maxTokens': '输出上限必须为正整数。',
      'validation.order': '排序权重必须为整数。',
      'validation.runCode': '“run_code”是保留名，不能列入。',
      'validation.forkAgentsMd': 'Fork 子智能体必须开启 AGENTS.md 上下文。',
      'validation.toolName': '请输入非空工具名，且不能为“*”。',
      'validation.toolExists': '该工具已在列表中。',
      'validation.failed': '请先修正标出的字段。',
      'warnings.unknownTools': '不在已知工具列表：{names}。仍可保存，运行时将校验工具名。',
      'status.saved': '已保存“{name}”。',
      'status.deleted': '已删除“{name}”。',
      'status.enabled': '已启用“{name}”。',
      'status.disabled': '已停用“{name}”。',
      'status.loading': '加载中…',
      'errors.loadFailed': '加载子智能体失败。',
      'errors.saveFailed': '保存失败。',
      'errors.deleteFailed': '删除失败。',
      'errors.toggleFailed': '更新启用状态失败。',
      'errors.modelCatalog': '加载模型目录失败。',
      'errors.previewFailed': '生成预览失败。',
      'diagnostics.title': '{count} 个文件存在诊断',
      'diagnostics.file': '文件',
      'diagnostics.show': '展开诊断',
      'diagnostics.hide': '收起诊断',
      'preview.title': 'Markdown 预览',
      'preview.hint': '只读。显示将写入的完整 Markdown。',
      'preview.loading': '正在生成预览…',
      'preview.invalid': '修正校验错误后可预览。',
      'preview.error': '预览失败',
      'model.catalogRetry': '重试加载模型目录',
      'model.catalogManual': '手动填写供应商与模型。',
      'model.catalogEmpty': '模型目录为空。',
      'model.catalogLoading': '正在加载模型目录…',
      'a11y.backToList': '返回子智能体列表',
      'a11y.editAgent': '编辑 {name}',
      'a11y.toggleAgent': '启用 {name}',
      'a11y.search': '搜索子智能体',
      'a11y.scope': '作用域',
      'a11y.workspace': '工作区',
      'a11y.tools': '工具',
      'header.count': '{count} 个子智能体',
      'header.countDisabled': '{count} 个已停用',
      'header.files': '文件',
      'search.results': '{count} 个结果',
      'actions.clearSearch': '清除搜索',
      'actions.selectAll': '全选',
      'actions.clearSelection': '清空',
      'actions.copy': '复制 Markdown',
      'actions.copied': '已复制',
      'editor.unsaved': '有未保存的修改',
      'editor.file': '文件',
      'sections.identityDesc': '决定模型如何发现并路由到该子智能体。',
      'sections.contextModelDesc': '子代理的上下文来源与模型路由。',
      'sections.capabilitiesDesc': '子代理可用的工具，以及是否允许继续委派。',
      'sections.lifecycleDesc': '是否对模型可用，以及在列表中的顺序。',
      'tools.selectedCount': '已选 {count} 个',
    }

    /* ------------------------------------------------------------------ */
    /* constants                                                           */
    /* ------------------------------------------------------------------ */

    const KNOWN_TOOLS = [
      'read', 'write', 'edit', 'apply_patch', 'glob', 'grep', 'read_image',
      'pwsh', 'bash', 'str_replace_editor', 'web_fetch', 'web_search',
      'todo_write', 'ask_user_question', 'present', 'skill', 'lsp', 'exit_plan_mode',
      'subagent', 'subagent_fork', 'subagent_user', 'list_useragents',
      'list_agents', 'wait_agent', 'send_message', 'interrupt_agent',
      'list_subagent_models', 'team_task_create', 'team_task_get', 'team_task_list', 'team_task_update',
      'schedule_create', 'schedule_list', 'schedule_view', 'schedule_edit',
      'create_goal', 'get_goal', 'update_goal',
      'job_list', 'job_output', 'job_kill',
      'list_host', 'change_host', 'enter_worktree', 'exit_worktree', 'list_workspace',
    ]

    const DANGER_TOOLS = new Set(['write', 'edit', 'apply_patch', 'str_replace_editor', 'pwsh', 'bash'])
    const AGENT_NAME_PATTERN = /^[a-z][a-z0-9-]{2,49}$/
    const RESERVED_TOOL = 'run_code'
    const EDITOR_ID_PREFIX = 'ua'

    /* ------------------------------------------------------------------ */
    /* remote contribution                                                 */
    /* ------------------------------------------------------------------ */

    const strictCodec = (name, parse) => ({
      mode: 'strict',
      typeSymbol: `${REMOTE_PACKAGE}#${name}`,
      create: () => ({ parse }),
    })

    const RESULT_CODEC = strictCodec('Result', value => value)
    const INPUT_CODEC = strictCodec('Input', (value) => {
      if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        throw new Error('useragents input must be an object')
      }
      return value
    })

    const remoteDescriptor = (method) => ({
      id: `${REMOTE_PACKAGE}#${REMOTE_NAMESPACE}/${method}`,
      service: REMOTE_NAMESPACE,
      namespace: REMOTE_NAMESPACE,
      method,
      invocation: { kind: 'direct' },
      result: RESULT_CODEC,
      parameters: [{ name: 'input', wire: 'input', source: 'json', codec: INPUT_CODEC }],
    })

    const REMOTE_CONTRIBUTION = Object.freeze({
      package: REMOTE_PACKAGE,
      descriptors: Object.freeze(['list', 'save', 'delete', 'setEnabled', 'preview'].map(remoteDescriptor)),
    })

    /* ------------------------------------------------------------------ */
    /* styles                                                              */
    /* ------------------------------------------------------------------ */

    const CSS = `
.ua-root {
  --ua-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --ua-dur-1: 120ms;
  --ua-dur-2: 160ms;
  --ua-dur-3: 200ms;
  display: flex; flex-direction: column; gap: 20px; padding: 8px 0 8px;
  min-width: 0; color: var(--dsw-alias-label-primary, #1f2328);
  font-size: 13px; line-height: 20px;
  container-type: inline-size; container-name: ua;
}
.ua-root *, .ua-root *::before, .ua-root *::after { box-sizing: border-box; }

/* ── view transitions ─────────────────────────────────────────────── */
.ua-view { display: flex; flex-direction: column; gap: 20px; min-width: 0; }
.ua-view[data-phase="enter"] { animation: ua-enter var(--ua-dur-3) var(--ua-ease) backwards; }
.ua-view[data-phase="leave"] { animation: ua-leave 140ms var(--ua-ease) forwards; pointer-events: none; }
@keyframes ua-enter { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
@keyframes ua-leave { from { opacity: 1; transform: none; } to { opacity: 0; transform: translateY(-4px); } }
@keyframes ua-rise { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
@keyframes ua-spin { to { transform: rotate(360deg); } }

/* ── header ───────────────────────────────────────────────────────── */
.ua-header { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.ua-title { margin: 0; font-size: 18px; line-height: 28px; font-weight: 500; }
.ua-subtitle { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary, #6b7280); }
.ua-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 6px; min-width: 0; }
.ua-chip {
  display: inline-flex; align-items: center; gap: 4px; padding: 1px 8px;
  border-radius: 999px; border: 0.5px solid var(--dsw-alias-border-l1, #e5e7eb);
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  font-size: 11px; line-height: 18px; color: var(--dsw-alias-label-secondary, #6b7280); white-space: nowrap;
}
.ua-chip[data-tone="accent"] { color: var(--dsw-alias-brand-primary, #4d6bfe); border-color: var(--dsw-alias-brand-primary, #4d6bfe); }
.ua-path { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; line-height: 18px; color: var(--dsw-alias-label-secondary, #6b7280); overflow-wrap: anywhere; }
.ua-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 18px; }

/* ── toolbar ──────────────────────────────────────────────────────── */
.ua-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
.ua-grow { flex: 1 1 180px; min-width: 140px; }
.ua-search { position: relative; display: flex; align-items: center; min-width: 0; }
.ua-search .ua-input { padding-right: 32px; }
.ua-search input[type="search"]::-webkit-search-cancel-button { -webkit-appearance: none; appearance: none; display: none; }
.ua-search-clear {
  position: absolute; right: 4px; top: 50%; width: 28px; height: 28px; margin-top: -14px;
  display: inline-flex; align-items: center; justify-content: center;
  border: 0; border-radius: var(--dsw-radius-sm, 8px); background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280); cursor: pointer; font-size: 14px; line-height: 1;
  transition: background-color var(--ua-dur-1) var(--ua-ease), color var(--ua-dur-1) var(--ua-ease);
}
@media (hover: hover) {
  .ua-search-clear:hover { background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2, #f3f4f6)); color: var(--dsw-alias-label-primary, #1f2328); }
}

/* ── cards ────────────────────────────────────────────────────────── */
.ua-card {
  display: flex; flex-direction: column; gap: 14px; min-width: 0;
  border: 0.5px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l1, #e5e7eb));
  border-radius: var(--dsw-radius-xl, 20px);
  background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1, #ffffff)); padding: 16px;
}
.ua-card[data-stagger="true"] { animation: ua-rise var(--ua-dur-3) var(--ua-ease) backwards; animation-delay: calc(var(--ua-i, 0) * 30ms); }
.ua-section-title { margin: 0; font-size: 13px; line-height: 22px; font-weight: 500; }
.ua-section-desc { margin: -8px 0 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary, #6b7280); }

/* ── list ─────────────────────────────────────────────────────────── */
.ua-list {
  display: flex; flex-direction: column; min-width: 0; overflow: hidden;
  border: 0.5px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l1, #e5e7eb));
  border-radius: var(--dsw-radius-xl, 20px);
  background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1, #ffffff));
}
.ua-row { display: flex; align-items: flex-start; gap: 12px; padding: 14px 16px; min-width: 0; }
.ua-list-row {
  cursor: pointer;
  transition: background-color var(--ua-dur-1) var(--ua-ease);
  animation: ua-rise var(--ua-dur-3) var(--ua-ease) backwards;
  animation-delay: calc(var(--ua-i, 0) * 24ms);
}
.ua-list-row + .ua-list-row { border-top: 0.5px solid var(--dsw-alias-border-l1, #e5e7eb); }
.ua-list-row[data-disabled="true"] .ua-row-main { opacity: 0.62; }
@media (hover: hover) {
  .ua-list-row:hover { background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2, #f7f8fa)); }
  .ua-list-row:active { transform: scale(0.995); }
}
.ua-row-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; transition: opacity var(--ua-dur-1) var(--ua-ease); }
.ua-row-head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; min-width: 0; }
.ua-row-name { font-size: 14px; line-height: 22px; font-weight: 500; word-break: break-word; }
.ua-row-desc {
  margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary, #6b7280);
  overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden;
}
.ua-badges { display: flex; flex-wrap: wrap; gap: 4px; }
.ua-badge {
  display: inline-flex; align-items: center; gap: 4px; padding: 1px 8px;
  border-radius: 999px; border: 0.5px solid var(--dsw-alias-border-l1, #e5e7eb);
  background: var(--dsw-alias-bg-layer-2, #f7f8fa);
  font-size: 11px; line-height: 18px; color: var(--dsw-alias-label-secondary, #6b7280);
  white-space: nowrap;
}
.ua-badge-accent { color: var(--dsw-alias-brand-primary, #4d6bfe); border-color: var(--dsw-alias-brand-primary, #4d6bfe); }
.ua-row-side { flex: none; display: flex; align-items: center; gap: 8px; }
.ua-row-status { display: inline-flex; align-items: center; gap: 8px; }

/* ── fields ───────────────────────────────────────────────────────── */
.ua-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.ua-label-row { display: flex; align-items: center; gap: 6px; min-width: 0; }
.ua-label { font-size: 13px; line-height: 20px; font-weight: 500; }
.ua-dirty-dot { flex: none; display: inline-block; vertical-align: middle; margin-left: 6px; width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-brand-primary, #4d6bfe); }
.ua-label-row .ua-dirty-dot { margin-left: 0; }
.ua-hint { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary, #6b7280); }
.ua-error { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-state-error-primary, #dc2626); animation: ua-rise var(--ua-dur-2) var(--ua-ease) backwards; }
.ua-input, .ua-select, .ua-textarea {
  width: 100%; min-width: 0; font: inherit; font-size: 13px; line-height: 20px;
  color: var(--dsw-alias-label-primary, #1f2328);
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb); border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-bg-base, #ffffff); padding: 7px 10px;
  transition: border-color var(--ua-dur-1) var(--ua-ease);
}
.ua-input, .ua-select { height: 36px; padding-top: 0; padding-bottom: 0; }
.ua-textarea { resize: vertical; min-height: 72px; }
.ua-textarea-prompt { min-height: 200px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 18px; }
@media (hover: hover) {
  .ua-input:hover:not(:disabled), .ua-select:hover:not(:disabled), .ua-textarea:hover:not(:disabled) { border-color: var(--dsw-alias-border-l2, #d1d5db); }
}
.ua-input:focus-visible, .ua-select:focus-visible, .ua-textarea:focus-visible, .ua-button:focus-visible, .ua-icon-button:focus-visible, .ua-segment:focus-visible, .ua-switch:focus-visible, .ua-link:focus-visible, .ua-search-clear:focus-visible, .ua-preview > summary:focus-visible, .ua-diag > summary:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, #4d6bfe));
  outline-offset: 2px;
}
.ua-input[aria-invalid="true"], .ua-textarea[aria-invalid="true"], .ua-select[aria-invalid="true"] { border-color: var(--dsw-alias-state-error-primary, #dc2626); }
.ua-input:disabled, .ua-select:disabled, .ua-textarea:disabled { opacity: 0.55; cursor: not-allowed; }

/* ── buttons ──────────────────────────────────────────────────────── */
.ua-button {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  min-height: 36px; padding: 0 14px; font: inherit; font-size: 13px; line-height: 20px;
  border-radius: var(--dsw-radius-md, 12px); border: 0.5px solid transparent; cursor: pointer;
  color: var(--dsw-alias-label-primary, #1f2328); background: transparent;
  transition: background-color var(--ua-dur-1) var(--ua-ease), opacity var(--ua-dur-1) var(--ua-ease), transform 80ms var(--ua-ease);
  white-space: nowrap;
}
.ua-button:disabled { opacity: 0.5; cursor: not-allowed; }
.ua-button-primary {
  background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-brand-primary, #4d6bfe));
  color: var(--dsw-alias-label-primary-foreground, #ffffff);
}
.ua-button-outline { border: 0.5px solid var(--dsw-alias-border-l2, #d1d5db); }
.ua-button-danger { color: var(--dsw-alias-state-error-primary, #dc2626); border-color: var(--dsw-alias-state-error-primary, #dc2626); }
.ua-button-sm { min-height: 36px; padding: 0 10px; font-size: 12px; line-height: 18px; border-radius: var(--dsw-radius-sm, 8px); }
.ua-icon-button {
  display: inline-flex; align-items: center; justify-content: center;
  width: 36px; height: 36px; padding: 0; border: 0.5px solid transparent; border-radius: var(--dsw-radius-md, 12px);
  background: transparent; color: var(--dsw-alias-label-primary, #1f2328); cursor: pointer;
  transition: background-color var(--ua-dur-1) var(--ua-ease), transform 80ms var(--ua-ease);
}
.ua-icon-button:disabled { opacity: 0.5; cursor: not-allowed; }
.ua-icon-button[data-busy="true"] { animation: ua-spin 800ms linear infinite; }
.ua-link {
  display: inline-flex; align-items: center; gap: 4px; padding: 0; border: 0;
  background: transparent; color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit; font-size: 13px; line-height: 20px; cursor: pointer; border-radius: 4px;
}
@media (hover: hover) {
  .ua-button-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-brand-primary, #4d6bfe)); }
  .ua-button-outline:hover:not(:disabled), .ua-icon-button:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2, #f3f4f6)); }
  .ua-button-danger:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2, #f3f4f6); }
  .ua-link:hover { color: var(--dsw-alias-label-primary, #1f2328); }
  .ua-button:active:not(:disabled), .ua-icon-button:active:not(:disabled) { transform: scale(0.98); }
}

/* ── segmented control ────────────────────────────────────────────── */
.ua-segmented {
  position: relative; display: inline-flex; align-items: stretch; padding: 2px;
  border-radius: var(--dsw-radius-md, 12px); background: var(--dsw-alias-bg-layer-2, #f3f4f6);
  min-width: 0; max-width: 100%;
}
.ua-segmented-thumb {
  position: absolute; top: 2px; bottom: 2px; left: 2px;
  border-radius: calc(var(--dsw-radius-md, 12px) - 2px);
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
  transition: transform var(--ua-dur-2) var(--ua-ease);
  pointer-events: none;
}
.ua-segment {
  position: relative; z-index: 1; flex: 1 1 0; min-height: 36px; min-width: 64px;
  padding: 0 12px; border: 0; border-radius: calc(var(--dsw-radius-md, 12px) - 2px); background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280); font: inherit; font-size: 12px; line-height: 18px;
  cursor: pointer; white-space: nowrap;
  transition: color var(--ua-dur-1) var(--ua-ease);
}
.ua-segment[aria-checked="true"] { color: var(--dsw-alias-label-primary, #1f2328); font-weight: 500; }
.ua-segment:disabled { opacity: 0.45; cursor: not-allowed; }

/* ── switch ───────────────────────────────────────────────────────── */
.ua-switch {
  position: relative; flex: none; width: 36px; height: 20px; padding: 2px;
  border: 0; border-radius: 999px; background: var(--dsw-alias-border-l3, var(--dsw-alias-border-l2, #d1d5db));
  cursor: pointer; transition: background-color 140ms var(--ua-ease);
}
.ua-switch::before { content: ''; position: absolute; inset: -8px; }
.ua-switch[aria-checked="true"] { background: var(--dsw-alias-brand-primary, #4d6bfe); }
.ua-switch:disabled { opacity: 0.5; cursor: not-allowed; }
.ua-switch-knob {
  display: block; width: 16px; height: 16px; border-radius: 50%;
  background: var(--dsw-alias-label-primary-foreground, #ffffff);
  transition: transform 140ms var(--ua-ease), scale var(--ua-dur-1) var(--ua-ease);
}
.ua-switch[aria-checked="true"] .ua-switch-knob { transform: translateX(16px); }
.ua-switch:active:not(:disabled) .ua-switch-knob { scale: 0.9; }
.ua-switch-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; min-width: 0; }
.ua-switch-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.ua-switch-title { font-size: 13px; line-height: 20px; font-weight: 500; }

/* ── tool grid ────────────────────────────────────────────────────── */
.ua-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.ua-tool-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; }
.ua-tool-actions { display: inline-flex; align-items: center; gap: 4px; }
.ua-tool-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.ua-tool-item {
  display: flex; align-items: center; gap: 6px; min-height: 36px; padding: 4px 8px;
  border-radius: var(--dsw-radius-sm, 8px); border: 0.5px solid var(--dsw-alias-border-l1, #e5e7eb);
  background: var(--dsw-alias-bg-base, #ffffff); cursor: pointer; min-width: 0;
  font-size: 12px; line-height: 18px;
  transition: border-color var(--ua-dur-1) var(--ua-ease), background-color var(--ua-dur-1) var(--ua-ease);
}
@media (hover: hover) {
  .ua-tool-item:hover { border-color: var(--dsw-alias-border-l2, #d1d5db); }
}
.ua-tool-item[data-checked="true"] { border-color: var(--dsw-alias-brand-primary, #4d6bfe); }
.ua-tool-item input { flex: none; margin: 0; accent-color: var(--dsw-alias-brand-primary, #4d6bfe); }
.ua-tool-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.ua-danger-dot {
  flex: none; display: inline-flex; align-items: center; justify-content: center;
  width: 14px; height: 14px; border-radius: 50%; font-size: 10px; line-height: 1;
  color: var(--dsw-alias-state-warn-primary, #b45309);
  border: 1px solid var(--dsw-alias-state-warn-primary, #b45309);
}
.ua-custom-tool { display: flex; gap: 8px; align-items: center; min-width: 0; }
.ua-custom-tool .ua-input { flex: 1; }
.ua-checkbox-grid-wrap { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.ua-subheading { margin: 0; font-size: 12px; line-height: 18px; font-weight: 500; color: var(--dsw-alias-label-secondary, #6b7280); }

/* ── banners, diagnostics, empty, skeleton ────────────────────────── */
.ua-banner {
  display: flex; align-items: flex-start; gap: 8px; padding: 10px 12px;
  border-radius: var(--dsw-radius-md, 12px); border: 0.5px solid var(--dsw-alias-border-l1, #e5e7eb);
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  font-size: 12px; line-height: 18px;
  animation: ua-rise var(--ua-dur-2) var(--ua-ease) backwards;
}
.ua-banner[data-tone="error"] { color: var(--dsw-alias-state-error-primary, #dc2626); border-color: var(--dsw-alias-state-error-primary, #dc2626); }
.ua-banner[data-tone="ok"] { color: var(--dsw-alias-state-success-primary, #16a34a); }
.ua-banner[data-tone="warn"] { color: var(--dsw-alias-state-warn-primary, #b45309); }
.ua-diag {
  border: 0.5px solid var(--dsw-alias-state-warn-primary, #b45309); border-radius: var(--dsw-radius-xl, 20px);
  background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1, #ffffff)); padding: 10px 14px;
  animation: ua-rise var(--ua-dur-2) var(--ua-ease) backwards;
}
.ua-diag > summary { cursor: pointer; font-size: 13px; line-height: 20px; font-weight: 500; color: var(--dsw-alias-state-warn-primary, #b45309); list-style: none; display: flex; align-items: center; gap: 8px; min-height: 28px; }
.ua-diag > summary::-webkit-details-marker { display: none; }
.ua-diag-list { display: flex; flex-direction: column; gap: 8px; margin: 8px 0 0; padding: 0; list-style: none; }
.ua-diag-item { display: flex; flex-direction: column; gap: 2px; padding-top: 8px; border-top: 0.5px solid var(--dsw-alias-border-l1, #e5e7eb); }
.ua-diag-file { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-secondary, #6b7280); overflow-wrap: anywhere; }
.ua-diag-msg { font-size: 12px; line-height: 18px; color: var(--dsw-alias-state-error-primary, #dc2626); overflow-wrap: anywhere; }
.ua-empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 32px 16px; text-align: center; }
.ua-empty-icon { display: inline-flex; color: var(--dsw-alias-label-secondary, #6b7280); opacity: 0.7; }
.ua-empty-title { margin: 0; font-size: 14px; line-height: 22px; font-weight: 500; }
.ua-empty-desc { margin: 0; max-width: 420px; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary, #6b7280); }
.ua-skeleton { display: flex; flex-direction: column; gap: 10px; padding: 14px 16px; }
.ua-skeleton-row { display: flex; flex-direction: column; gap: 8px; padding: 12px 0; }
.ua-skeleton-row + .ua-skeleton-row { border-top: 0.5px solid var(--dsw-alias-border-l1, #e5e7eb); }
.ua-skeleton-line { height: 12px; border-radius: 6px; background: var(--dsw-alias-bg-layer-2, #eef0f3); }

/* ── editor ───────────────────────────────────────────────────────── */
.ua-editor-head { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.ua-editor-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.ua-editor-title { margin: 0; font-size: 18px; line-height: 28px; font-weight: 500; overflow-wrap: anywhere; }
.ua-editor-title:focus { outline: none; }
.ua-editor-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; }
.ua-preview {
  border: 0.5px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l1, #e5e7eb));
  border-radius: var(--dsw-radius-xl, 20px);
  background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1, #ffffff)); padding: 0 16px;
}
.ua-preview > summary { cursor: pointer; min-height: 44px; display: flex; align-items: center; gap: 8px; font-size: 13px; line-height: 20px; font-weight: 500; list-style: none; }
.ua-preview > summary::-webkit-details-marker { display: none; }
.ua-preview > summary::before { content: '▸'; font-size: 11px; color: var(--dsw-alias-label-secondary, #6b7280); transition: transform var(--ua-dur-2) var(--ua-ease); }
.ua-preview[open] > summary::before { transform: rotate(90deg); }
.ua-preview-body { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows var(--ua-dur-3) var(--ua-ease), opacity var(--ua-dur-3) var(--ua-ease); }
.ua-preview[open] .ua-preview-body { grid-template-rows: 1fr; opacity: 1; }
.ua-preview-inner { overflow: hidden; min-height: 0; }
.ua-preview-content { display: flex; flex-direction: column; gap: 8px; padding-bottom: 14px; }
.ua-preview-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; }
.ua-preview-code {
  margin: 0; padding: 12px; border-radius: var(--dsw-radius-sm, 8px); background: var(--dsw-alias-bg-base, #ffffff);
  border: 0.5px solid var(--dsw-alias-border-l1, #e5e7eb);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 18px;
  white-space: pre-wrap; overflow-wrap: anywhere; max-height: 320px; overflow: auto;
}

/* ── sticky action dock ───────────────────────────────────────────── */
.ua-action-dock { position: sticky; bottom: 12px; z-index: 2; display: flex; flex-direction: column; gap: 8px; }
.ua-action-bar {
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 12px;
  border-radius: var(--dsw-radius-xl, 20px);
  border: 0.5px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l1, #e5e7eb));
  background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1, #ffffff));
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.10);
}
.ua-action-bar .ua-spacer { flex: 1 1 12px; }
.ua-unsaved { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary, #6b7280); }
.ua-confirm-row {
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px; width: 100%; padding: 10px 12px;
  border-radius: var(--dsw-radius-xl, 20px);
  border: 0.5px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l1, #e5e7eb));
  background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1, #ffffff));
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.10);
  font-size: 13px; line-height: 20px;
  animation: ua-rise var(--ua-dur-2) var(--ua-ease) backwards;
}
.ua-confirm-row[data-tone="danger"] { border-color: var(--dsw-alias-state-error-primary, #dc2626); }
.ua-confirm-text { flex: 1 1 160px; min-width: 0; }
.ua-spinner { display: inline-block; width: 14px; height: 14px; border-radius: 50%; border: 2px solid currentColor; border-top-color: transparent; animation: ua-spin 800ms linear infinite; }
.ua-saved-mark { color: var(--dsw-alias-state-success-primary, #16a34a); font-weight: 600; }
.ua-fade-in { animation: ua-rise var(--ua-dur-2) var(--ua-ease) backwards; }

/* ── responsive ───────────────────────────────────────────────────── */
@container ua (max-width: 560px) {
  .ua-toolbar .ua-grow { flex-basis: 100%; }
  .ua-toolbar .ua-segmented { width: 100%; }
  .ua-tool-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ua-grid-2 { grid-template-columns: minmax(0, 1fr); }
  .ua-action-bar .ua-button { flex: 1 1 100%; }
  .ua-action-bar .ua-spacer { display: none; }
  .ua-row { flex-direction: column; }
  .ua-row-side { width: 100%; justify-content: space-between; }
}
@media (max-width: 560px) {
  .ua-toolbar .ua-grow { flex-basis: 100%; }
  .ua-toolbar .ua-segmented { width: 100%; }
  .ua-tool-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ua-grid-2 { grid-template-columns: minmax(0, 1fr); }
  .ua-action-bar .ua-button { flex: 1 1 100%; }
  .ua-action-bar .ua-spacer { display: none; }
  .ua-row { flex-direction: column; }
  .ua-row-side { width: 100%; justify-content: space-between; }
}

/* ── reduced motion ───────────────────────────────────────────────── */
@media (prefers-reduced-motion: reduce) {
  .ua-root *, .ua-root *::before, .ua-root *::after {
    animation-duration: 0.01ms !important; animation-delay: 0.01ms !important;
    animation-iteration-count: 1 !important; transition-duration: 0.01ms !important;
  }
  .ua-segmented-thumb { transition: none !important; }
  .ua-spinner, .ua-icon-button[data-busy="true"] { animation: none !important; }
}
`

    /** Install the stylesheet once per page and remove it on dispose. */
    function installStyles() {
      if (typeof document === 'undefined') return () => {}
      const element = document.createElement('style')
      element.setAttribute('data-plugin', NAME)
      element.textContent = CSS
      document.head.appendChild(element)
      return () => element.remove()
    }

    /* ------------------------------------------------------------------ */
    /* helpers                                                             */
    /* ------------------------------------------------------------------ */

    function unwrap(response, fallback) {
      if (response === undefined || response === null) throw new Error(fallback)
      if (response.ok === false) throw new Error(response.error?.message ?? fallback)
      return response.value
    }

    function errorText(error, fallback) {
      const message = error?.message ?? String(error ?? '')
      return message.length > 0 ? `${fallback} ${message}` : fallback
    }

    function samePathString(left, right) {
      if (typeof left !== 'string' || typeof right !== 'string') return false
      const normalize = value => value.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase()
      return normalize(left) === normalize(right)
    }

    function toolsSummary(agent, t) {
      if (agent.tools === '*' || agent.tools === undefined) return t('list.toolsAll')
      if (Array.isArray(agent.tools)) {
        if (agent.tools.length === 0) return t('list.toolsNone')
        return t('list.toolsCount', { count: agent.tools.length })
      }
      return t('list.toolsAll')
    }

    function modelSummary(agent, t) {
      if (agent.model === undefined || agent.model === 'inherit') return t('options.followMain')
      return `${agent.provider ?? ''}/${agent.model}`
    }

    let fieldIdCounter = 0
    function useFieldId(prefix) {
      const ref = useRef(undefined)
      if (ref.current === undefined) {
        fieldIdCounter += 1
        ref.current = `${EDITOR_ID_PREFIX}-${prefix}-${fieldIdCounter}`
      }
      return ref.current
    }

    function describedBy(id, error, hint) {
      const ids = []
      if (error) ids.push(`${id}-error`)
      if (hint && !error) ids.push(`${id}-hint`)
      return ids.length > 0 ? ids.join(' ') : undefined
    }

    /* ------------------------------------------------------------------ */
    /* primitive components                                                */
    /* ------------------------------------------------------------------ */

    function Segmented({ options, value, onChange, ariaLabel, disabled }) {
      const refs = useRef([])
      const activeIndex = Math.max(0, options.findIndex(option => option.value === value))
      const move = (delta) => {
        if (disabled) return
        const enabledOptions = options.map((option, index) => ({ option, index })).filter(item => !item.option.disabled)
        if (enabledOptions.length === 0) return
        let position = enabledOptions.findIndex(item => item.index === activeIndex)
        if (position === -1) position = 0
        const next = enabledOptions[(((position + delta) % enabledOptions.length) + enabledOptions.length) % enabledOptions.length]
        onChange(next.option.value)
        const element = refs.current[next.index]
        if (element && typeof element.focus === 'function') element.focus()
      }
      const thumbStyle = {
        width: `calc((100% - 4px) / ${Math.max(1, options.length)})`,
        transform: `translateX(${activeIndex * 100}%)`,
      }
      return h(
        'div',
        {
          className: 'ua-segmented',
          role: 'radiogroup',
          'aria-label': ariaLabel,
          'aria-disabled': disabled ? 'true' : undefined,
        },
        h('span', { className: 'ua-segmented-thumb', 'aria-hidden': 'true', style: thumbStyle }),
        options.map((option, index) => h(
          'button',
          {
            key: option.value,
            ref: (element) => { refs.current[index] = element },
            type: 'button',
            role: 'radio',
            'aria-checked': option.value === value,
            'aria-label': option.label,
            disabled: disabled || option.disabled,
            tabIndex: option.value === value ? 0 : -1,
            className: 'ua-segment',
            onClick: () => { if (!disabled && !option.disabled) onChange(option.value) },
            onKeyDown: (event) => {
              if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
                event.preventDefault()
                move(1)
              } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
                event.preventDefault()
                move(-1)
              } else if (event.key === 'Home') {
                event.preventDefault()
                move(-1000)
              } else if (event.key === 'End') {
                event.preventDefault()
                move(1000)
              }
            },
          },
          option.label,
        )),
      )
    }

    function Switch({ checked, onChange, disabled, label, title, describedBy: describedById }) {
      return h(
        'button',
        {
          type: 'button',
          role: 'switch',
          'aria-checked': checked === true,
          'aria-label': label,
          'aria-describedby': describedById,
          title,
          disabled,
          className: 'ua-switch',
          onClick: () => { if (!disabled) onChange(checked !== true) },
        },
        h('span', { className: 'ua-switch-knob', 'aria-hidden': 'true' }),
      )
    }

    function SwitchRow({ title, hint, checked, onChange, disabled, describedBy: describedById, changed }) {
      return h(
        'div',
        { className: 'ua-switch-row' },
        h(
          'div',
          { className: 'ua-switch-text' },
          h(
            'span',
            { className: 'ua-switch-title' },
            title,
            changed === true ? h('span', { className: 'ua-dirty-dot', 'aria-hidden': 'true' }) : null,
          ),
          hint ? h('p', { className: 'ua-hint', id: describedById }, hint) : null,
        ),
        h(Switch, { checked, onChange, disabled, label: title, describedBy: describedById }),
      )
    }

    function ToolGrid({ selected, onToggle, onSet, t, idPrefix, label }) {
      const list = useMemo(() => {
        const out = []
        const seen = new Set()
        for (const tool of [...KNOWN_TOOLS, ...selected]) {
          if (seen.has(tool)) continue
          seen.add(tool)
          out.push(tool)
        }
        return out
      }, [selected])
      return h(
        'div',
        { className: 'ua-checkbox-grid-wrap' },
        h(
          'div',
          { className: 'ua-tool-head' },
          h('p', { className: 'ua-subheading' }, `${label} · ${t('tools.selectedCount', { count: selected.length })}`),
          h(
            'div',
            { className: 'ua-tool-actions' },
            h('button', { type: 'button', className: 'ua-button ua-button-sm', onClick: () => onSet(list) }, t('actions.selectAll')),
            h('button', {
              type: 'button',
              className: 'ua-button ua-button-sm',
              disabled: selected.length === 0,
              onClick: () => onSet([]),
            }, t('actions.clearSelection')),
          ),
        ),
        h(
          'div',
          { className: 'ua-tool-grid', role: 'group', 'aria-label': label },
          list.map((tool) => {
            const id = `${idPrefix}-${tool}`
            const checked = selected.includes(tool)
            return h(
              'label',
              { key: tool, className: 'ua-tool-item', htmlFor: id, 'data-checked': checked ? 'true' : 'false' },
              h('input', {
                id,
                type: 'checkbox',
                checked,
                onChange: () => onToggle(tool),
              }),
              h('span', { className: 'ua-tool-name', title: tool }, tool),
              DANGER_TOOLS.has(tool)
                ? h('span', { className: 'ua-danger-dot', title: t('tools.dangerous'), 'aria-label': t('tools.dangerous') }, '!')
                : null,
            )
          }),
        ),
      )
    }

    function CustomToolAdder({ placeholder, onAdd, t }) {
      const [value, setValue] = useState('')
      const [error, setError] = useState('')
      const inputId = useFieldId('custom-tool')
      const submit = () => {
        const tool = value.trim()
        if (tool.length === 0 || tool === '*') {
          setError(t('validation.toolName'))
          return
        }
        if (tool === RESERVED_TOOL) {
          setError(t('validation.runCode'))
          return
        }
        const result = onAdd(tool)
        if (result === 'exists') {
          setError(t('validation.toolExists'))
          return
        }
        setError('')
        setValue('')
      }
      return h(
        'div',
        { className: 'ua-field' },
        h(
          'div',
          { className: 'ua-custom-tool' },
          h('input', {
            id: inputId,
            className: 'ua-input',
            type: 'text',
            value,
            placeholder,
            'aria-label': placeholder,
            'aria-invalid': error ? 'true' : undefined,
            'aria-describedby': error ? `${inputId}-error` : undefined,
            onChange: (event) => { setValue(event.target.value); if (error) setError('') },
            onKeyDown: (event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                submit()
              }
            },
          }),
          h('button', { type: 'button', className: 'ua-button ua-button-outline', onClick: submit }, t('actions.add')),
        ),
        error ? h('p', { className: 'ua-error', id: `${inputId}-error`, role: 'alert' }, error) : null,
      )
    }

    function UseragentsIcon(props) {
      const size = props && typeof props.size === 'number' ? props.size : 16
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          'aria-hidden': 'true',
          style: { display: 'block' },
        },
        h('circle', { cx: 12, cy: 5, r: 2.4, stroke: 'currentColor', strokeWidth: 1.6 }),
        h('circle', { cx: 6, cy: 18, r: 2.4, stroke: 'currentColor', strokeWidth: 1.6 }),
        h('circle', { cx: 18, cy: 18, r: 2.4, stroke: 'currentColor', strokeWidth: 1.6 }),
        h('path', {
          d: 'M12 7.4v3.2M12 10.6 6 15.6M12 10.6l6 5',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinecap: 'round',
        }),
      )
    }

    /* ------------------------------------------------------------------ */
    /* editor draft model                                                  */
    /* ------------------------------------------------------------------ */

    function emptyDraft() {
      return {
        name: '',
        description: '',
        systemPrompt: '',
        context: 'fresh',
        modelMode: 'inherit',
        provider: '',
        model: '',
        reasoningEffort: '',
        maxTokens: '',
        toolsMode: 'all',
        allowedTools: [],
        disallowedTools: [],
        showAlsoExclude: false,
        delegate: true,
        agentsMd: true,
        enabled: true,
        order: '100',
      }
    }

    function draftFromAgent(agent) {
      if (!agent) return emptyDraft()
      const disallowed = Array.isArray(agent.disallowedTools) ? [...agent.disallowedTools] : []
      let toolsMode = 'all'
      let allowedTools = []
      if (Array.isArray(agent.tools)) {
        toolsMode = 'selected'
        allowedTools = [...agent.tools]
      } else if (disallowed.length > 0) {
        toolsMode = 'exclude'
      }
      const explicit = agent.model !== undefined && agent.model !== 'inherit'
      return {
        name: agent.name ?? '',
        description: agent.description ?? '',
        systemPrompt: agent.systemPrompt ?? '',
        context: agent.context === 'fork' ? 'fork' : 'fresh',
        modelMode: explicit ? 'explicit' : 'inherit',
        provider: explicit ? (agent.provider ?? '') : '',
        model: explicit ? (agent.model ?? '') : '',
        reasoningEffort: agent.reasoningEffort ?? '',
        maxTokens: agent.maxTokens === undefined || agent.maxTokens === null ? '' : String(agent.maxTokens),
        toolsMode,
        allowedTools,
        disallowedTools: disallowed,
        showAlsoExclude: toolsMode === 'selected' && disallowed.length > 0,
        delegate: agent.delegate !== false,
        agentsMd: agent.context === 'fork' ? true : agent.agentsMd !== false,
        enabled: agent.enabled !== false,
        order: agent.order === undefined || agent.order === null ? '100' : String(agent.order),
      }
    }

    function toAgentInput(draft) {
      const order = Number(draft.order)
      const maxTokens = draft.maxTokens.trim() === '' ? undefined : Number(draft.maxTokens)
      const effort = draft.reasoningEffort.trim() === '' ? undefined : draft.reasoningEffort.trim()
      let tools = '*'
      let disallowedTools = []
      if (draft.toolsMode === 'selected') {
        tools = [...draft.allowedTools]
        disallowedTools = [...draft.disallowedTools]
      } else if (draft.toolsMode === 'exclude') {
        tools = '*'
        disallowedTools = [...draft.disallowedTools]
      }
      const input = {
        name: draft.name.trim(),
        description: draft.description.trim(),
        systemPrompt: draft.systemPrompt.trim(),
        context: draft.context,
        model: draft.modelMode === 'explicit' ? draft.model.trim() : 'inherit',
        ...(draft.modelMode === 'explicit' ? { provider: draft.provider.trim() } : {}),
        ...(effort !== undefined ? { reasoningEffort: effort } : {}),
        ...(maxTokens !== undefined && Number.isFinite(maxTokens) ? { maxTokens } : {}),
        tools,
        disallowedTools,
        delegate: draft.delegate,
        agentsMd: draft.context === 'fork' ? true : draft.agentsMd,
        enabled: draft.enabled,
        order: Number.isFinite(order) ? order : 100,
      }
      return input
    }

    function validateDraft(draft, context, t) {
      const errors = {}
      const name = draft.name.trim()
      if (name.length === 0) errors.name = t('validation.nameRequired')
      else if (!AGENT_NAME_PATTERN.test(name)) errors.name = t('validation.nameFormat')
      else if (name !== context.originalName && context.existingNames.has(name)) {
        errors.name = t('validation.nameDuplicate', { name })
      }
      if (draft.description.trim().length === 0) errors.description = t('validation.descriptionRequired')
      if (draft.systemPrompt.trim().length === 0) errors.systemPrompt = t('validation.promptRequired')
      if (draft.modelMode === 'explicit') {
        if (draft.provider.trim().length === 0) errors.provider = t('validation.providerRequired')
        if (draft.model.trim().length === 0) errors.model = t('validation.modelRequired')
      }
      if (draft.maxTokens.trim() !== '') {
        const value = Number(draft.maxTokens)
        if (!Number.isInteger(value) || value <= 0) errors.maxTokens = t('validation.maxTokens')
      }
      const order = Number(draft.order)
      if (draft.order.trim() === '' || !Number.isInteger(order)) errors.order = t('validation.order')
      if (draft.context === 'fork' && draft.agentsMd !== true) errors.agentsMd = t('validation.forkAgentsMd')
      if (draft.toolsMode === 'selected' && draft.allowedTools.includes(RESERVED_TOOL)) errors.tools = t('validation.runCode')
      if (draft.disallowedTools.includes(RESERVED_TOOL)) errors.disallowedTools = t('validation.runCode')
      return errors
    }

    /* ------------------------------------------------------------------ */
    /* editor component                                                    */
    /* ------------------------------------------------------------------ */

    function makeEditor(api, fallbackT) {
      return function Editor(props) {
        const t = typeof props.t === 'function' ? props.t : fallbackT
        const {
          agent,
          originalName,
          scope,
          workspacePath,
          existingNames,
          catalog,
          retryCatalog,
          onSaved,
          onDeleted,
          onCancel,
        } = props
        const [draft, setDraft] = useState(() => draftFromAgent(agent))
        const [initialDraft] = useState(() => draftFromAgent(agent))
        const [errors, setErrors] = useState({})
        const [formError, setFormError] = useState('')
        const [saving, setSaving] = useState(false)
        const [saved, setSaved] = useState(false)
        const [deleting, setDeleting] = useState(false)
        const [discardConfirm, setDiscardConfirm] = useState(false)
        const [deleteConfirm, setDeleteConfirm] = useState(false)
        const [previewOpen, setPreviewOpen] = useState(false)
        const [preview, setPreview] = useState({ status: 'idle', raw: '', error: '' })
        const deleteButtonRef = useRef(null)
        const savedTimer = useRef(undefined)
        const copyTimer = useRef(undefined)
        const previewSeq = useRef(0)
        const titleRef = useRef(null)
        const [copied, setCopied] = useState(false)

        const dirty = useMemo(
          () => JSON.stringify({ ...draft, showAlsoExclude: false }) !== JSON.stringify({ ...initialDraft, showAlsoExclude: false }),
          [draft, initialDraft],
        )
        const changedFields = useMemo(() => {
          const keys = [
            'name', 'description', 'systemPrompt', 'context', 'modelMode', 'provider', 'model',
            'reasoningEffort', 'maxTokens', 'toolsMode', 'allowedTools', 'disallowedTools',
            'delegate', 'agentsMd', 'enabled', 'order',
          ]
          const changed = new Set()
          for (const key of keys) {
            if (JSON.stringify(draft[key]) !== JSON.stringify(initialDraft[key])) changed.add(key)
          }
          return changed
        }, [draft, initialDraft])
        useEffect(() => () => {
          if (savedTimer.current !== undefined) clearTimeout(savedTimer.current)
          if (copyTimer.current !== undefined) clearTimeout(copyTimer.current)
        }, [])

        // Move focus into the new view so keyboard and screen-reader users keep their place.
        useEffect(() => {
          const frame = requestAnimationFrame(() => {
            if (originalName === undefined) {
              const input = typeof document === 'undefined' ? null : document.getElementById('ua-name')
              if (input && typeof input.focus === 'function') input.focus()
              return
            }
            if (titleRef.current && typeof titleRef.current.focus === 'function') titleRef.current.focus()
          })
          return () => cancelAnimationFrame(frame)
        }, [originalName])

        useEffect(() => {
          if (deleteConfirm && deleteButtonRef.current && typeof deleteButtonRef.current.focus === 'function') {
            deleteButtonRef.current.focus()
          }
        }, [deleteConfirm])

        // Escape: cancel an inline confirmation, or leave when there are no changes.
        useEffect(() => {
          const onKeyDown = (event) => {
            if (event.key !== 'Escape') return
            if (saving || saved || deleting) return
            event.preventDefault()
            event.stopPropagation()
            if (deleteConfirm) {
              setDeleteConfirm(false)
              return
            }
            if (discardConfirm) {
              setDiscardConfirm(false)
              return
            }
            if (!dirty) onCancel()
            else setDiscardConfirm(true)
          }
          window.addEventListener('keydown', onKeyDown, true)
          return () => window.removeEventListener('keydown', onKeyDown, true)
        }, [dirty, deleteConfirm, discardConfirm, saving, saved, deleting, onCancel])

        const update = useCallback((patch) => {
          setDraft((previous) => {
            const next = { ...previous, ...patch }
            if (patch.context === 'fork') next.agentsMd = true
            return next
          })
          setErrors((previous) => {
            if (Object.keys(previous).length === 0) return previous
            const next = { ...previous }
            for (const key of Object.keys(patch)) delete next[key]
            return next
          })
        }, [])

        const validationContext = useMemo(
          () => ({ originalName, existingNames }),
          [originalName, existingNames],
        )

        // Live name validation: format and scope-duplicate feedback as the user types.
        useEffect(() => {
          const value = draft.name.trim()
          if (value.length === 0) return
          let message
          if (!AGENT_NAME_PATTERN.test(value)) message = t('validation.nameFormat')
          else if (value !== originalName && existingNames.has(value)) message = t('validation.nameDuplicate', { name: value })
          setErrors((previous) => {
            if (message !== undefined) {
              return previous.name === message ? previous : { ...previous, name: message }
            }
            if (previous.name === undefined) return previous
            const next = { ...previous }
            delete next.name
            return next
          })
        }, [draft.name, originalName, existingNames, t])

        // Debounced read-only preview (250ms).
        useEffect(() => {
          if (!previewOpen) return undefined
          const currentErrors = validateDraft(draft, validationContext, t)
          if (Object.keys(currentErrors).length > 0) {
            setPreview({ status: 'invalid', raw: '', error: '' })
            return undefined
          }
          const timer = setTimeout(async () => {
            const sequence = (previewSeq.current += 1)
            setPreview(previous => ({ ...previous, status: 'loading', error: '' }))
            try {
              const value = unwrap(await api().preview({
                agent: toAgentInput(draft),
                ...(originalName !== undefined ? { originalName } : {}),
                scope,
                ...(scope === 'workspace' ? { workspacePath } : {}),
              }), t('errors.previewFailed'))
              if (sequence !== previewSeq.current) return
              setPreview({ status: 'ready', raw: value?.raw ?? '', error: '' })
            } catch (error) {
              if (sequence !== previewSeq.current) return
              setPreview({ status: 'error', raw: '', error: errorText(error, t('errors.previewFailed')) })
            }
          }, 250)
          return () => clearTimeout(timer)
        }, [previewOpen, draft, validationContext, originalName, scope, workspacePath, t])

        const groups = catalog.status === 'ready' && Array.isArray(catalog.groups) ? catalog.groups : []
        const catalogUsable = catalog.status === 'ready' && groups.length > 0

        const providerOptions = useMemo(() => {
          const options = groups.map(group => ({ id: group.id, name: group.name ?? group.id }))
          if (draft.provider && !options.some(option => option.id === draft.provider)) {
            options.push({ id: draft.provider, name: draft.provider })
          }
          return options
        }, [groups, draft.provider])

        const currentGroup = groups.find(group => group.id === draft.provider)
        const modelOptions = useMemo(() => {
          const options = (currentGroup?.models ?? []).map(model => ({ id: model.id, name: model.name ?? model.id }))
          if (draft.model && !options.some(option => option.id === draft.model)) {
            options.push({ id: draft.model, name: draft.model })
          }
          return options
        }, [currentGroup, draft.model])

        const currentModel = (currentGroup?.models ?? []).find(model => model.id === draft.model)
        const effortOptions = useMemo(() => {
          const options = (currentModel?.reasoning?.efforts ?? []).map(effort => ({ id: effort.id, name: effort.name ?? effort.id }))
          if (draft.reasoningEffort && !options.some(option => option.id === draft.reasoningEffort)) {
            options.push({ id: draft.reasoningEffort, name: draft.reasoningEffort })
          }
          return options
        }, [currentModel, draft.reasoningEffort])

        // Follow-main effort is a choice too: offer the union of every catalog
        // model's advertised effort ids (plus the inherited default option).
        const inheritEffortOptions = useMemo(() => {
          const map = new Map()
          for (const group of groups) {
            for (const model of group.models ?? []) {
              for (const effort of model.reasoning?.efforts ?? []) {
                if (!map.has(effort.id)) map.set(effort.id, effort.name ?? effort.id)
              }
            }
          }
          if (draft.reasoningEffort && !map.has(draft.reasoningEffort)) {
            map.set(draft.reasoningEffort, draft.reasoningEffort)
          }
          if (map.size === 0) {
            for (const id of ['off', 'low', 'medium', 'high', 'xhigh', 'max']) map.set(id, id)
          }
          return Array.from(map, ([id, name]) => ({ id, name }))
        }, [groups, draft.reasoningEffort])

        const selectProvider = (providerId) => {
          const group = groups.find(item => item.id === providerId)
          const firstModel = group?.models?.[0]
          const efforts = firstModel?.reasoning?.efforts ?? []
          setDraft((previous) => ({
            ...previous,
            provider: providerId,
            model: firstModel?.id ?? '',
            reasoningEffort: efforts.some(effort => effort.id === previous.reasoningEffort) ? previous.reasoningEffort : '',
          }))
          setErrors((previous) => {
            const next = { ...previous }
            delete next.provider
            delete next.model
            return next
          })
        }

        const selectModel = (modelId) => {
          const modelInfo = (currentGroup?.models ?? []).find(model => model.id === modelId)
          const efforts = modelInfo?.reasoning?.efforts ?? []
          setDraft((previous) => ({
            ...previous,
            model: modelId,
            reasoningEffort: efforts.some(effort => effort.id === previous.reasoningEffort) ? previous.reasoningEffort : '',
          }))
          setErrors((previous) => {
            const next = { ...previous }
            delete next.model
            return next
          })
        }

        const toggleTool = (listKey, tool) => {
          setDraft((previous) => {
            const list = previous[listKey]
            const next = list.includes(tool) ? list.filter(item => item !== tool) : [...list, tool]
            return { ...previous, [listKey]: next }
          })
          setErrors((previous) => {
            const next = { ...previous }
            delete next.tools
            delete next.disallowedTools
            return next
          })
        }

        const setToolList = (listKey, next) => {
          setDraft(previous => ({ ...previous, [listKey]: [...next] }))
          setErrors((previous) => {
            const cleaned = { ...previous }
            delete cleaned.tools
            delete cleaned.disallowedTools
            return cleaned
          })
        }

        const addTool = (listKey) => (tool) => {
          if (draft[listKey].includes(tool)) return 'exists'
          setDraft(previous => (
            previous[listKey].includes(tool)
              ? previous
              : { ...previous, [listKey]: [...previous[listKey], tool] }
          ))
          return 'added'
        }

        const selectToolsMode = (mode) => {
          setDraft((previous) => {
            const next = { ...previous, toolsMode: mode }
            if (mode === 'all') {
              next.disallowedTools = []
              next.showAlsoExclude = false
            } else if (mode === 'selected') {
              next.showAlsoExclude = next.disallowedTools.length > 0
            } else if (mode === 'exclude') {
              next.showAlsoExclude = false
            }
            return next
          })
        }

        const handleSave = async () => {
          if (saving || saved) return
          const currentErrors = validateDraft(draft, validationContext, t)
          if (Object.keys(currentErrors).length > 0) {
            setErrors(currentErrors)
            setFormError(t('validation.failed'))
            return
          }
          setErrors({})
          setFormError('')
          setSaving(true)
          try {
            const value = unwrap(await api().save({
              scope,
              ...(scope === 'workspace' ? { workspacePath } : {}),
              ...(originalName !== undefined ? { originalName } : {}),
              agent: toAgentInput(draft),
            }), t('errors.saveFailed'))
            setSaved(true)
            savedTimer.current = setTimeout(() => {
              onSaved(value?.agent, value?.renamedFrom)
            }, 600)
          } catch (error) {
            setSaving(false)
            setFormError(errorText(error, t('errors.saveFailed')))
          }
        }

        const handleDelete = async () => {
          if (deleting) return
          setDeleting(true)
          setFormError('')
          try {
            unwrap(await api().delete({
              scope,
              ...(scope === 'workspace' ? { workspacePath } : {}),
              name: originalName,
            }), t('errors.deleteFailed'))
            onDeleted(originalName)
          } catch (error) {
            setDeleting(false)
            setDeleteConfirm(false)
            setFormError(errorText(error, t('errors.deleteFailed')))
          }
        }

        const requestCancel = () => {
          if (!dirty) onCancel()
          else setDiscardConfirm(true)
        }

        // Ctrl/Cmd+S saves from anywhere in the editor.
        useEffect(() => {
          const onKeyDown = (event) => {
            if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') return
            event.preventDefault()
            if (saving || saved || deleting) return
            void handleSave()
          }
          window.addEventListener('keydown', onKeyDown, true)
          return () => window.removeEventListener('keydown', onKeyDown, true)
        })

        const fieldError = (idBase, key = idBase) => (errors[key]
          ? h('p', { className: 'ua-error', id: `${idBase}-error`, role: 'alert' }, errors[key])
          : null)

        const fieldHint = (idBase, text, key = idBase) => (!errors[key] && text
          ? h('p', { className: 'ua-hint', id: `${idBase}-hint` }, text)
          : null)

        const dirtyDot = (key) => (changedFields.has(key)
          ? h('span', { className: 'ua-dirty-dot', title: t('editor.unsaved'), 'aria-hidden': 'true' })
          : null)

        const fieldLabel = (htmlFor, text, key) => h(
          'div',
          { className: 'ua-label-row' },
          h('label', { className: 'ua-label', htmlFor }, text),
          dirtyDot(key),
        )

        const groupLabel = (id, text, key) => h(
          'div',
          { className: 'ua-label-row' },
          h('span', { className: 'ua-label', id }, text),
          dirtyDot(key),
        )

        const contextOptions = [
          { value: 'fresh', label: t('options.fresh') },
          { value: 'fork', label: t('options.fork') },
        ]
        const modelModeOptions = [
          { value: 'inherit', label: t('options.followMain') },
          { value: 'explicit', label: t('options.specifyModel') },
        ]
        const toolsModeOptions = [
          { value: 'all', label: t('options.allTools') },
          { value: 'selected', label: t('options.selectedTools') },
          { value: 'exclude', label: t('options.allExcept') },
        ]

        const identityCard = h(
          'section',
          { className: 'ua-card', 'data-stagger': 'true', style: { '--ua-i': 0 }, 'aria-labelledby': 'ua-section-identity' },
          h('h3', { className: 'ua-section-title', id: 'ua-section-identity' }, t('sections.identity')),
          h('p', { className: 'ua-section-desc' }, t('sections.identityDesc')),
          h(
            'div',
            { className: 'ua-field' },
            fieldLabel('ua-name', t('fields.name'), 'name'),
            h('input', {
              id: 'ua-name',
              className: 'ua-input',
              type: 'text',
              value: draft.name,
              placeholder: 'reviewer',
              autoComplete: 'off',
              spellCheck: false,
              'aria-invalid': errors.name ? 'true' : undefined,
              'aria-describedby': describedBy('ua-name', errors.name, t('hints.name')),
              onChange: (event) => update({ name: event.target.value }),
            }),
            fieldError('ua-name', 'name'),
            fieldHint('ua-name', t('hints.name'), 'name'),
            h('p', { className: 'ua-hint ua-mono' }, `${t('editor.file')}: ${draft.name.trim().length > 0 ? draft.name.trim() : 'name'}.md`),
          ),
          h(
            'div',
            { className: 'ua-field' },
            fieldLabel('ua-description', t('fields.description'), 'description'),
            h('textarea', {
              id: 'ua-description',
              className: 'ua-textarea',
              rows: 2,
              value: draft.description,
              'aria-invalid': errors.description ? 'true' : undefined,
              'aria-describedby': describedBy('ua-description', errors.description, t('hints.description')),
              onChange: (event) => update({ description: event.target.value }),
            }),
            fieldError('ua-description', 'description'),
            fieldHint('ua-description', t('hints.description'), 'description'),
          ),
          h(
            'div',
            { className: 'ua-field' },
            fieldLabel('ua-system-prompt', t('fields.prompt'), 'systemPrompt'),
            h('textarea', {
              id: 'ua-system-prompt',
              className: 'ua-textarea ua-textarea-prompt',
              rows: 10,
              value: draft.systemPrompt,
              'aria-invalid': errors.systemPrompt ? 'true' : undefined,
              'aria-describedby': describedBy('ua-system-prompt', errors.systemPrompt, t('hints.prompt')),
              onChange: (event) => update({ systemPrompt: event.target.value }),
            }),
            fieldError('ua-system-prompt', 'systemPrompt'),
            fieldHint('ua-system-prompt', t('hints.prompt'), 'systemPrompt'),
          ),
        )

        const modelCatalogNotice = catalog.status === 'error'
          ? h(
              'div',
              { className: 'ua-banner', 'data-tone': 'error', role: 'alert' },
              h('span', { className: 'ua-grow' }, errorText(catalog.error, t('errors.modelCatalog'))),
              h('button', { type: 'button', className: 'ua-button ua-button-outline', onClick: retryCatalog }, t('actions.retry')),
            )
          : null

        let modelFields
        if (draft.modelMode === 'inherit') {
          modelFields = h(
            'p',
            { className: 'ua-hint' },
            t('hints.model'),
          )
        } else if (!catalogUsable) {
          modelFields = h(
            'div',
            { className: 'ua-field' },
            h(
              'p',
              { className: 'ua-hint' },
              catalog.status === 'loading'
                ? t('model.catalogLoading')
                : catalog.status === 'ready'
                  ? t('model.catalogEmpty')
                  : t('model.catalogManual'),
            ),
            h(
              'div',
              { className: 'ua-grid-2' },
              h(
                'div',
                { className: 'ua-field' },
                fieldLabel('ua-provider', t('fields.provider'), 'provider'),
                h('input', {
                  id: 'ua-provider',
                  className: 'ua-input',
                  type: 'text',
                  value: draft.provider,
                  autoComplete: 'off',
                  spellCheck: false,
                  'aria-invalid': errors.provider ? 'true' : undefined,
                  'aria-describedby': errors.provider ? 'ua-provider-error' : undefined,
                  onChange: (event) => update({ provider: event.target.value }),
                }),
                fieldError('ua-provider', 'provider'),
              ),
              h(
                'div',
                { className: 'ua-field' },
                fieldLabel('ua-model-id', t('fields.modelId'), 'model'),
                h('input', {
                  id: 'ua-model-id',
                  className: 'ua-input',
                  type: 'text',
                  value: draft.model,
                  autoComplete: 'off',
                  spellCheck: false,
                  'aria-invalid': errors.model ? 'true' : undefined,
                  'aria-describedby': errors.model ? 'ua-model-id-error' : undefined,
                  onChange: (event) => update({ model: event.target.value }),
                }),
                fieldError('ua-model-id', 'model'),
              ),
            ),
          )
        } else {
          modelFields = h(
            'div',
            { className: 'ua-grid-2' },
            h(
              'div',
              { className: 'ua-field' },
              fieldLabel('ua-provider', t('fields.provider'), 'provider'),
              h(
                'select',
                {
                  id: 'ua-provider',
                  className: 'ua-select',
                  value: draft.provider,
                  'aria-invalid': errors.provider ? 'true' : undefined,
                  'aria-describedby': errors.provider ? 'ua-provider-error' : undefined,
                  onChange: (event) => selectProvider(event.target.value),
                },
                h('option', { value: '', disabled: true }, t('fields.provider')),
                providerOptions.map(option => h('option', { key: option.id, value: option.id }, option.name)),
              ),
              fieldError('ua-provider', 'provider'),
            ),
            h(
              'div',
              { className: 'ua-field' },
              fieldLabel('ua-model-id', t('fields.modelId'), 'model'),
              h(
                'select',
                {
                  id: 'ua-model-id',
                  className: 'ua-select',
                  value: draft.model,
                  'aria-invalid': errors.model ? 'true' : undefined,
                  'aria-describedby': errors.model ? 'ua-model-id-error' : undefined,
                  onChange: (event) => selectModel(event.target.value),
                },
                h('option', { value: '', disabled: true }, t('fields.modelId')),
                modelOptions.map(option => h('option', { key: option.id, value: option.id }, option.name)),
              ),
              fieldError('ua-model-id', 'model'),
            ),
          )
        }

        let effortField
        if (draft.modelMode === 'inherit') {
          effortField = h(
            'select',
            {
              id: 'ua-reasoning-effort',
              className: 'ua-select',
              value: draft.reasoningEffort,
              'aria-describedby': 'ua-reasoning-effort-hint',
              onChange: (event) => update({ reasoningEffort: event.target.value }),
            },
            h('option', { value: '' }, t('options.inherit')),
            inheritEffortOptions.map(option => h('option', { key: option.id, value: option.id }, option.name)),
          )
        } else {
          effortField = h(
            'select',
            {
              id: 'ua-reasoning-effort',
              className: 'ua-select',
              value: draft.reasoningEffort,
              'aria-describedby': 'ua-reasoning-effort-hint',
              onChange: (event) => update({ reasoningEffort: event.target.value }),
            },
            h('option', { value: '' }, t('options.modelDefault')),
            effortOptions.map(option => h('option', { key: option.id, value: option.id }, option.name)),
          )
        }

        const contextModelCard = h(
          'section',
          { className: 'ua-card', 'data-stagger': 'true', style: { '--ua-i': 1 }, 'aria-labelledby': 'ua-section-model' },
          h('h3', { className: 'ua-section-title', id: 'ua-section-model' }, t('sections.contextModel')),
          h('p', { className: 'ua-section-desc' }, t('sections.contextModelDesc')),
          h(
            'div',
            { className: 'ua-field' },
            groupLabel('ua-context-label', t('fields.context'), 'context'),
            h(Segmented, {
              options: contextOptions,
              value: draft.context,
              onChange: (value) => update({ context: value }),
              ariaLabel: t('fields.context'),
            }),
            h('p', { className: 'ua-hint' }, t('hints.context')),
          ),
          h(
            'div',
            { className: 'ua-field' },
            groupLabel('ua-model-mode-label', t('fields.modelMode'), 'modelMode'),
            h(Segmented, {
              options: modelModeOptions,
              value: draft.modelMode,
              onChange: (value) => update({ modelMode: value }),
              ariaLabel: t('fields.modelMode'),
            }),
          ),
          modelCatalogNotice,
          modelFields,
          draft.modelMode === 'explicit' && catalogUsable && typeof currentModel?.description === 'string' && currentModel.description.length > 0
            ? h('p', { className: 'ua-hint ua-fade-in' }, currentModel.description)
            : null,
          h(
            'div',
            { className: 'ua-grid-2' },
            h(
              'div',
              { className: 'ua-field' },
              fieldLabel('ua-reasoning-effort', t('fields.reasoningEffort'), 'reasoningEffort'),
              effortField,
              h('p', { className: 'ua-hint', id: 'ua-reasoning-effort-hint' }, t('hints.reasoningEffort')),
            ),
            h(
              'div',
              { className: 'ua-field' },
              fieldLabel('ua-max-tokens', t('fields.maxTokens'), 'maxTokens'),
              h('input', {
                id: 'ua-max-tokens',
                className: 'ua-input',
                type: 'number',
                min: 1,
                step: 1,
                value: draft.maxTokens,
                placeholder: t('options.inherit'),
                'aria-invalid': errors.maxTokens ? 'true' : undefined,
                'aria-describedby': describedBy('ua-max-tokens', errors.maxTokens, t('hints.maxTokens')),
                onChange: (event) => update({ maxTokens: event.target.value }),
              }),
              fieldError('ua-max-tokens', 'maxTokens'),
              fieldHint('ua-max-tokens', t('hints.maxTokens'), 'maxTokens'),
            ),
          ),
        )

        const toolsSections = []
        if (draft.toolsMode === 'selected') {
          toolsSections.push(h(
            'div',
            { key: 'allowed', className: 'ua-checkbox-grid-wrap' },
            h(ToolGrid, {
              selected: draft.allowedTools,
              onToggle: (tool) => toggleTool('allowedTools', tool),
              onSet: (next) => setToolList('allowedTools', next),
              t,
              idPrefix: 'ua-allowed',
              label: t('fields.allowedTools'),
            }),
            draft.allowedTools.length === 0
              ? h('p', { className: 'ua-hint' }, t('tools.noneSelected'))
              : null,
            h(CustomToolAdder, {
              placeholder: t('tools.customPlaceholder'),
              onAdd: addTool('allowedTools'),
              t,
            }),
            fieldError('tools'),
            h('p', { className: 'ua-hint' }, t('hints.selectedTools')),
          ))
          if (draft.showAlsoExclude || draft.disallowedTools.length > 0) {
            toolsSections.push(h(
              'div',
              { key: 'excluded', className: 'ua-checkbox-grid-wrap ua-fade-in' },
              h(ToolGrid, {
                selected: draft.disallowedTools,
                onToggle: (tool) => toggleTool('disallowedTools', tool),
                onSet: (next) => setToolList('disallowedTools', next),
                t,
                idPrefix: 'ua-also-exclude',
                label: t('fields.disallowedTools'),
              }),
              h(CustomToolAdder, {
                placeholder: t('tools.excludedCustomPlaceholder'),
                onAdd: addTool('disallowedTools'),
                t,
              }),
              fieldError('disallowedTools'),
              h('p', { className: 'ua-hint' }, t('hints.excludeTools')),
            ))
          } else {
            toolsSections.push(h(
              'button',
              {
                key: 'also-exclude',
                type: 'button',
                className: 'ua-link',
                onClick: () => setDraft(previous => ({ ...previous, showAlsoExclude: true })),
              },
              t('actions.alsoExclude'),
            ))
          }
        } else if (draft.toolsMode === 'exclude') {
          toolsSections.push(h(
            'div',
            { key: 'excluded', className: 'ua-checkbox-grid-wrap' },
            h(ToolGrid, {
              selected: draft.disallowedTools,
              onToggle: (tool) => toggleTool('disallowedTools', tool),
              onSet: (next) => setToolList('disallowedTools', next),
              t,
              idPrefix: 'ua-exclude',
              label: t('fields.disallowedTools'),
            }),
            h(CustomToolAdder, {
              placeholder: t('tools.excludedCustomPlaceholder'),
              onAdd: addTool('disallowedTools'),
              t,
            }),
            fieldError('disallowedTools'),
            h('p', { className: 'ua-hint' }, t('hints.excludeTools')),
          ))
        } else {
          toolsSections.push(h('p', { key: 'all-hint', className: 'ua-hint' }, t('hints.tools')))
        }
        const unknownToolNames = Array.from(new Set([
          ...(draft.toolsMode === 'selected' ? draft.allowedTools : []),
          ...draft.disallowedTools,
        ])).filter(name => !KNOWN_TOOLS.includes(name))

        const agentsMdHintId = 'ua-agentsmd-hint'
        const capabilitiesCard = h(
          'section',
          { className: 'ua-card', 'data-stagger': 'true', style: { '--ua-i': 2 }, 'aria-labelledby': 'ua-section-capabilities' },
          h('h3', { className: 'ua-section-title', id: 'ua-section-capabilities' }, t('sections.capabilities')),
          h('p', { className: 'ua-section-desc' }, t('sections.capabilitiesDesc')),
          h(
            'div',
            { className: 'ua-field' },
            groupLabel(undefined, t('fields.toolsMode'), 'toolsMode'),
            h(Segmented, {
              options: toolsModeOptions,
              value: draft.toolsMode,
              onChange: selectToolsMode,
              ariaLabel: t('fields.toolsMode'),
            }),
            h('p', { className: 'ua-hint' }, t('hints.tools')),
          ),
          ...toolsSections,
          unknownToolNames.length > 0
            ? h('p', { className: 'ua-hint' }, t('warnings.unknownTools', { names: unknownToolNames.join(', ') }))
            : null,
          h(
            'div',
            { className: 'ua-field' },
            h(SwitchRow, {
              title: t('fields.delegate'),
              checked: draft.delegate,
              onChange: (value) => update({ delegate: value }),
              describedBy: draft.delegate === false ? 'ua-delegate-hint' : undefined,
              changed: changedFields.has('delegate'),
            }),
            draft.delegate === false ? h('p', { className: 'ua-hint', id: 'ua-delegate-hint' }, t('hints.delegateOff')) : null,
          ),
          h(
            'div',
            { className: 'ua-field' },
            h(SwitchRow, {
              title: t('fields.agentsMd'),
              checked: draft.context === 'fork' ? true : draft.agentsMd,
              disabled: draft.context === 'fork',
              onChange: (value) => update({ agentsMd: value }),
              describedBy: agentsMdHintId,
              changed: changedFields.has('agentsMd'),
            }),
            draft.context === 'fork'
              ? h('p', { className: 'ua-hint ua-fade-in', id: agentsMdHintId }, t('hints.forkAgentsMd'))
              : h('p', { className: 'ua-hint', id: agentsMdHintId }, t('hints.agentsMd')),
            fieldError('agentsMd'),
          ),
        )

        const lifecycleCard = h(
          'section',
          { className: 'ua-card', 'data-stagger': 'true', style: { '--ua-i': 3 }, 'aria-labelledby': 'ua-section-lifecycle' },
          h('h3', { className: 'ua-section-title', id: 'ua-section-lifecycle' }, t('sections.lifecycle')),
          h('p', { className: 'ua-section-desc' }, t('sections.lifecycleDesc')),
          h(
            'div',
            { className: 'ua-field' },
            h(SwitchRow, {
              title: t('fields.enabled'),
              checked: draft.enabled,
              onChange: (value) => update({ enabled: value }),
              describedBy: 'ua-enabled-hint',
              changed: changedFields.has('enabled'),
            }),
            h('p', { className: 'ua-hint', id: 'ua-enabled-hint' }, t('hints.enabled')),
          ),
          h(
            'div',
            { className: 'ua-field' },
            fieldLabel('ua-order', t('fields.order'), 'order'),
            h('input', {
              id: 'ua-order',
              className: 'ua-input',
              type: 'number',
              step: 1,
              value: draft.order,
              style: { maxWidth: 160 },
              'aria-invalid': errors.order ? 'true' : undefined,
              'aria-describedby': describedBy('ua-order', errors.order, t('hints.order')),
              onChange: (event) => update({ order: event.target.value }),
            }),
            fieldError('ua-order', 'order'),
            fieldHint('ua-order', t('hints.order'), 'order'),
          ),
        )

        let previewBody
        if (!previewOpen) previewBody = null
        else if (preview.status === 'loading') previewBody = h('p', { className: 'ua-hint' }, t('preview.loading'))
        else if (preview.status === 'invalid') previewBody = h('p', { className: 'ua-hint' }, t('preview.invalid'))
        else if (preview.status === 'error') previewBody = h('p', { className: 'ua-error', role: 'alert' }, preview.error)
        else if (preview.status === 'ready') previewBody = h('pre', { className: 'ua-preview-code', 'aria-label': t('preview.title') }, preview.raw)
        else previewBody = h('p', { className: 'ua-hint' }, t('preview.hint'))

        const handleCopy = async () => {
          if (preview.status !== 'ready' || preview.raw.length === 0) return
          if (typeof navigator === 'undefined' || navigator.clipboard?.writeText === undefined) return
          try {
            await navigator.clipboard.writeText(preview.raw)
            setCopied(true)
            if (copyTimer.current !== undefined) clearTimeout(copyTimer.current)
            copyTimer.current = setTimeout(() => {
              copyTimer.current = undefined
              setCopied(false)
            }, 1500)
          } catch {
            /* clipboard unavailable: the preview stays readable */
          }
        }

        const previewCard = h(
          'details',
          {
            className: 'ua-preview',
            open: previewOpen,
            onToggle: (event) => setPreviewOpen(event.currentTarget.open),
          },
          h('summary', null, t('preview.title')),
          h(
            'div',
            { className: 'ua-preview-body' },
            h(
              'div',
              { className: 'ua-preview-inner' },
              h(
                'div',
                { className: 'ua-preview-content' },
                h(
                  'div',
                  { className: 'ua-preview-head' },
                  h('p', { className: 'ua-hint' }, t('hints.preview')),
                  h('button', {
                    type: 'button',
                    className: 'ua-button ua-button-sm',
                    disabled: preview.status !== 'ready' || preview.raw.length === 0,
                    onClick: () => { void handleCopy() },
                  }, copied ? t('actions.copied') : t('actions.copy')),
                ),
                previewBody,
              ),
            ),
          ),
        )

        const headTitle = originalName === undefined
          ? t('editor.newTitle')
          : t('editor.editTitle', { name: draft.name.trim().length > 0 ? draft.name.trim() : originalName })
        const scopeLabel = scope === 'workspace'
          ? t('editor.scopeWorkspace', { path: workspacePath })
          : t('editor.scopeUser')

        let actionBar
        if (discardConfirm) {
          actionBar = h(
            'div',
            { className: 'ua-confirm-row' },
            h('span', { className: 'ua-confirm-text' }, t('editor.discardTitle')),
            h('button', {
              type: 'button',
              className: 'ua-button ua-button-danger ua-button-outline',
              onClick: () => onCancel(),
            }, t('editor.discard')),
            h('button', {
              type: 'button',
              className: 'ua-button ua-button-outline',
              onClick: () => setDiscardConfirm(false),
            }, t('editor.keep')),
          )
        } else if (deleteConfirm) {
          actionBar = h(
            'div',
            { className: 'ua-confirm-row', 'data-tone': 'danger' },
            h('span', { className: 'ua-confirm-text' }, t('editor.deleteConfirm')),
            h('button', {
              type: 'button',
              ref: deleteButtonRef,
              className: 'ua-button ua-button-danger ua-button-outline',
              disabled: deleting,
              onClick: () => { void handleDelete() },
            }, deleting ? t('actions.deleting') : t('editor.confirmDelete')),
            h('button', {
              type: 'button',
              className: 'ua-button ua-button-outline',
              disabled: deleting,
              onClick: () => setDeleteConfirm(false),
            }, t('editor.cancelDelete')),
          )
        } else {
          actionBar = h(
            'div',
            { className: 'ua-action-bar' },
            h('button', {
              type: 'button',
              className: 'ua-button ua-button-primary',
              disabled: saving || saved,
              onClick: () => { void handleSave() },
            }, saved
              ? h('span', { className: 'ua-saved-mark' }, `✓ ${t('actions.saved')}`)
              : saving
                ? [h('span', { key: 'spinner', className: 'ua-spinner', 'aria-hidden': 'true' }), t('actions.saving')]
                : t('actions.save')),
            h('button', {
              type: 'button',
              className: 'ua-button ua-button-outline',
              disabled: saving || saved || deleting,
              onClick: requestCancel,
            }, t('actions.cancel')),
            dirty ? h('span', { className: 'ua-unsaved' }, t('editor.unsaved')) : null,
            h('span', { className: 'ua-spacer' }),
            originalName !== undefined
              ? h('button', {
                  type: 'button',
                  className: 'ua-button ua-button-danger',
                  disabled: saving || saved || deleting,
                  onClick: () => setDeleteConfirm(true),
                }, t('actions.delete'))
              : null,
          )
        }

        return h(
          'div',
          { className: 'ua-view', 'data-phase': props.phase ?? 'enter' },
          h(
            'div',
            { className: 'ua-editor-head' },
            h(
              'div',
              { className: 'ua-editor-bar' },
              h('button', {
                type: 'button',
                className: 'ua-link',
                onClick: requestCancel,
                'aria-label': t('a11y.backToList'),
              }, `← ${t('nav')}`),
            ),
            h('h2', { className: 'ua-editor-title', ref: titleRef, tabIndex: -1 }, headTitle),
            h(
              'div',
              { className: 'ua-editor-meta' },
              h('span', { className: 'ua-chip' }, scopeLabel),
              h('span', { className: 'ua-path' }, `${draft.name.trim().length > 0 ? draft.name.trim() : 'name'}.md`),
              dirty ? h('span', { className: 'ua-chip', 'data-tone': 'accent' }, t('editor.unsaved')) : null,
            ),
          ),
          formError
            ? h('div', { className: 'ua-banner', 'data-tone': 'error', role: 'alert' }, formError)
            : null,
          identityCard,
          contextModelCard,
          capabilitiesCard,
          lifecycleCard,
          previewCard,
          h('div', { className: 'ua-action-dock' }, actionBar),
        )
      }
    }

    /* ------------------------------------------------------------------ */
    /* page component                                                      */
    /* ------------------------------------------------------------------ */

    function makePage(child, fallbackT) {
      const api = () => child.remote[REMOTE_NAMESPACE]
      const modelsApi = () => child.remote.models
      const Editor = makeEditor(api, fallbackT)

      return function UseragentsPage(props) {
        const t = typeof props.t === 'function' ? props.t : fallbackT
        const useWorkspaces = typeof props.useWorkspaces === 'function'
          ? props.useWorkspaces
          : (selector) => selector({ items: [] })
        const workspaceItems = useWorkspaces(state => state.items) ?? []
        const rootRef = useRef(null)

        const [scope, setScope] = useState('user')
        const [workspacePath, setWorkspacePath] = useState('')
        const [query, setQuery] = useState('')
        const [list, setList] = useState({ status: 'loading', agents: [], diagnostics: [], error: '' })
        const [status, setStatus] = useState({ tone: 'idle', text: '' })
        const [catalog, setCatalog] = useState({ status: 'loading', groups: [], error: '' })
        const [view, setView] = useState({ kind: 'list' })
        const [phase, setPhase] = useState('enter')
        const [toggling, setToggling] = useState({})
        const [focusName, setFocusName] = useState(undefined)
        const listSeq = useRef(0)
        const viewTimer = useRef(undefined)
        const mounted = useRef(true)
        const rowEditRefs = useRef(new Map())
        const newButtonRef = useRef(null)
        const restoreFocus = useRef(false)

        useEffect(() => {
          mounted.current = true
          return () => {
            mounted.current = false
            if (viewTimer.current !== undefined) clearTimeout(viewTimer.current)
          }
        }, [])

        const loadCatalog = useCallback(async () => {
          setCatalog({ status: 'loading', groups: [], error: '' })
          try {
            const response = await modelsApi().catalog()
            const value = unwrap(response, t('errors.modelCatalog'))
            if (!mounted.current) return
            setCatalog({
              status: 'ready',
              groups: Array.isArray(value?.groups) ? value.groups : [],
              error: '',
            })
          } catch (error) {
            if (!mounted.current) return
            setCatalog({ status: 'error', groups: [], error: String(error?.message ?? error) })
          }
        }, [t])

        useEffect(() => {
          void loadCatalog()
        }, [loadCatalog])

        // Keep the selected workspace valid; fall back to user scope when it disappears.
        useEffect(() => {
          if (scope !== 'workspace') return
          if (workspaceItems.length === 0) {
            setScope('user')
            setWorkspacePath('')
            return
          }
          if (!workspaceItems.some(item => samePathString(item.path, workspacePath))) {
            setWorkspacePath(workspaceItems[0].path)
          }
        }, [scope, workspacePath, workspaceItems])

        const loadList = useCallback(async (overrides) => {
          const sequence = (listSeq.current += 1)
          const targetScope = overrides?.scope ?? scope
          const targetWorkspace = overrides?.workspacePath ?? workspacePath
          if (targetScope === 'workspace' && (targetWorkspace === undefined || targetWorkspace === '')) return
          setList(previous => ({ ...previous, status: 'loading', error: '' }))
          try {
            const input = targetScope === 'workspace'
              ? { scope: 'workspace', workspacePath: targetWorkspace }
              : { scope: 'user' }
            const value = unwrap(await api().list(input), t('errors.loadFailed'))
            if (sequence !== listSeq.current || !mounted.current) return
            setList({
              status: 'ready',
              agents: Array.isArray(value?.agents) ? value.agents : [],
              diagnostics: Array.isArray(value?.diagnostics) ? value.diagnostics : [],
              error: '',
            })
          } catch (error) {
            if (sequence !== listSeq.current || !mounted.current) return
            setList({
              status: 'error',
              agents: [],
              diagnostics: [],
              error: String(error?.message ?? error),
            })
          }
        }, [scope, workspacePath, t])

        useEffect(() => {
          if (scope === 'workspace' && workspacePath === '') return
          void loadList()
        }, [scope, workspacePath, loadList])

        const goView = useCallback((next) => {
          if (viewTimer.current !== undefined) clearTimeout(viewTimer.current)
          setPhase('leave')
          viewTimer.current = setTimeout(() => {
            viewTimer.current = undefined
            setView(next)
            setPhase('enter')
            const root = rootRef.current
            if (root && typeof root.scrollIntoView === 'function') {
              root.scrollIntoView({ block: 'start' })
            }
          }, 140)
        }, [])

        useEffect(() => {
          if (phase !== 'enter') return
          const root = rootRef.current
          if (root && typeof root.scrollIntoView === 'function') {
            root.scrollIntoView({ block: 'start' })
          }
        }, [view.kind, phase])

        const handleToggle = useCallback(async (agent) => {
          setToggling(previous => ({ ...previous, [agent.name]: true }))
          try {
            const value = unwrap(await api().setEnabled({
              scope: agent.scope,
              ...(agent.scope === 'workspace' ? { workspacePath } : {}),
              name: agent.name,
              enabled: !agent.enabled,
            }), t('errors.toggleFailed'))
            if (!mounted.current) return
            setList(previous => ({
              ...previous,
              agents: previous.agents.map(item => (item.name === agent.name ? value.agent : item)),
            }))
            setStatus({
              tone: 'ok',
              text: t(!agent.enabled ? 'status.enabled' : 'status.disabled', { name: agent.name }),
            })
          } catch (error) {
            if (!mounted.current) return
            setStatus({ tone: 'error', text: errorText(error, t('errors.toggleFailed')) })
          } finally {
            if (mounted.current) {
              setToggling(previous => {
                const next = { ...previous }
                delete next[agent.name]
                return next
              })
            }
          }
        }, [workspacePath, t])

        const filtered = useMemo(() => {
          const needle = query.trim().toLowerCase()
          const agents = [...list.agents].sort((left, right) => {
            if (left.order !== right.order) return left.order - right.order
            return left.name < right.name ? -1 : left.name > right.name ? 1 : 0
          })
          if (needle.length === 0) return agents
          return agents.filter((agent) => {
            const toolsText = Array.isArray(agent.tools) ? agent.tools.join(' ') : (agent.tools ?? 'all')
            const modelText = agent.model === undefined || agent.model === 'inherit'
              ? `inherit ${t('options.followMain')}`
              : `${agent.provider ?? ''} ${agent.model}`
            return [
              agent.name,
              agent.description,
              modelText,
              toolsText,
              agent.scope,
              t(agent.scope === 'workspace' ? 'scope.workspace' : 'scope.user'),
              agent.context,
              t(agent.context === 'fork' ? 'options.fork' : 'options.fresh'),
              agent.overridesUser ? t('list.overridesUser') : '',
            ].join(' ').toLowerCase().includes(needle)
          })
        }, [list.agents, query, t])

        const existingNames = useMemo(() => new Set(list.agents.map(agent => agent.name)), [list.agents])

        const openNew = () => {
          setStatus({ tone: 'idle', text: '' })
          setFocusName(undefined)
          goView({ kind: 'edit', agent: undefined, originalName: undefined })
        }
        const openEdit = (agent) => {
          setStatus({ tone: 'idle', text: '' })
          setFocusName(agent.name)
          goView({ kind: 'edit', agent, originalName: agent.name })
        }
        const backToList = () => {
          restoreFocus.current = true
          goView({ kind: 'list' })
        }
        const handleSaved = (savedAgent, renamedFrom) => {
          setStatus({ tone: 'ok', text: t('status.saved', { name: savedAgent?.name ?? renamedFrom ?? '' }) })
          restoreFocus.current = true
          setFocusName(savedAgent?.name ?? renamedFrom)
          goView({ kind: 'list' })
          void loadList()
        }
        const handleDeleted = (name) => {
          setStatus({ tone: 'ok', text: t('status.deleted', { name: name ?? '' }) })
          restoreFocus.current = true
          setFocusName(undefined)
          goView({ kind: 'list' })
          void loadList()
        }

        // Return focus to the row that was just edited (or to New) after leaving the editor.
        useEffect(() => {
          if (view.kind !== 'list' || phase !== 'enter' || !restoreFocus.current) return
          if (list.status === 'loading') return
          restoreFocus.current = false
          const frame = requestAnimationFrame(() => {
            const row = focusName !== undefined ? rowEditRefs.current.get(focusName) : undefined
            const element = row ?? newButtonRef.current
            if (element && typeof element.focus === 'function') element.focus()
          })
          return () => cancelAnimationFrame(frame)
        }, [view.kind, phase, focusName, list.status])

        if (view.kind === 'edit') {
          return h(
            'div',
            { className: 'ua-root', ref: rootRef },
            h(Editor, {
              key: `${view.originalName ?? 'new'}-${scope}-${workspacePath}`,
              agent: view.agent,
              originalName: view.originalName,
              scope,
              workspacePath,
              existingNames,
              catalog,
              t,
              retryCatalog: loadCatalog,
              onSaved: handleSaved,
              onDeleted: handleDeleted,
              onCancel: backToList,
              phase,
            }),
          )
        }

        const scopeOptions = [
          { value: 'user', label: t('scope.user') },
          { value: 'workspace', label: t('scope.workspace'), disabled: workspaceItems.length === 0 },
        ]

        const selectedWorkspace = workspaceItems.find(item => samePathString(item.path, workspacePath))

        const toolbar = h(
          'div',
          { className: 'ua-toolbar' },
          h(Segmented, {
            options: scopeOptions,
            value: scope,
            onChange: (value) => {
              setScope(value)
              setStatus({ tone: 'idle', text: '' })
              if (value === 'workspace' && workspacePath === '' && workspaceItems.length > 0) {
                setWorkspacePath(workspaceItems[0].path)
              }
            },
            ariaLabel: t('a11y.scope'),
          }),
          scope === 'workspace'
            ? h(
                'select',
                {
                  className: 'ua-select',
                  style: { width: 'auto', maxWidth: 260 },
                  value: selectedWorkspace?.path ?? '',
                  'aria-label': t('a11y.workspace'),
                  onChange: (event) => setWorkspacePath(event.target.value),
                },
                workspaceItems.length === 0
                  ? h('option', { value: '' }, t('scope.noWorkspace'))
                  : workspaceItems.map(item => h(
                      'option',
                      { key: item.workspaceId ?? item.path, value: item.path },
                      `${item.title ?? item.path} — ${item.path}`,
                    )),
              )
            : null,
          h(
            'div',
            { className: 'ua-search ua-grow' },
            h('input', {
              className: 'ua-input',
              type: 'search',
              value: query,
              placeholder: t('search.placeholder'),
              'aria-label': t('a11y.search'),
              onChange: (event) => setQuery(event.target.value),
            }),
            query.length > 0
              ? h('button', {
                  type: 'button',
                  className: 'ua-search-clear',
                  'aria-label': t('actions.clearSearch'),
                  title: t('actions.clearSearch'),
                  onClick: () => setQuery(''),
                }, '✕')
              : null,
          ),
          h('button', {
            type: 'button',
            className: 'ua-icon-button',
            onClick: () => { void loadList() },
            disabled: list.status === 'loading',
            'data-busy': list.status === 'loading' ? 'true' : undefined,
            'aria-label': t('actions.refresh'),
            title: t('actions.refresh'),
          }, '↻'),
          h('button', {
            type: 'button',
            className: 'ua-button ua-button-primary',
            ref: newButtonRef,
            onClick: openNew,
          }, `+ ${t('actions.new')}`),
        )

        const diagnostics = list.diagnostics.length > 0
          ? h(
              'details',
              { className: 'ua-diag' },
              h(
                'summary',
                null,
                h('span', { 'aria-hidden': 'true' }, '⚠'),
                h('span', null, t('diagnostics.title', { count: list.diagnostics.length })),
              ),
              h(
                'ul',
                { className: 'ua-diag-list' },
                list.diagnostics.map((diagnostic, index) => h(
                  'li',
                  { key: `${diagnostic.file}:${diagnostic.code}:${index}`, className: 'ua-diag-item' },
                  h('span', { className: 'ua-diag-file' }, `${t('diagnostics.file')}: ${diagnostic.file}`),
                  h('span', { className: 'ua-diag-msg' }, diagnostic.message),
                )),
              ),
            )
          : null

        let body
        if (list.status === 'loading') {
          body = h(
            'div',
            { className: 'ua-list', 'aria-busy': 'true', 'aria-label': t('status.loading') },
            h(
              'div',
              { className: 'ua-skeleton' },
              [0, 1, 2].map(index => h(
                'div',
                { key: index, className: 'ua-skeleton-row' },
                h('div', { className: 'ua-skeleton-line', style: { width: '34%' } }),
                h('div', { className: 'ua-skeleton-line', style: { width: '68%' } }),
                h('div', { className: 'ua-skeleton-line', style: { width: '46%' } }),
              )),
            ),
          )
        } else if (list.status === 'error') {
          body = h(
            'div',
            { className: 'ua-card', role: 'alert' },
            h('p', { className: 'ua-error' }, errorText(list.error, t('errors.loadFailed'))),
            h(
              'div',
              null,
              h('button', {
                type: 'button',
                className: 'ua-button ua-button-outline',
                onClick: () => { void loadList() },
              }, t('actions.retry')),
            ),
          )
        } else if (list.agents.length === 0) {
          body = h(
            'div',
            { className: 'ua-card ua-empty' },
            h('span', { className: 'ua-empty-icon' }, h(UseragentsIcon, { size: 28 })),
            h('p', { className: 'ua-empty-title' }, t('list.empty.title')),
            h('p', { className: 'ua-empty-desc' }, t('list.empty.description')),
            h('button', {
              type: 'button',
              className: 'ua-button ua-button-primary',
              onClick: openNew,
            }, t('list.empty.action')),
          )
        } else if (filtered.length === 0) {
          body = h(
            'div',
            { className: 'ua-card ua-empty' },
            h('p', { className: 'ua-empty-desc' }, t('search.noResults')),
          )
        } else {
          body = h(
            'div',
            { className: 'ua-list', role: 'list' },
            filtered.map((agent, index) => h(
              'div',
              {
                key: agent.name,
                className: 'ua-row ua-list-row',
                role: 'listitem',
                style: { '--ua-i': Math.min(index, 8) },
                'data-disabled': agent.enabled !== true ? 'true' : undefined,
                onClick: () => openEdit(agent),
              },
              h(
                'div',
                { className: 'ua-row-main' },
                h(
                  'div',
                  { className: 'ua-row-head' },
                  h('span', { className: 'ua-row-name' }, agent.name),
                  agent.overridesUser
                    ? h('span', { className: 'ua-badge ua-badge-accent' }, t('list.overridesUser'))
                    : null,
                ),
                h(
                  'div',
                  { className: 'ua-badges' },
                  h('span', { className: 'ua-badge' }, agent.context === 'fork' ? t('options.fork') : t('options.fresh')),
                  h('span', { className: 'ua-badge' }, modelSummary(agent, t)),
                  h('span', { className: 'ua-badge' }, toolsSummary(agent, t)),
                ),
                h('p', { className: 'ua-row-desc' }, agent.description),
              ),
              h(
                'div',
                { className: 'ua-row-side' },
                h(
                  'span',
                  { className: 'ua-row-status', onClick: event => event.stopPropagation() },
                  h('span', { className: 'ua-hint' }, agent.enabled ? t('list.enabled') : t('list.disabled')),
                  h(Switch, {
                    checked: agent.enabled === true,
                    disabled: toggling[agent.name] === true,
                    label: t('a11y.toggleAgent', { name: agent.name }),
                    onChange: () => { void handleToggle(agent) },
                  }),
                ),
                h('button', {
                  type: 'button',
                  className: 'ua-button ua-button-outline',
                  'aria-label': t('a11y.editAgent', { name: agent.name }),
                  ref: (element) => {
                    if (element === null) rowEditRefs.current.delete(agent.name)
                    else rowEditRefs.current.set(agent.name, element)
                  },
                  onClick: (event) => {
                    event.stopPropagation()
                    openEdit(agent)
                  },
                }, t('actions.edit')),
              ),
            )),
          )
        }

        const statusBanner = status.text.length > 0
          ? h(
              'div',
              {
                className: 'ua-banner',
                'data-tone': status.tone === 'error' ? 'error' : 'ok',
                role: status.tone === 'error' ? 'alert' : 'status',
              },
              status.text,
            )
          : null

        const disabledCount = list.agents.filter(agent => agent.enabled !== true).length
        const filesPath = scope === 'workspace' && workspacePath.length > 0
          ? `${workspacePath.replace(/[\\/]+$/, '')}/.dsh/agents`
          : '$DSH_HOME/agents'
        const metaRow = h(
          'div',
          { className: 'ua-meta' },
          h('span', { className: 'ua-chip' }, t('header.count', { count: list.agents.length })),
          disabledCount > 0
            ? h('span', { className: 'ua-chip' }, t('header.countDisabled', { count: disabledCount }))
            : null,
          query.trim().length > 0
            ? h('span', { className: 'ua-chip', 'data-tone': 'accent' }, t('search.results', { count: filtered.length }))
            : null,
          h('span', { className: 'ua-path' }, `${t('header.files')}: ${filesPath}`),
        )

        return h(
          'div',
          { className: 'ua-root', ref: rootRef },
          h(
            'div',
            { className: 'ua-view', 'data-phase': phase },
            h(
              'div',
              { className: 'ua-header' },
              h('h2', { className: 'ua-title' }, t('title')),
              h('p', { className: 'ua-subtitle' }, t('subtitle')),
              metaRow,
            ),
            toolbar,
            statusBanner,
            diagnostics,
            body,
          ),
        )
      }
    }

    /* ------------------------------------------------------------------ */
    /* plugin                                                              */
    /* ------------------------------------------------------------------ */

    function registerPage(child, t) {
      const Page = makePage(child, t)
      const section = child.slots.inject('settings.section', () => child.slots.register(
        {
          name: 'settings.section',
          id: 'useragents',
          order: 24,
          label: () => t('nav'),
          locale: NS,
        },
        Page,
      ))
      const icon = child.slots.inject('settings.section.icon', () => child.slots.register(
        { name: 'settings.section.icon', id: 'useragents' },
        UseragentsIcon,
      ))
      return () => {
        icon()
        section()
      }
    }

    async function apply(ctx) {
      const t = ctx.locale.bind(NS)
      ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'useragents: dictionaries')
      ctx.effect(() => installStyles(), 'useragents: styles')

      const unmountRemote = await ctx.remote.$mount(REMOTE_CONTRIBUTION)
      const ui = ctx.inject(
        [REMOTE_SERVICE, 'remote:models', 'slots', 'locale'],
        (child) => registerPage(child, t),
      )
      try {
        await ui
      } catch (error) {
        await ui.dispose()
        await unmountRemote()
        throw error
      }
      return async () => {
        await ui.dispose()
        await unmountRemote()
      }
    }

    const inject = ['slots', 'locale', 'remote']
    const module = { exports: { apply, inject, name: NAME } }
    return module.exports
  },
})
