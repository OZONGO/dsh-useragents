/**
 * Directory scanning, scope merging, and diagnostics for user-defined
 * subagents.
 *
 * Reads are direct from disk on every call so saving a form takes effect on
 * the next tool call with no cache or watcher.
 *
 * @module dsh-useragents/agents/registry
 */

import fs from 'node:fs'
import path from 'node:path'
import { parseMarkdownAgent } from './markdown.js'

const AGENT_EXTENSION = /\.(md|markdown)$/i

/**
 * Compare two agents by `order` ascending, then `name` lexicographically.
 * @param {{order: number, name: string}} left - first agent.
 * @param {{order: number, name: string}} right - second agent.
 * @returns {number} sort comparison.
 */
export function compareAgents(left, right) {
  if (left.order !== right.order) return left.order - right.order
  if (left.name < right.name) return -1
  if (left.name > right.name) return 1
  return 0
}

/**
 * Sort agents by `order` ascending, then `name`.
 * @param {object[]} agents - agents to sort.
 * @returns {object[]} new sorted array.
 */
export function sortAgents(agents) {
  return [...agents].sort(compareAgents)
}

/**
 * Read and parse every first-level `.md` / `.markdown` file in one directory.
 *
 * Hidden files and subdirectories are ignored. Files are visited in filename
 * order. Bad files and duplicate names in the same scope produce diagnostics
 * and are excluded from `agents`.
 *
 * @param {string | undefined} directory - agents directory.
 * @param {'user' | 'workspace'} scope - owning scope.
 * @returns {{ agents: object[], diagnostics: Array<{code: string, file: string, name?: string, message: string}> }} parsed agents and diagnostics.
 */
export function readAgents(directory, scope) {
  const agents = []
  const diagnostics = []
  if (!directory) return { agents, diagnostics }

  let entries
  try {
    entries = fs.readdirSync(directory, { withFileTypes: true })
  } catch (error) {
    if (error?.code === 'ENOENT' || error?.code === 'ENOTDIR') return { agents, diagnostics }
    diagnostics.push({ code: 'read-directory', file: directory, message: `cannot read agents directory: ${error?.message ?? error}` })
    return { agents, diagnostics }
  }

  const files = entries
    .filter(entry => entry.isFile() && !entry.name.startsWith('.') && AGENT_EXTENSION.test(entry.name))
    .map(entry => entry.name)
    .sort((left, right) => (left < right ? -1 : left > right ? 1 : 0))

  for (const fileName of files) {
    const filePath = path.join(directory, fileName)
    let text
    try {
      text = fs.readFileSync(filePath, 'utf8')
    } catch (error) {
      diagnostics.push({ code: 'read-file', file: filePath, message: `cannot read file: ${error?.message ?? error}` })
      continue
    }
    const result = parseMarkdownAgent(text, { fileName, scope, path: filePath, raw: text })
    if (result.agent === undefined) diagnostics.push(...result.diagnostics)
    else agents.push(result.agent)
  }

  // Duplicate names in one scope: exclude every related file instead of silently picking one.
  const byName = new Map()
  for (const agent of agents) {
    const list = byName.get(agent.name) ?? []
    list.push(agent)
    byName.set(agent.name, list)
  }
  const duplicates = new Set()
  for (const [name, list] of byName) {
    if (list.length <= 1) continue
    for (const agent of list) {
      duplicates.add(agent)
      diagnostics.push({
        code: 'duplicate-name',
        file: agent.path,
        name,
        message: `duplicate subagent name "${name}" in the same scope`,
      })
    }
  }

  return { agents: agents.filter(agent => !duplicates.has(agent)), diagnostics }
}

/**
 * Merge user-level and workspace-level agents. A workspace agent with the same
 * name replaces the user-level definition completely (no field merging).
 *
 * @param {{ userDir?: string, workspaceDir?: string }} options - scope directories.
 * @returns {{ agents: object[], diagnostics: Array<{code: string, file: string, name?: string, message: string}> }} merged agents sorted by order/name, plus diagnostics from both scopes.
 */
export function resolveEffectiveAgents(options = {}) {
  const user = readAgents(options.userDir, 'user')
  const workspace = options.workspaceDir ? readAgents(options.workspaceDir, 'workspace') : { agents: [], diagnostics: [] }
  const userByName = new Map(user.agents.map(agent => [agent.name, agent]))
  const merged = new Map(userByName)
  for (const agent of workspace.agents) {
    merged.set(agent.name, userByName.has(agent.name) ? { ...agent, overridesUser: true } : agent)
  }
  return {
    agents: sortAgents([...merged.values()]),
    diagnostics: [...user.diagnostics, ...workspace.diagnostics],
  }
}

/**
 * Resolve one effective agent by name.
 *
 * @param {{ userDir?: string, workspaceDir?: string, name: string, includeDisabled?: boolean }} options - lookup.
 * @returns {object | undefined} effective agent, or undefined when absent/disabled (unless `includeDisabled`).
 */
export function resolveEffectiveAgent(options) {
  const { agents } = resolveEffectiveAgents({ userDir: options.userDir, workspaceDir: options.workspaceDir })
  const agent = agents.find(candidate => candidate.name === options.name)
  if (agent === undefined) return undefined
  if (options.includeDisabled !== true && agent.enabled !== true) return undefined
  return agent
}
