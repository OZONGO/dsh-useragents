/**
 * Host Remote service for the Useragents settings page.
 *
 * Uses the hand-written Typert descriptor form: provide a plain service under
 * the `useragents` namespace, register descriptors under the package face, and
 * let the client gateway project `ctx.remote.useragents.<method>()`.
 *
 * @module dsh-useragents/remote
 */

import fs from 'node:fs/promises'
import fsSync from 'node:fs'
import path from 'node:path'
import {
  AgentValidationError,
  AGENT_NAME_PATTERN,
  normalizeAgentInput,
} from './agents/schema.js'
import {
  parseMarkdownAgent,
  serializeAgent,
  setEnabledInMarkdown,
  splitFrontmatter,
} from './agents/markdown.js'
import { readAgents, sortAgents } from './agents/registry.js'
import { samePath, workspaceAgentsDir, workspaceDirectory } from './agents/workspace.js'
import { atomicWriteFile } from './agents/fsutil.js'

/** Namespace shared by the host service and the client proxy. */
export const REMOTE_NAMESPACE = 'useragents'

const REMOTE_PACKAGE = 'dsh-useragents'

/**
 * Build one strict codec descriptor.
 * @param {string} name - codec identity used in error messages.
 * @param {(value: unknown) => unknown} parse - value parser.
 * @returns {object} codec descriptor.
 */
const codec = (name, parse) => ({
  mode: 'strict',
  typeSymbol: `${REMOTE_PACKAGE}#${name}`,
  create: () => ({ parse }),
})

/** Result codec: the host returns a plain JSON value. */
const jsonResult = codec('Result', value => value)

/** Single-input codec: every method takes one plain object. */
const inputCodec = codec('Input', (value) => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('useragents input must be an object')
  }
  return value
})

/**
 * Build one remote method descriptor with a single `input` parameter.
 * @param {string} method - method name.
 * @returns {object} descriptor.
 */
function descriptor(method) {
  return {
    id: `${REMOTE_PACKAGE}#${REMOTE_NAMESPACE}/${method}`,
    service: REMOTE_NAMESPACE,
    namespace: REMOTE_NAMESPACE,
    method,
    invocation: { kind: 'direct' },
    result: jsonResult,
    parameters: [{ name: 'input', wire: 'input', source: 'json', codec: inputCodec }],
  }
}

/** Invocation descriptors registered for this package face. */
export const REMOTE_DESCRIPTORS = Object.freeze(
  ['list', 'save', 'delete', 'setEnabled', 'preview'].map(descriptor),
)

function toAgentInput(agent) {
  return {
    name: agent.name,
    description: agent.description,
    systemPrompt: agent.systemPrompt,
    context: agent.context,
    ...(agent.provider !== undefined ? { provider: agent.provider } : {}),
    model: agent.model,
    ...(agent.reasoningEffort !== undefined ? { reasoningEffort: agent.reasoningEffort } : {}),
    ...(agent.maxTokens !== undefined ? { maxTokens: agent.maxTokens } : {}),
    tools: agent.tools,
    disallowedTools: Array.isArray(agent.disallowedTools) ? [...agent.disallowedTools] : [],
    delegate: agent.delegate,
    agentsMd: agent.agentsMd,
    enabled: agent.enabled,
    order: agent.order,
  }
}

function toAgentView(agent) {
  return {
    ...toAgentInput(agent),
    scope: agent.scope,
    path: agent.path,
    raw: agent.raw,
    ...(agent.overridesUser === true ? { overridesUser: true } : {}),
  }
}

function findAgentFile(directory, name) {
  if (typeof name !== 'string' || !AGENT_NAME_PATTERN.test(name)) return undefined
  for (const extension of ['.md', '.markdown']) {
    const candidate = path.join(directory, `${name}${extension}`)
    try {
      if (fsSync.statSync(candidate).isFile()) return candidate
    } catch {
      /* try the next extension */
    }
  }
  return undefined
}

function errorMessage(error) {
  if (error instanceof AgentValidationError) return error.message
  return error?.message ?? String(error)
}

/**
 * Service exposed to the client half as `ctx.remote.useragents`.
 */
export class UseragentsService {
  /** Typert remote identity consumed by the host gateway. */
  typertRemote = Object.freeze({
    service: this,
    serviceKey: REMOTE_NAMESPACE,
    namespace: REMOTE_NAMESPACE,
  })

  /**
   * @param {object} scope - context that owns `typert` and host services.
   * @param {{ userAgentsDir: string }} options - user-level agents directory.
   */
  constructor(scope, options) {
    this.scope = scope
    this.userAgentsDir = options.userAgentsDir
  }

