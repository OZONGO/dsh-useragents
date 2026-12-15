/**
 * Field validation and normalization for user-defined subagents.
 *
 * One validator serves both the Markdown parser and the GUI save path so a
 * hand-written file and a form submission obey the same rules.
 *
 * @module dsh-useragents/agents/schema
 */

/** Valid `name` (unique identifier) pattern: 3-50 lowercase letters, digits, or hyphens, starting with a letter. */
export const AGENT_NAME_PATTERN = /^[a-z][a-z0-9-]{2,49}$/

/** Reserved PTC program entry; never allowed in tool lists. */
export const RESERVED_TOOL = 'run_code'

/** Frontmatter keys owned by this plugin. Everything else is preserved as an unknown key. */
export const KNOWN_FIELDS = Object.freeze([
  'name',
  'description',
  'context',
  'provider',
  'model',
  'reasoningEffort',
  'maxTokens',
  'tools',
  'disallowedTools',
  'delegate',
  'agentsMd',
  'enabled',
  'order',
])

/** Thrown when an agent definition fails validation. Carries structured field errors. */
export class AgentValidationError extends Error {
  /**
   * @param {Array<{field?: string, code: string, message: string}>} errors - validation failures.
   */
  constructor(errors) {
    const list = Array.isArray(errors) ? errors : [{ code: 'invalid-agent', message: String(errors) }]
    super(list.map(entry => entry.message).join('; '))
    this.name = 'AgentValidationError'
    this.code = 'INVALID_AGENT'
    this.errors = list
  }
}

/**
 * Default draft values for a new agent.
 * @returns {object} AgentInput-shaped defaults.
 */
export function defaultAgentInput() {
  return {
    name: '',
    description: '',
    systemPrompt: '',
    context: 'fresh',
    model: 'inherit',
    reasoningEffort: undefined,
    maxTokens: undefined,
    tools: '*',
    disallowedTools: [],
    delegate: true,
    agentsMd: true,
    enabled: true,
    order: 100,
  }
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0
}

/**
 * Validate and normalize one agent definition.
 *
 * Accepts either a parsed frontmatter mapping (with `systemPrompt` carrying
 * the Markdown body) or an `AgentInput` from the settings form.
 *
 * @param {unknown} raw - candidate definition.
 * @param {{ fileNameStem?: string }} [options] - when parsing a file, its stem must equal `name`.
 * @returns {{ ok: true, value: object } | { ok: false, errors: Array<{field: string, code: string, message: string}> }} result.
 */
