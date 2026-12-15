/**
 * Shared Host constants for `dsh-useragents`.
 *
 * `FIELD_DOCS` is the single English source of truth returned by the
 * `list_useragents` tool. The UI keeps its own localized field hints in the
 * client locale dictionaries; both must describe the same semantics.
 *
 * @module dsh-useragents/constants
 */

/** Subagent tools removed from a child when `delegate: false`. */
export const DELEGATION_TOOLS = Object.freeze([
  'subagent',
  'subagent_fork',
  'subagent_user',
  'list_useragents',
  'workflow',
])

/** Reserved PTC program entry; never allowed in `tools` or `disallowedTools`. */
export const RESERVED_TOOL = 'run_code'

/** Field definitions returned to the model by `list_useragents`. */
export const FIELD_DOCS = Object.freeze([
  { field: 'name', meaning: 'Unique identifier; also the Markdown filename stem and the value passed as agent.' },
  { field: 'description', meaning: 'When to delegate to this subagent; shown to the model for routing.' },
  { field: 'body', meaning: 'System prompt/persona for the child; required and non-empty.' },
  { field: 'context', meaning: 'fresh starts with an empty conversation; fork inherits completed turns of the parent.' },
  { field: 'provider', meaning: 'LLM provider id; paired with model; omitted means follow the main conversation.' },
  { field: 'model', meaning: 'LLM model id; paired with provider; inherit or omitted means follow the main conversation.' },
  { field: 'reasoningEffort', meaning: 'Reasoning effort id; optional; when omitted, inherits the parent for an inherited model, or uses the selected model default.' },
  { field: 'maxTokens', meaning: 'Maximum output tokens per model reply; optional; omitted inherits the parent.' },
  { field: 'tools', meaning: 'Tool allowlist; omitted or * inherits all tools; [] grants no tools; a list allows only those tools.' },
  { field: 'disallowedTools', meaning: 'Tool denylist removed after inheritance/allowlist.' },
  { field: 'delegate', meaning: 'Whether this subagent may delegate further; false hides delegation tools and caps depth at the child.' },
  { field: 'agentsMd', meaning: 'Whether AGENTS.md/CLAUDE.md context is injected; always true for fork.' },
  { field: 'enabled', meaning: 'Whether this subagent is available to the model.' },
  { field: 'order', meaning: 'Sort weight; lower comes first in the GUI and listings.' },
])
