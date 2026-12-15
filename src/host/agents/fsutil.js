/**
 * Atomic file writes with Windows-safe replacement.
 * @module dsh-useragents/agents/fsutil
 */

import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

/**
 * Write a UTF-8 file atomically: write a sibling temporary file, then rename.
 *
 * On Windows, renaming over an existing file can fail with EPERM/EACCES/EEXIST;
 * the target is moved aside first and restored if the second rename fails.
 *
 * @param {string} file - destination path.
 * @param {string} content - UTF-8 text.
 * @returns {Promise<void>} resolves after the destination holds the new content.
 */
export async function atomicWriteFile(file, content) {
  const directory = path.dirname(file)
  await fs.mkdir(directory, { recursive: true })
  const base = path.basename(file)
  const temp = path.join(directory, `.${base}.${randomUUID()}.tmp`)
  await fs.writeFile(temp, content, 'utf8')

  try {
    await fs.rename(temp, file)
    return
  } catch (error) {
    if (!error || !['EEXIST', 'EPERM', 'EACCES'].includes(error.code)) {
      await fs.unlink(temp).catch(() => {})
      throw error
    }
  }

  let targetExists = true
  try {
    await fs.access(file)
  } catch {
    targetExists = false
  }
  if (!targetExists) {
    await fs.unlink(temp).catch(() => {})
    throw new Error(`failed to write ${file}: target could not be replaced`)
  }

  const backup = path.join(directory, `.${base}.${randomUUID()}.bak`)
  let movedAside = false
  try {
    await fs.rename(file, backup)
    movedAside = true
    await fs.rename(temp, file)
  } catch (error) {
    if (movedAside) {
      await fs.rename(backup, file).catch(() => {})
    }
    await fs.unlink(temp).catch(() => {})
    throw error
  }
  await fs.unlink(backup).catch(() => {})
}