  /**
   * Validate and canonicalize a workspace path.
   * With a workspace registry available, the path must match the main
   * directory of a registered workspace; otherwise it must be an existing
   * absolute directory.
   * @param {unknown} workspacePath - candidate workspace root.
   * @returns {string} canonical workspace root.
   */
  resolveWorkspace(workspacePath) {
    if (typeof workspacePath !== 'string' || workspacePath.trim().length === 0) {
      throw new Error('workspacePath is required for the workspace scope')
    }
    const registry = this.scope.get?.('workspaceRegistry')
    if (registry && typeof registry.list === 'function') {
      for (const workspace of registry.list()) {
        const directory = workspaceDirectory(registry, workspace)
        if (directory !== undefined && samePath(directory, workspacePath)) {
          return path.resolve(directory)
        }
      }
      throw new Error(`workspacePath "${workspacePath}" is not a registered workspace`)
    }
    if (!path.isAbsolute(workspacePath)) {
      throw new Error('workspacePath must be an absolute path')
    }
    const resolved = path.resolve(workspacePath)
    let stat
    try {
      stat = fsSync.statSync(resolved)
    } catch {
      throw new Error(`workspacePath "${workspacePath}" does not exist`)
    }
    if (!stat.isDirectory()) {
      throw new Error(`workspacePath "${workspacePath}" is not a directory`)
    }
    return resolved
  }

  /**
   * Resolve the directory for a scope request.
   * @param {unknown} scope - `user` or `workspace`.
   * @param {unknown} workspacePath - workspace root for workspace scope.
   * @returns {{ dir: string, workspacePath: string | undefined }} directory and canonical workspace path.
   */
  scopeDirectory(scope, workspacePath) {
    if (scope === 'user') return { dir: this.userAgentsDir, workspacePath: undefined }
    if (scope === 'workspace') {
      const resolved = this.resolveWorkspace(workspacePath)
      return { dir: workspaceAgentsDir(resolved), workspacePath: resolved }
    }
    throw new Error(`invalid scope "${String(scope)}"; expected "user" or "workspace"`)
  }

  /**
   * List the agents of one scope, including disabled ones.
   * @param {{scope: 'user' | 'workspace', workspacePath?: string}} input - request.
   * @returns {Promise<{agents: object[], diagnostics: object[]}>} agents and diagnostics.
   */
  async list(input) {
    const { scope, workspacePath } = input ?? {}
    const { dir } = this.scopeDirectory(scope, workspacePath)
    const result = readAgents(dir, scope)
    let agents = sortAgents(result.agents)
    if (scope === 'workspace') {
      const userNames = new Set(readAgents(this.userAgentsDir, 'user').agents.map(agent => agent.name))
      agents = agents.map(agent => (userNames.has(agent.name) ? { ...agent, overridesUser: true } : agent))
    }
    return { agents: agents.map(toAgentView), diagnostics: result.diagnostics }
  }

  /**
   * Create or update one agent file.
   * @param {{scope: 'user' | 'workspace', workspacePath?: string, originalName?: string, agent: object}} input - request.
   * @returns {Promise<{agent: object, renamedFrom?: string}>} saved view.
   */
  async save(input) {
    const { scope, workspacePath, originalName, agent } = input ?? {}
    const { dir } = this.scopeDirectory(scope, workspacePath)
    const normalized = normalizeAgentInput(agent, { fileNameStem: agent?.name })
    const name = normalized.name

    let existingPath
    const editing = typeof originalName === 'string' && originalName.length > 0
    if (editing) {
      existingPath = findAgentFile(dir, originalName)
      if (existingPath === undefined) {
        throw new Error(`subagent "${originalName}" does not exist`)
      }
    } else if (findAgentFile(dir, name) !== undefined) {
      throw new Error(`subagent "${name}" already exists`)
    }

    let existingFrontmatter
    if (existingPath !== undefined) {
      const text = await fs.readFile(existingPath, 'utf8')
      const split = splitFrontmatter(text)
      if (!split.ok) {
        throw new Error(`cannot edit ${existingPath}: ${split.message}`)
      }
      existingFrontmatter = split.frontmatter
    }

    const renaming = editing && originalName !== name
    let targetPath
    if (renaming) {
      targetPath = path.join(dir, `${name}.md`)
      if (findAgentFile(dir, name) !== undefined) {
        throw new Error(`subagent "${name}" already exists`)
      }
    } else {
      targetPath = existingPath ?? path.join(dir, `${name}.md`)
    }

    const serialized = serializeAgent(normalized, {
      existingFrontmatter,
      scope,
      path: targetPath,
    })

    if (renaming) {
      await atomicWriteFile(targetPath, serialized.raw)
      try {
        await fs.unlink(existingPath)
      } catch (error) {
        await fs.unlink(targetPath).catch(() => {})
        throw new Error(`failed to remove old file ${existingPath}: ${errorMessage(error)}`)
      }
    } else {
      await atomicWriteFile(targetPath, serialized.raw)
    }

    let saved = { ...serialized.agent, scope, path: targetPath, raw: serialized.raw }
    if (scope === 'workspace') {
      const userNames = new Set(readAgents(this.userAgentsDir, 'user').agents.map(item => item.name))
      if (userNames.has(name)) saved = { ...saved, overridesUser: true }
    }
    return {
      agent: toAgentView(saved),
      ...(renaming ? { renamedFrom: originalName } : {}),
    }
  }

