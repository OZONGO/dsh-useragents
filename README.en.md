# dsh-useragents

> [中文](README.md) | English

**User-defined subagents for DeepSeek Harness: define them in Markdown, edit them in Settings, delegate to them from chat.**

[![npm version](https://img.shields.io/npm/v/dsh-useragents.svg)](https://www.npmjs.com/package/dsh-useragents)
[![DSH](https://img.shields.io/badge/DSH-%5E0.4.0--rc.1-4d6bfe.svg)](https://github.com/deepseek-ai/deepseek-harness)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

User-defined subagents for DeepSeek Harness (DSH). Definitions live as Markdown files with YAML frontmatter in `.dsh/agents`; the Settings page edits them through a structured form and writes the Markdown back on save. Two model tools provide discovery (`list_useragents`) and delegation (`subagent_user`).

## Installation

The bundle patch inserts one Host record (`id: useragents`, `name: dsh-useragents`). The Host side registers the tools, subagent runtime hooks, and the `useragents` Remote; the Client side registers the **Useragents** settings section and its navigation icon.

### Requirements

| Item | Requirement |
|---|---|
| DeepSeek Harness | `^0.4.0-rc.1` (`engines.dsh`) — the 0.4 series; DSH 0.3.x and earlier are not supported. |
| Environment | Desktop or Web profile (requires the host plane and the `settings.section` slot). |

### dsh-market Plugin Market (recommended)

If the dsh-market plugin is installed, search for **dsh-useragents** on the **Plugin Market** page to install it.

### DSH Desktop

1. Open the **Plugins** page.
2. Choose **Add plugin** and install `dsh-useragents`; when installing from a local source checkout, select this plugin directory.
3. Enable the bundle. Reopen the window or restart DSH if DSH prompts you.

### Command Line (Web / custom profiles)

Install:

```bash
dsh plugin --profile <profile> add dsh-useragents
```

Update:

```bash
dsh plugin --profile <profile> update dsh-useragents
```

When installing from a local source checkout, replace the package name with the absolute path to the plugin directory (it will be linked as a `link:` dependency):

```bash
dsh plugin --profile <profile> add "D:\path\to\dsh-useragents"
```

Replace `<profile>` with the target profile name (usually `web`).

**DSH Desktop's `desktop` profile is managed by the Electron app itself**: install it from the Plugins page in the desktop app (or from dsh-market); the `dsh` command refuses to manage the `desktop` profile.

### Verify Loading

- The **Plugins** page shows the `dsh-useragents` bundle and its plugin entry;
- **Settings → Useragents** shows the settings section;
- In a new session, the model can call `list_useragents` and `subagent_user`.

### Dependency Details

| Category | Dependency | Version | Purpose |
|---|---|---|---|
| Runtime npm dependency | `yaml` | `^2.6.0` | Parses and serializes YAML frontmatter with comments; brought in when the bundle is installed, and the only runtime dependency. |
| Provided by host (peer) | `@deepseek-ai/cordis` | `~4.3.0` | Cordis plugin framework. |
| Provided by host (peer) | `@deepseek-ai/dsh-home-paths` | `^0.4.0-rc.1` | Resolves `$DSH_HOME` paths. |
| Provided by host (peer) | `@deepseek-ai/dsh-system-prompt` | `^0.4.0-rc.1` | Registers the persona prefix `deployment:persona-prefix`. |
| Provided by host (peer) | `@deepseek-ai/dsh-tools` | `^0.4.0-rc.1` | Tool restrictions via `tools.restrict`. |
| Injected by host (client) | `@deepseek-ai/dsh-client-locale`, `@deepseek-ai/dsh-client-ui-settings`, `@deepseek-ai/dsh-api-remotes` | Determined by host | See `dsh.client.inject` in `package.json`; no separate installation required. |

Peer dependencies and client injections are all supplied by the DSH host. There are no additional `devDependencies`; `pnpm install` pulls only `yaml`, and tests use Node's built-in `node --test`.

## Storage and Scopes

| Scope | Directory |
|---|---|
| User | `$DSH_HOME/agents/*.md` (or `*.markdown`) |
| Workspace | `<workspace>/.dsh/agents/*.md` (or `*.markdown`) |

- Only direct child `.md` / `.markdown` files are read (extension is case-insensitive); hidden files and subdirectories are ignored.
- User-level definitions load first, then workspace-level definitions. A workspace subagent with the same `name` **replaces** the user-level definition entirely (no field merging).
- Every list/tool call reads directly from disk, so saving a form takes effect immediately with no cache or file watcher.
- Bad files are never silently ignored: they produce diagnostics shown in the Settings page.
- Duplicate `name` values within one scope exclude all related files and emit diagnostics.

### Markdown Format

```markdown
---
name: reviewer
description: Review code changes and flag correctness, edge-case, and maintainability issues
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
You are a rigorous code reviewer.
...
```

- The first line must be `---`; the next `---` line ends the frontmatter. The remaining body is trimmed and must be non-empty.
- UTF-8 with LF line endings. A BOM and CRLF input are tolerated on read.
- `name` must equal the filename stem (without `.md` / `.markdown`); a mismatch produces a diagnostic and the file is not loaded.
- Unknown frontmatter keys are preserved when the form saves. YAML comments are preserved on a best-effort basis through the `yaml` Document API.

## Fields

| Field | Type / default | Meaning |
|---|---|---|
| `name` | string, required | Unique identifier; also the filename stem and the value passed as `agent` to `subagent_user`. Must match `^[a-z][a-z0-9-]{2,49}$`. |
| `description` | string, required | Routing description shown to the model and used as the GUI list summary. |
| body (Markdown) | string, required | System prompt / persona injected into the child subagent. |
| `context` | `'fresh' \| 'fork'`, default `fresh` | `fresh` uses the `spawn` provider (empty conversation); `fork` uses the `fork` provider (inherits the parent's completed turns). |
| `provider` | string, optional | LLM provider id; paired with `model`; omitted means follow the main conversation. |
| `model` | string, optional | LLM model id; `inherit` or omitted means follow the main conversation. An explicit model requires `provider`. |
| `reasoningEffort` | string, optional | Reasoning effort id. When omitted: an inherited model follows the parent's level; an explicit model uses the selected model's default. |
| `maxTokens` | positive integer, optional | Output token limit per model reply; omitted inherits the parent. |
| `tools` | `'*' \| string[]`, default `'*'` | Tool allowlist. `*` inherits all tools; `[]` grants none; an array allows only the listed tools. `run_code` is reserved and rejected. |
| `disallowedTools` | `string[]`, default `[]` | Tool denylist applied after inheritance/allowlist. `run_code` is rejected; unknown tool names are accepted. |
| `delegate` | boolean, default `true` | When `false`, removes `subagent`, `subagent_fork`, `subagent_user`, and `list_useragents` from the child and caps `maxDepth` at the child's own depth. |
| `agentsMd` | boolean, default `true` | Whether AGENTS.md / CLAUDE.md context is injected. `context: fork` requires `agentsMd: true`; `fresh` + `false` filters `agent-instructions` messages out of the child's pre-step messages. |
| `enabled` | boolean, default `true` | Disabled subagents remain visible in Settings but cannot be called by the model. |
| `order` | integer, default `100` | Sort weight; lower comes first (ties are sorted by `name`). |

## Model Tools

### `list_useragents`

No parameters. Resolves the caller's workspace, reads the effective user + workspace definitions, keeps only `enabled: true` subagents, and sorts by `order` then `name`.

Returns `{ fieldDocs, agents }`, where each subagent carries its `scope` (`user` / `workspace`) and normalized effective YAML frontmatter (defaults filled, `model: inherit` or an explicit value, `tools: '*'` or an array, without the body). The rendered text lists the English field definitions first, followed by each subagent's frontmatter.

### `subagent_user`

Parameters:

- `agent` — the name of an enabled user-defined subagent.
- `description` — short task description used as the child's label.
- `prompt` — complete, self-contained task description.
- `name` — optional model-facing child name (same rules as the built-in `subagent` tool).

Execution flow:

1. Resolve the caller's workspace and find the enabled definition; an unknown or disabled name fails and returns the list of available names.
2. `provider = context === 'fork' ? 'fork' : 'spawn'`.
3. Build `agentOptions`:
   - explicit model: `{ provider, model, reasoningEffort?, maxTokens? }`;
   - follow main conversation: only configured `reasoningEffort` / `maxTokens` (omitted when neither is set).
4. Compute `maxDepth` via `ctx.subagents.resolveMaxDepth()`; `delegate: false` tightens it to the child's current depth. The resolved cap is always passed to `startActivation`, so the Host setting is never bypassed.
5. Reserve a `childId`, persist the child mapping to `$DSH_HOME/state/dsh-useragents/children.json` (atomic write), then call `ctx.subagents.startActivation({ provider, childId, label, name?, prompt, parent, signal, delivery: 'parent', agentOptions?, maxDepth? })`. If startup fails, remove the mapping and re-throw the error.
6. Returns `{ kind: 'activation', name }`, rendered as `started subagent <name>`.

The model cannot override `provider` / `model` / `reasoningEffort` at call time.

### Child Runtime (`agent/created`)

When a child matches the persisted mapping, its definition is applied to `agent.ctx`:

- **Persona**: registers the body text as `deployment:persona-prefix` at the deployment persona order.
- **Tool allowlist**: calls `tools.restrict({ allow })` when `tools` is an array (including `[]`).
- **Tool denylist / delegation**: calls `tools.restrict({ deny })` for `disallowedTools`, plus delegation tools when `delegate: false`.
- **AGENTS.md suppression**: when `agentsMd: false`, a prepended `agent/pre-step` waterfall listener filters out messages with `source.kind === 'agent-instructions'`.
- Because the mapping is persisted, cold-resuming a child with `send_message` triggers `agent/created` again and re-applies the definition.

## Settings Page

Settings → **Useragents** (`settings.section` id `useragents`, order `24`, with `settings.section.icon`).

- **List view**: scope switch (`User` / `Workspace`), workspace selector (registered workspaces; disabled when none exist), search by name/description/model/tools/scope, refresh, New. Rows show context, model, tool summary, `Overrides user` (overrides user-level) badge, description, enabled toggle (`setEnabled`), and Edit button. Diagnostics appear in a collapsible warning card. Skeleton rows are shown while loading; empty and error states are handled.
- **List view details**: the header shows count pills (`N subagents`, `N disabled`, result count while searching) and the file path for the current scope; the search box has a clear button; rows stagger in, descriptions are clamped to two lines, and disabled rows are dimmed; the empty state uses the section icon. After leaving the editor, focus returns to the row that was just edited (or to the New button after a deletion).
- **Edit view**: Identity, Context & model, Capabilities, and Lifecycle cards, plus a read-only collapsible Markdown preview (debounced 250ms via the `preview` Remote) with a **Copy Markdown** button. Validation errors are shown inline and linked via `aria-describedby` / `aria-invalid`. Changed fields get a dot next to their label and an `Unsaved changes` pill in the header; the name field previews the file name that will be written; the selected model shows its catalog description. Save/Cancel/Delete sit in a sticky action dock. Opening the editor focuses the name input for New or the title for Edit.
- **Fork lock**: choosing `context: fork` forces `agentsMd` on and disables its toggle; switching back to `fresh` unlocks it and preserves the current value.
- **Tools editor**: `All tools`, `Selected tools`, `All except`, with a checkbox grid of known tools (dangerous tools marked), an optional "Also exclude" option in selected mode, and a custom tool name input.
- **Actions**: Save (spinner, brief ✓ then back to the list), Cancel (inline discard confirmation when there are unsaved changes), Delete (inline confirmation with focus on the confirm button; Escape cancels). Escape in the editor returns to the list when clean, or shows the discard confirmation when dirty.
- **Keyboard**: `Ctrl`/`Cmd`+`S` saves from anywhere in the editor; Escape backs out of confirmations first, then out of the editor.
- **Model catalog**: loaded live from `ctx.remote.models.catalog()`. If loading fails, the page shows the error and a Retry button, while manual provider/model inputs remain available; `Follow main conversation` stays usable.
- **i18n**: all visible text uses the `useragents` locale namespace, with `en` and `zh` dictionaries.
- **Theme and motion**: colors come from `--dsw-alias-*` theme tokens with fallbacks; durations are 120–200ms with `cubic-bezier(0.2, 0.8, 0.2, 1)`; `prefers-reduced-motion: reduce` collapses animations/transitions to 0.01ms.

The Client side is a single self-contained `window.__ModuleLoader__.load({ id: 'dsh-useragents', factory })` file (no build step is needed for DSH's client module format here), organized internally into sections for i18n, constants, Remote descriptors, styles, components, and the plugin entry.

## Host Remote

Namespace `useragents` (hand-written Typert descriptors, one `input` parameter per method):

| Method | Input | Result |
|---|---|---|
| `list` | `{ scope, workspacePath? }` | `{ agents, diagnostics }` |
| `save` | `{ scope, workspacePath?, originalName?, agent }` | `{ agent, renamedFrom? }` |
| `delete` | `{ scope, workspacePath?, name }` | `{ deleted: true }` |
| `setEnabled` | `{ scope, workspacePath?, name, enabled }` | `{ agent }` |
| `preview` | `{ agent, originalName?, scope?, workspacePath? }` | `{ raw }` |

- When `workspaceRegistry` is available, workspace requests must specify a registered workspace (path comparison is case-insensitive on Windows): workspace directories resolve through DSH 0.4's `workspaceRegistry.environments.mainDirectory(workspace.defaultEnvironmentId)`, with the legacy `Workspace.path` only as a fallback; otherwise the path must be an existing absolute directory.
- `save` preserves unknown frontmatter keys, validates the generated Markdown with the same parser before writing, writes atomically (temp file + rename, with safe replace/rollback on Windows), and renames the file when `name` changes (refusing to overwrite an existing target).
- `setEnabled` modifies only the `enabled` field in the existing YAML document instead of rewriting the entire form.
- `preview` uses the same serializer as `save` and never writes to disk.

## Development

```powershell
pnpm install
node --test test/*.test.js
```

Unit tests cover frontmatter splitting and round-trips, unknown-field/comment preservation, model modes, validation rules, scope merging and override, diagnostics, sorting, workspace path helpers, and the Remote service (`test/remote.test.js`: save/list/setEnabled/preview/rename/delete, workspace validation and overrides, fork lock, model fields).

