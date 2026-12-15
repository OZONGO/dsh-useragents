/**
 * Persistent map from child session id to the user-defined agent definition
 * that started it.
 *
 * The mapping must survive process restarts so a cold-resumed child (through
 * `send_message`) receives the same persona, tool restrictions, and AGENTS.md
 * policy when `agent/created` fires again.
 *
 * @module dsh-useragents/agents/children
 */

import fs from 'node:fs/promises'
import { atomicWriteFile } from './fsutil.js'

/**
 * Durable child-session mapping store.
 */
export class ChildrenStore {
  /**
   * @param {string} file - JSON file path under `$DSH_HOME/state/dsh-useragents/`.
   */
  constructor(file) {
    this.file = file
    /** @type {Map<string, {agent: string, workspacePath?: string, createdAt: string}>} */
    this.children = new Map()
    this.loaded = false
    this.loadError = undefined
  }

  /**
   * Read the mapping file. A missing file is treated as empty; a malformed file
   * is recorded in `loadError` and treated as empty so the plugin still loads.
   * @returns {Promise<void>} resolves after loading.
   */
  async load() {
    if (this.loaded) return
    try {
      const text = await fs.readFile(this.file, 'utf8')
      const data = JSON.parse(text)
      if (data && data.version === 1 && data.children && typeof data.children === 'object' && !Array.isArray(data.children)) {
        for (const [id, entry] of Object.entries(data.children)) {
          if (!entry || typeof entry !== 'object') continue
          if (typeof entry.agent !== 'string' || entry.agent.length === 0) continue
          this.children.set(id, {
            agent: entry.agent,
            ...(typeof entry.workspacePath === 'string' && entry.workspacePath.length > 0
              ? { workspacePath: entry.workspacePath }
              : {}),
            createdAt: typeof entry.createdAt === 'string' ? entry.createdAt : new Date(0).toISOString(),
          })
        }
      }
    } catch (error) {
      if (error?.code !== 'ENOENT') this.loadError = error
    }
    this.loaded = true
  }

  /**
   * @param {string} id - child session id.
   * @returns {{agent: string, workspacePath?: string, createdAt: string} | undefined} mapping entry.
   */
  get(id) {
    return this.children.get(id)
  }

  /**
   * Add or replace one entry in memory.
   * @param {string} id - child session id.
   * @param {{agent: string, workspacePath?: string, createdAt: string}} entry - mapping entry.
   */
  set(id, entry) {
    this.children.set(id, entry)
  }

  /**
   * Remove one entry from memory.
   * @param {string} id - child session id.
   * @returns {boolean} whether an entry was removed.
   */
  delete(id) {
    return this.children.delete(id)
  }

  /**
   * Persist the current map atomically.
   * @returns {Promise<void>} resolves after the file is written.
   */
  async persist() {
    const data = { version: 1, children: {} }
    for (const [id, entry] of this.children) {
      data.children[id] = {
        agent: entry.agent,
        ...(entry.workspacePath !== undefined ? { workspacePath: entry.workspacePath } : {}),
        createdAt: entry.createdAt,
      }
    }
    await atomicWriteFile(this.file, `${JSON.stringify(data, null, 2)}\n`)
  }

  /**
   * Add an entry and persist it.
   * @param {string} id - child session id.
   * @param {{agent: string, workspacePath?: string, createdAt: string}} entry - mapping entry.
   * @returns {Promise<void>} resolves after persistence.
   */
  async add(id, entry) {
    this.children.set(id, entry)
    await this.persist()
  }

  /**
   * Remove an entry and persist the change (best-effort when the entry is absent).
   * @param {string} id - child session id.
   * @returns {Promise<void>} resolves after persistence.
   */
  async remove(id) {
    if (!this.children.delete(id)) return
    await this.persist()
  }
}