  /**
   * Delete one agent file. Idempotent when the file is absent.
   * @param {{scope: 'user' | 'workspace', workspacePath?: string, name: string}} input - request.
   * @returns {Promise<{deleted: true}>} acknowledgement.
   */
  async delete(input) {
    const { scope, workspacePath, name } = input ?? {}
    const { dir } = this.scopeDirectory(scope, workspacePath)
    if (typeof name !== 'string' || !AGENT_NAME_PATTERN.test(name)) {
      throw new Error('invalid agent name')
    }
    const file = findAgentFile(dir, name)
    if (file !== undefined) await fs.unlink(file)
    return { deleted: true }
  }

  /**
   * Change only the `enabled` field of an existing agent file.
   * @param {{scope: 'user' | 'workspace', workspacePath?: string, name: string, enabled: boolean}} input - request.
   * @returns {Promise<{agent: object}>} updated view.
   */
  async setEnabled(input) {
    const { scope, workspacePath, name, enabled } = input ?? {}
    const { dir } = this.scopeDirectory(scope, workspacePath)
    if (typeof enabled !== 'boolean') throw new Error('enabled must be a boolean')
    if (typeof name !== 'string' || !AGENT_NAME_PATTERN.test(name)) {
      throw new Error('invalid agent name')
    }
    const file = findAgentFile(dir, name)
    if (file === undefined) throw new Error(`subagent "${name}" does not exist`)

    const text = await fs.readFile(file, 'utf8')
    const next = setEnabledInMarkdown(text, enabled)
    const parsed = parseMarkdownAgent(next, {
      fileName: path.basename(file),
      scope,
      path: file,
      raw: next,
    })
    if (parsed.agent === undefined) {
      throw new Error(parsed.diagnostics.map(diagnostic => diagnostic.message).join('; '))
    }
    await atomicWriteFile(file, next)

    let agent = parsed.agent
    if (scope === 'workspace') {
      const userNames = new Set(readAgents(this.userAgentsDir, 'user').agents.map(item => item.name))
      if (userNames.has(name)) agent = { ...agent, overridesUser: true }
    }
    return { agent: toAgentView(agent) }
  }

  /**
   * Render the Markdown that `save` would write, without touching disk.
   * @param {{agent: object, originalName?: string, scope?: 'user' | 'workspace', workspacePath?: string}} input - request.
   * @returns {Promise<{raw: string}>} Markdown preview.
   */
  async preview(input) {
    const { agent, originalName, scope, workspacePath } = input ?? {}
    const normalized = normalizeAgentInput(agent, { fileNameStem: agent?.name })

    let existingFrontmatter
    if (typeof originalName === 'string' && originalName.length > 0) {
      const { dir } = scope === undefined
        ? { dir: this.userAgentsDir }
        : this.scopeDirectory(scope, workspacePath)
      const file = findAgentFile(dir, originalName)
      if (file !== undefined) {
        const text = await fs.readFile(file, 'utf8')
        const split = splitFrontmatter(text)
        if (!split.ok) throw new Error(split.message)
        existingFrontmatter = split.frontmatter
      }
    }

    const serialized = serializeAgent(normalized, {
      existingFrontmatter,
      scope: scope ?? 'user',
      path: `${normalized.name}.md`,
    })
    return { raw: serialized.raw }
  }
}

/**
 * Mount the remote service and its descriptors.
 * @param {object} scope - context that owns `typert`.
 * @param {{ userAgentsDir: string }} options - user-level agents directory.
 */
export function mountUseragentsRemote(scope, options) {
  const service = new UseragentsService(scope, options)
  scope.provide(REMOTE_NAMESPACE, service)
  scope.typert.register({
    package: REMOTE_PACKAGE,
    face: 'host',
    schemas: [],
    model: { services: [], events: [], objects: [] },
    invocations: REMOTE_DESCRIPTORS,
  })
}