export function normalizeAgentFields(raw, options = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const errors = []
  const fail = (field, code, message) => {
    errors.push({ field, code, message })
  }

  // 1. name (unique identifier)
  let name
  if (typeof input.name !== 'string') {
    fail('name', 'invalid-name', 'name is required and must be a string')
  } else {
    name = input.name.trim()
    if (!AGENT_NAME_PATTERN.test(name)) {
      fail('name', 'invalid-name', 'name must match ^[a-z][a-z0-9-]{2,49}$')
    } else if (options.fileNameStem !== undefined && name !== options.fileNameStem) {
      fail('name', 'name-mismatch', `name "${name}" must equal the filename stem "${options.fileNameStem}"`)
    }
  }

  // 2. description (routing description)
  const description = typeof input.description === 'string' ? input.description.trim() : ''
  if (description.length === 0) {
    fail('description', 'missing-description', 'description is required and must be non-empty')
  }

  // 3. body / systemPrompt
  const systemPrompt = typeof input.systemPrompt === 'string' ? input.systemPrompt.trim() : ''
  if (systemPrompt.length === 0) {
    fail('systemPrompt', 'missing-body', 'body (system prompt) is required and must be non-empty')
  }

  // 4. context
  let context = input.context
  if (context === undefined || context === null) context = 'fresh'
  if (context !== 'fresh' && context !== 'fork') {
    fail('context', 'invalid-context', 'context must be "fresh" or "fork"')
  }

  // 5. model / provider
  let provider
  if (input.provider !== undefined && input.provider !== null) {
    if (typeof input.provider !== 'string') {
      fail('provider', 'invalid-provider', 'provider must be a string')
    } else {
      const trimmed = input.provider.trim()
      if (trimmed.length > 0) provider = trimmed
    }
  }

  let model = input.model
  if (model === undefined || model === null) {
    model = 'inherit'
  }
  if (typeof model !== 'string') {
    fail('model', 'invalid-model', 'model must be a string')
  } else {
    model = model.trim()
    if (model.length === 0) {
      fail('model', 'invalid-model', 'model must be non-empty or "inherit"')
    } else if (model === 'inherit') {
      if (provider !== undefined) {
        fail('provider', 'provider-forbidden', 'provider must not be set when model is "inherit"')
      }
    } else if (provider === undefined) {
      fail('provider', 'missing-provider', 'provider is required when model is set explicitly')
    }
  }

  // 6. reasoningEffort
  let reasoningEffort
  if (input.reasoningEffort !== undefined && input.reasoningEffort !== null) {
    if (!nonEmptyString(input.reasoningEffort)) {
      fail('reasoningEffort', 'invalid-reasoning-effort', 'reasoningEffort must be a non-empty string')
    } else {
      reasoningEffort = input.reasoningEffort.trim()
    }
  }

  // 7. maxTokens
  let maxTokens
  if (input.maxTokens !== undefined && input.maxTokens !== null) {
    if (typeof input.maxTokens !== 'number' || !Number.isInteger(input.maxTokens) || input.maxTokens <= 0) {
      fail('maxTokens', 'invalid-max-tokens', 'maxTokens must be a positive integer')
    } else {
      maxTokens = input.maxTokens
    }
  }

  // 8. tools (allowlist)
  let tools = input.tools
  if (tools === undefined || tools === null) {
    tools = '*'
  }
  if (tools === '*') {
    tools = '*'
  } else if (typeof tools === 'string') {
    fail('tools', 'invalid-tools', 'tools must be "*" or an array of tool names')
  } else if (!Array.isArray(tools)) {
    fail('tools', 'invalid-tools', 'tools must be "*" or an array of tool names')
  } else {
    const normalized = []
    const seen = new Set()
    let bad = false
    for (const item of tools) {
      if (typeof item !== 'string' || item.trim().length === 0) {
        fail('tools', 'invalid-tools', 'tools entries must be non-empty strings')
        bad = true
        continue
      }
      const tool = item.trim()
      if (tool === RESERVED_TOOL) {
        fail('tools', 'reserved-tool', `tools must not include the reserved tool "${RESERVED_TOOL}"`)
        bad = true
        continue
      }
      if (!seen.has(tool)) {
        seen.add(tool)
        normalized.push(tool)
      }
    }
    if (normalized.includes('*')) {
      if (normalized.length > 1) {
        fail('tools', 'invalid-tools', 'a tools array containing "*" must contain only "*"')
        bad = true
      } else if (!bad) {
        tools = '*'
      }
    } else if (!bad) {
      tools = normalized
    }
  }

  // 9. disallowedTools (denylist)
  let disallowedTools = input.disallowedTools
  if (disallowedTools === undefined || disallowedTools === null) {
    disallowedTools = []
  } else if (!Array.isArray(disallowedTools)) {
    fail('disallowedTools', 'invalid-disallowed-tools', 'disallowedTools must be an array of tool names')
  } else {
    const normalized = []
    const seen = new Set()
    let bad = false
    for (const item of disallowedTools) {
      if (typeof item !== 'string' || item.trim().length === 0) {
        fail('disallowedTools', 'invalid-disallowed-tools', 'disallowedTools entries must be non-empty strings')
        bad = true
        continue
      }
      const tool = item.trim()
      if (tool === RESERVED_TOOL) {
        fail('disallowedTools', 'reserved-tool', `disallowedTools must not include the reserved tool "${RESERVED_TOOL}"`)
        bad = true
        continue
      }
      if (!seen.has(tool)) {
        seen.add(tool)
        normalized.push(tool)
      }
    }
    if (!bad) disallowedTools = normalized
  }

  // 10. delegate
  let delegate = input.delegate
  if (delegate === undefined || delegate === null) delegate = true
  else if (typeof delegate !== 'boolean') {
    fail('delegate', 'invalid-delegate', 'delegate must be a boolean')
  }

  // 11. agentsMd
  let agentsMd = input.agentsMd
  if (agentsMd === undefined || agentsMd === null) agentsMd = true
  else if (typeof agentsMd !== 'boolean') {
    fail('agentsMd', 'invalid-agents-md', 'agentsMd must be a boolean')
  }
  if (context === 'fork' && agentsMd === false) {
    fail('agentsMd', 'fork-requires-agents-md', 'agentsMd must be true when context is "fork"')
  }

  // 12. enabled
  let enabled = input.enabled
  if (enabled === undefined || enabled === null) enabled = true
  else if (typeof enabled !== 'boolean') {
    fail('enabled', 'invalid-enabled', 'enabled must be a boolean')
  }

  // 13. order
  let order = input.order
  if (order === undefined || order === null) order = 100
  else if (typeof order !== 'number' || !Number.isInteger(order)) {
    fail('order', 'invalid-order', 'order must be an integer')
  }

  if (errors.length > 0) return { ok: false, errors }

  const value = {
    name,
    description,
    systemPrompt,
    context,
    model,
    ...(provider !== undefined ? { provider } : {}),
    ...(reasoningEffort !== undefined ? { reasoningEffort } : {}),
    ...(maxTokens !== undefined ? { maxTokens } : {}),
    tools,
    disallowedTools,
    delegate,
    agentsMd,
    enabled,
    order,
  }
  return { ok: true, value }
}

/**
 * Validate and normalize an AgentInput, throwing on failure.
 * @param {unknown} input - candidate definition.
 * @param {{ fileNameStem?: string }} [options] - filename stem check.
 * @returns {object} normalized AgentInput.
 * @throws {AgentValidationError} when validation fails.
 */
export function normalizeAgentInput(input, options = {}) {
  const result = normalizeAgentFields(input, options)
  if (!result.ok) throw new AgentValidationError(result.errors)
  return result.value
}
