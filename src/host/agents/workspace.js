/**
 * Workspace resolution for agent calls and child definitions.
 *
 * @module dsh-useragents/agents/workspace
 */

import path from 'node:path'

/**
 * Path to a workspace's `.dsh/agents` directory.
 * @param {string} workspacePath - workspace root.
 * @returns {string} agents directory path.
 */
export function workspaceAgentsDir(workspacePath) {
  return path.join(workspacePath, '.dsh', 'agents')
}

/**
 * Compare two paths for equality (case-insensitive on Windows).
 * @param {string} left - first path.
 * @param {string} right - second path.
 * @returns {boolean} whether both resolve to the same path.
 */
export function samePath(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string') return false
  let a = path.resolve(left)
  let b = path.resolve(right)
  if (process.platform === 'win32') {
    a = a.toLowerCase()
    b = b.toLowerCase()
  }
  return a === b
}

/**
 * Whether `child` is `parent` or lies inside it (case-insensitive on Windows).
 * @param {string} child - candidate descendant path.
 * @param {string} parent - ancestor path.
 * @returns {boolean} true when inside or equal.
 */
export function isInside(child, parent) {
  let childResolved = path.resolve(child)
  let parentResolved = path.resolve(parent)
  if (process.platform === 'win32') {
    childResolved = childResolved.toLowerCase()
    parentResolved = parentResolved.toLowerCase()
  }
  const relative = path.relative(parentResolved, childResolved)
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative))
}

/**
 * Resolve the workspace that owns an agent's current directory.
 *
 * Priority:
 * 1. the child mapping's persisted `workspacePath`;
 * 2. `workingDirectory.get(agent.session)` or `agent.session.header.cwd`;
 * 3. the longest registered workspace path that is an ancestor of the cwd.
 *
 * @param {object} ctx - host plugin context.
 * @param {object} agent - live agent.
 * @param {{get(id: string): object | undefined}} children - child mapping store.
 * @returns {string | undefined} workspace root, or undefined for user scope only.
 */
export function workspacePathForAgent(ctx, agent, children) {
  const mapped = children?.get?.(agent.id)?.workspacePath
  if (mapped) return mapped
  const workingDirectory = ctx.get?.('workingDirectory')
  const cwd = workingDirectory?.get?.(agent.session) ?? agent.session?.header?.cwd
  if (!cwd) return undefined
  const registry = ctx.get?.('workspaceRegistry')
  if (!registry || typeof registry.list !== 'function') return undefined
  const cwdResolved = path.resolve(cwd)
  const candidates = registry.list()
    .filter(workspace => workspace && typeof workspace.path === 'string' && isInside(cwdResolved, path.resolve(workspace.path)))
    .sort((left, right) => path.resolve(right.path).length - path.resolve(left.path).length)
  return candidates[0]?.path
}
