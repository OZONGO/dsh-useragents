# dsh-useragents

> Language: [中文](README.md) | English

User-defined subagents for DeepSeek Harness (DSH). Definitions live as Markdown files with YAML frontmatter in `.dsh/agents`; the Settings page edits them through a structured form and writes the Markdown back on save. Two model tools expose discovery (`list_useragents`) and delegation (`subagent_user`).

Built for DSH `0.3.0-rc.2` Desktop (profile `desktop`).

## Installation

Install the plugin directory as a bundle in the current profile:

- In the app: **Plugins → Add plugin**, select this local directory.
- Or with the plugin manager tool: `install_bundle` with `target` set to this directory.

The bundle patch inserts one Host row (`id: useragents`, `name: dsh-useragents`). The Host half registers the tools, child runtime hooks, and the `useragents` Remote; the Client half registers the **Useragents / 子智能体** settings section and its navigation icon.

### Requirements

| Category | Dependency | Version | Purpose |
|---|---|---|---|
| Runtime npm dependency | `yaml` | `^2.6.0` | Parses and serializes YAML frontmatter with comments; brought in by the bundle, and the only runtime dependency. |
| Runtime environment | DSH | `^0.3.0-rc.2` | Target host version, desktop profile `desktop`. |
| Runtime environment | Node.js | `>=24.22.3` | Needed for the development and test scripts; the DSH desktop build ships a compatible runtime. |
| Provided by host (peer) | `@deepseek-ai/cordis` | `~4.2.0` | Cordis plugin framework. |
| Provided by host (peer) | `@deepseek-ai/dsh-home-paths` | `^0.3.0-rc.2` | Resolves `$DSH_HOME` paths. |
| Provided by host (peer) | `@deepseek-ai/dsh-system-prompt` | `^0.3.0-rc.2` | Registers the persona prefix `deployment:persona-prefix`. |
| Provided by host (peer) | `@deepseek-ai/dsh-tools` | `^0.3.0-rc.2` | Tool restrictions via `tools.restrict`. |
| Injected by host (client) | `@deepseek-ai/dsh-client-locale`, `@deepseek-ai/dsh-client-ui-settings`, `@deepseek-ai/dsh-api-remotes` | Host-determined | See `dsh.client.inject` in `package.json`; no separate install needed. |

Peer dependencies and client injections are all supplied by the DSH host. There are no additional `devDependencies`: `pnpm install` pulls only `yaml`, and tests use Node's built-in `node --test`.

## Storage and scopes

| Scope | Directory |
|---|---|
| User | `$DSH_HOME/agents/*.md` (or `*.markdown`) |
| Workspace | `<workspace>/.dsh/agents/*.md` (or `*.markdown`) |

- Only direct child `.md` / `.markdown` files are read (case-insensitive extension); hidden files and subdirectories are ignored.
- User-level definitions load first, then workspace-level definitions. A workspace agent with the same `name` **replaces** the user-level definition entirely (no field merging).
- Reads happen directly from disk on every list/tool call, so saving a form takes effect immediately with no cache or watcher.
- Bad files are never silently ignored: they produce diagnostics shown in the Settings page.
- Duplicate `name` values inside one scope exclude every related file and emit diagnostics.

### Markdown format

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

- The first line must be `---`; the next `---` line ends the frontmatter. The remaining body is trimmed and must be non-empty.
- UTF-8, LF line endings. A BOM and CRLF input are tolerated on read.
- `name` must equal the filename stem (without `.md` / `.markdown`); a mismatch is a diagnostic and the file is not loaded.
- Unknown frontmatter keys are preserved when the form saves. YAML comments are preserved on a best-effort basis through the `yaml` Document API.

## Fields

| Field | Type / default | Meaning |
|---|---|---|
| `name` | string, required | Unique identifier; also the filename stem and the value passed as `agent` to `subagent_user`. Must match `^[a-z][a-z0-9-]{2,49}$`. |
| `description` | string, required | Routing description shown to the model and as the GUI list summary. |
| body (Markdown) | string, required | System prompt / persona injected into the child. |
| `context` | `'fresh' \| 'fork'`, default `fresh` | `fresh` uses the `spawn` provider (empty conversation); `fork` uses the `fork` provider (inherits the parent's completed turns). |
| `provider` | string, optional | LLM provider id; paired with `model`; omitted means follow the main conversation. |
| `model` | string, optional | LLM model id; `inherit` or omitted means follow the main conversation. Explicit models require `provider`. |
| `reasoningEffort` | string, optional | Reasoning effort id. When omitted: an inherited model inherits the parent; an explicit model uses the selected model's default. |
| `maxTokens` | positive integer, optional | Output token limit per model reply; omitted inherits the parent. |
| `tools` | `'*' \| string[]`, default `'*'` | Tool allowlist. `*` inherits all tools; `[]` grants none; an array allows only those tools. `run_code` is reserved and rejected. |
| `disallowedTools` | `string[]`, default `[]` | Tool denylist applied after inheritance/allowlist. `run_code` is rejected; unknown tool names are accepted. |
| `delegate` | boolean, default `true` | When `false`, removes `subagent`, `subagent_fork`, `subagent_user`, `list_useragents`, and `workflow` from the child and caps `maxDepth` at the child's own depth. |
| `agentsMd` | boolean, default `true` | Whether AGENTS.md / CLAUDE.md context is injected. `context: fork` requires `agentsMd: true`; `fresh` + `false` filters `agent-instructions` messages out of the child's pre-step messages. |
| `enabled` | boolean, default `true` | Disabled agents remain visible in Settings but are unavailable to the model. |
| `order` | integer, default `100` | Sort weight; lower comes first (ties by `name`). |

## Model tools

### `list_useragents`

No parameters. Resolves the caller's workspace, reads the effective user + workspace definitions, keeps only `enabled: true` agents, and sorts by `order` then `name`.

Returns `{ fieldDocs, agents }` where each agent carries its `scope` (`user` / `workspace`) and normalized effective YAML frontmatter (defaults filled, `model: inherit` or explicit, `tools: '*'` or an array, no body). The rendered text lists the English field definitions followed by each agent's frontmatter.

### `subagent_user`

Parameters:

- `agent` — name of an enabled user-defined subagent.
- `description` — short task description used in the child label.
- `prompt` — complete self-contained task.
- `name` — optional model-facing child name (same rules as the built-in `subagent` tool).

Execution:

1. Resolve the caller's workspace and find the enabled definition; an unknown or disabled name fails with the list of available names.
2. `provider = context === 'fork' ? 'fork' : 'spawn'`.
3. Build `agentOptions`:
   - explicit model: `{ provider, model, reasoningEffort?, maxTokens? }`;
   - follow main conversation: only configured `reasoningEffort` / `maxTokens` (omitted when neither is set).
4. Compute `maxDepth` from `ctx.subagents.resolveMaxDepth()`; `delegate: false` tightens it to the child's current depth. The resolved cap is always passed to `startActivation` so the Host setting is never bypassed.
5. Reserve a `childId`, persist the child mapping to `$DSH_HOME/state/dsh-useragents/children.json` (atomic write), then call `ctx.subagents.startActivation({ provider, childId, label, name?, prompt, parent, signal, delivery: 'parent', agentOptions?, maxDepth? })`. A startup failure removes the mapping and rethrows.
6. Returns `{ kind: 'activation', name }`, rendered as `started subagent <name>`.

The model cannot override `provider` / `model` / `reasoningEffort` at call time.

### Child runtime (`agent/created`)

When a child matches the persisted mapping, its definition is applied to `agent.ctx`:

- **Persona**: registers `deployment:persona-prefix` at the deployment persona order with the body text.
- **Tool allowlist**: `tools.restrict({ allow })` when `tools` is an array (including `[]`).
- **Tool denylist / delegate**: `tools.restrict({ deny })` for `disallowedTools` plus delegation tools when `delegate: false`.
- **AGENTS.md suppression**: when `agentsMd: false`, a prepended `agent/pre-step` waterfall listener filters out messages whose `source.kind === 'agent-instructions'`.
- Because the mapping is persisted, cold-resuming a child with `send_message` re-applies the definition when `agent/created` fires again.

## Settings page

Settings → **Useragents / 子智能体** (`settings.section` id `useragents`, order `24`, with `settings.section.icon`).

- **List view**: scope switch (`User` / `Workspace`), workspace selector (registered workspaces; disabled when none exist), search across name/description/model/tools/scope, refresh, New. Rows show context, model, tool summary, `Overrides user` badge, description, enabled switch (`setEnabled`), and Edit. Diagnostics appear in a collapsible warning card. Loading uses skeleton rows; empty and error states are handled.
- **List view details**: the header shows count chips (`N subagents`, `N disabled`, result count while searching) and the files path for the active scope; the search box has a clear button; rows stagger in, clamp the description to two lines and dim when disabled; the empty state uses the section icon. Leaving the editor returns focus to the row that was just edited (or to New after a delete).
- **Edit view**: Identity, Context & model, Capabilities, Lifecycle cards plus a read-only collapsible Markdown preview (debounced 250ms via the `preview` Remote) with a Copy Markdown button. Validation errors are shown inline and linked with `aria-describedby` / `aria-invalid`. Changed fields get a dot next to their label and an “Unsaved changes” chip in the header; the name field previews the file name it will write; the selected model shows its catalog description. Save/Cancel/Delete live in a sticky action dock. Opening the editor focuses the name input (new) or the title (edit).
- **Fork lock**: choosing `context: fork` forces `agentsMd` on and disables its switch; switching back to `fresh` unlocks it and keeps the current value.
- **Tools editor**: `All tools`, `Selected tools`, `All except`, with a checkbox grid of known tools (dangerous tools marked), optional “Also exclude” in selected mode, and custom tool name input.
- **Actions**: Save (spinner, brief ✓ then back to list), Cancel (inline discard confirmation when dirty), Delete (inline confirmation with focus on the confirm button; Escape cancels). Escape in the editor returns to the list when clean, or shows the discard confirmation when dirty.
- **Keyboard**: `Ctrl`/`Cmd`+`S` saves from anywhere in the editor; Escape backs out of confirmations first, then out of the editor.
- **Model catalog**: loaded live from `ctx.remote.models.catalog()`. On failure the page shows the error and a Retry button, and manual provider/model inputs remain available; `Follow main conversation` stays usable.
- **i18n**: all visible text uses the `useragents` locale namespace with `en` and `zh` dictionaries.
- **Theme and motion**: colors come from `--dsw-alias-*` theme tokens with fallbacks; durations are 120–200ms with `cubic-bezier(0.2, 0.8, 0.2, 1)`; `prefers-reduced-motion: reduce` collapses animations/transitions to 0.01ms.

The Client half is a single self-contained `window.__ModuleLoader__.load({ id: 'dsh-useragents', factory })` file (the DSH client module format has no build step here), organized internally into i18n, constants, Remote descriptors, styles, components, and plugin entry sections.

## Host Remote

Namespace `useragents` (hand-written Typert descriptors, one `input` parameter per method):

| Method | Input | Result |
|---|---|---|
| `list` | `{ scope, workspacePath? }` | `{ agents, diagnostics }` |
| `save` | `{ scope, workspacePath?, originalName?, agent }` | `{ agent, renamedFrom? }` |
| `delete` | `{ scope, workspacePath?, name }` | `{ deleted: true }` |
| `setEnabled` | `{ scope, workspacePath?, name, enabled }` | `{ agent }` |
| `preview` | `{ agent, originalName?, scope?, workspacePath? }` | `{ raw }` |

- Workspace requests must name a registered workspace when `workspaceRegistry` is available (case-insensitive path comparison on Windows); otherwise the path must be an existing absolute directory.
- `save` preserves unknown frontmatter keys, validates the generated Markdown with the same parser before writing, writes atomically (temp file + rename, with Windows-safe replace/rollback), and renames the file when `name` changes (refusing to overwrite an existing target).
- `setEnabled` edits only the `enabled` field in the existing YAML document instead of rewriting the whole form.
- `preview` uses the same serializer as `save` and never writes to disk.

## Development

```powershell
pnpm install
node --test test/*.test.js
```

Unit tests cover frontmatter splitting and round-trips, unknown-field/comment preservation, model modes, validation rules, scope merging and override, diagnostics, sorting, workspace path helpers, and the Remote service (`test/remote.test.js`: save/list/setEnabled/preview/rename/delete, workspace validation and overrides, fork lock, model fields).
