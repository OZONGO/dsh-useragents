/**
 * Markdown + YAML frontmatter parsing and serialization for user-defined
 * subagents.
 *
 * The Markdown file is the single source of truth. Parsing uses the `yaml`
 * package's Document API so unknown frontmatter keys and comments survive an
 * edit; the form only rewrites fields owned by this plugin.
 *
 * @module dsh-useragents/agents/markdown
 */

import { Document, isMap, parseDocument, stringify } from 'yaml'
import {
  AgentValidationError,
  KNOWN_FIELDS,
  normalizeAgentFields,
  normalizeAgentInput,
} from './schema.js'

const FRONTMATTER_FENCE = '---'

/**
 * Split a Markdown file into its YAML frontmatter and body.
 *
 * The first line must be `---`; the next line that is `---` (ignoring trailing
 * whitespace) closes the frontmatter. A BOM is removed and CRLF is normalized
 * to LF before splitting.
 *
 * @param {string} text - raw file content.
 * @returns {{ ok: true, frontmatter: string, body: string } | { ok: false, code: string, message: string }} split result.
 */
export function splitFrontmatter(text) {
  if (typeof text !== 'string') {
    return { ok: false, code: 'invalid-content', message: 'file content must be text' }
  }
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const lines = normalized.split('\n')
  if (lines[0] !== FRONTMATTER_FENCE) {
    return {
      ok: false,
      code: 'missing-frontmatter',
      message: 'frontmatter must start with "---" on the first line',
    }
  }
  let end = -1
  for (let index = 1; index < lines.length; index += 1) {
    if (lines[index].trimEnd() === FRONTMATTER_FENCE) {
      end = index
      break
    }
  }
  if (end === -1) {
    return { ok: false, code: 'unterminated-frontmatter', message: 'frontmatter is missing its closing "---"' }
  }
  return {
    ok: true,
    frontmatter: lines.slice(1, end).join('\n'),
    body: lines.slice(end + 1).join('\n').trim(),
  }
}

/**
 * Parse one Markdown agent file into a normalized agent plus diagnostics.
 *
 * @param {string} text - raw file content.
 * @param {{ fileName?: string, scope?: string, path?: string, raw?: string }} [options] - file identity.
 * @returns {{ agent?: object, diagnostics: Array<{code: string, file: string, name?: string, message: string}> }} parse result.
 */
export function parseMarkdownAgent(text, options = {}) {
  const fileName = options.fileName ?? ''
  const scope = options.scope ?? 'user'
  const filePath = options.path ?? fileName
  const raw = options.raw ?? text
  const stem = typeof fileName === 'string' ? fileName.replace(/\.(md|markdown)$/i, '') : undefined

  const split = splitFrontmatter(text)
  if (!split.ok) {
    return { diagnostics: [{ code: split.code, file: filePath, message: split.message }] }
  }

  const doc = parseDocument(split.frontmatter)
  if (doc.errors && doc.errors.length > 0) {
    return {
      diagnostics: [{
        code: 'invalid-frontmatter',
        file: filePath,
        message: `invalid YAML frontmatter: ${doc.errors[0].message}`,
      }],
    }
  }

  let data
  try {
    data = doc.toJS()
  } catch (error) {
    return {
      diagnostics: [{
        code: 'invalid-frontmatter',
        file: filePath,
        message: `invalid YAML frontmatter: ${error?.message ?? error}`,
      }],
    }
  }
  if (data === null || data === undefined) data = {}
  if (typeof data !== 'object' || Array.isArray(data)) {
    return {
      diagnostics: [{
        code: 'invalid-frontmatter',
        file: filePath,
        message: 'frontmatter must be a YAML mapping',
      }],
    }
  }

  const unknownKeys = Object.keys(data).filter(key => !KNOWN_FIELDS.includes(key))
  const result = normalizeAgentFields({ ...data, systemPrompt: split.body }, { fileNameStem: stem })
  if (!result.ok) {
    return {
      diagnostics: result.errors.map(error => ({
        code: error.code,
        file: filePath,
        ...(typeof data.name === 'string' && data.name.trim().length > 0 ? { name: data.name.trim() } : {}),
        message: error.message,
      })),
    }
  }

  const agent = {
    ...result.value,
    scope,
    path: filePath,
    raw,
    unknownKeys,
  }
  return { agent, diagnostics: [] }
}

/**
 * Serialize a normalized agent definition into Markdown.
 *
 * When `existingFrontmatter` is supplied, its YAML document is edited in place
 * so unknown keys survive. The result is re-parsed with the same parser before
 * being returned, guaranteeing the writer never emits a file it would reject.
 *
 * @param {object} input - AgentInput.
 * @param {{ existingFrontmatter?: string, scope?: string, path?: string }} [options] - edit context.
 * @returns {{ raw: string, agent: object }} generated Markdown and parsed agent.
 * @throws {AgentValidationError} when input or generated Markdown is invalid.
 */
export function serializeAgent(input, options = {}) {
  const normalized = normalizeAgentInput(input, { fileNameStem: input?.name })
  const scope = options.scope ?? 'user'
  const filePath = options.path ?? `${normalized.name}.md`

  let doc
  if (options.existingFrontmatter !== undefined && options.existingFrontmatter !== null) {
    doc = parseDocument(String(options.existingFrontmatter))
    if (doc.errors && doc.errors.length > 0) {
      throw new AgentValidationError([{
        field: 'frontmatter',
        code: 'invalid-frontmatter',
        message: `existing frontmatter cannot be parsed: ${doc.errors[0].message}`,
      }])
    }
    if (doc.contents === null || doc.contents === undefined) {
      doc = new Document({})
    } else if (!isMap(doc.contents)) {
      throw new AgentValidationError([{
        field: 'frontmatter',
        code: 'invalid-frontmatter',
        message: 'existing frontmatter must be a YAML mapping',
      }])
    }
  } else {
    doc = new Document({})
  }

  doc.set('name', normalized.name)
  doc.set('description', normalized.description)
  doc.set('context', normalized.context)

  if (normalized.model === 'inherit') {
    doc.set('model', 'inherit')
    doc.delete('provider')
  } else {
    doc.set('provider', normalized.provider)
    doc.set('model', normalized.model)
  }

  if (normalized.reasoningEffort !== undefined) doc.set('reasoningEffort', normalized.reasoningEffort)
  else doc.delete('reasoningEffort')

  if (normalized.maxTokens !== undefined) doc.set('maxTokens', normalized.maxTokens)
  else doc.delete('maxTokens')

  doc.set('tools', normalized.tools === '*' ? '*' : [...normalized.tools])

  if (Array.isArray(normalized.disallowedTools) && normalized.disallowedTools.length > 0) {
    doc.set('disallowedTools', [...normalized.disallowedTools])
  } else {
    doc.delete('disallowedTools')
  }

  doc.set('delegate', normalized.delegate)
  doc.set('agentsMd', normalized.context === 'fork' ? true : normalized.agentsMd)
  doc.set('enabled', normalized.enabled)
  doc.set('order', normalized.order)

  const yamlText = doc.toString({ lineWidth: 0 }).trimEnd()
  const raw = `---\n${yamlText}\n---\n\n${normalized.systemPrompt.trim()}\n`

  const check = parseMarkdownAgent(raw, { fileName: `${normalized.name}.md`, scope, path: filePath, raw })
  if (check.agent === undefined) {
    throw new AgentValidationError(check.diagnostics.map(diagnostic => ({
      code: diagnostic.code,
      message: diagnostic.message,
    })))
  }
  return { raw, agent: check.agent }
}

/**
 * Update only the `enabled` field of an existing Markdown file, preserving
 * every other field (including unknown keys and invalid-but-untouched values).
 *
 * @param {string} text - raw file content.
 * @param {boolean} enabled - new enabled value.
 * @returns {string} rewritten Markdown.
 * @throws {AgentValidationError} when the existing file has invalid frontmatter.
 */
export function setEnabledInMarkdown(text, enabled) {
  const split = splitFrontmatter(text)
  if (!split.ok) {
    throw new AgentValidationError([{ field: 'frontmatter', code: split.code, message: split.message }])
  }
  const doc = parseDocument(split.frontmatter)
  if (doc.errors && doc.errors.length > 0) {
    throw new AgentValidationError([{
      field: 'frontmatter',
      code: 'invalid-frontmatter',
      message: `existing frontmatter cannot be parsed: ${doc.errors[0].message}`,
    }])
  }
  if (!isMap(doc.contents)) {
    throw new AgentValidationError([{
      field: 'frontmatter',
      code: 'invalid-frontmatter',
      message: 'existing frontmatter must be a YAML mapping',
    }])
  }
  doc.set('enabled', enabled === true)
  const yamlText = doc.toString({ lineWidth: 0 }).trimEnd()
  return `---\n${yamlText}\n---\n\n${split.body}\n`
}

/**
 * Extract the raw frontmatter block of an existing file.
 * @param {string} text - raw file content.
 * @returns {{ ok: true, frontmatter: string, body: string } | { ok: false, code: string, message: string }} split result.
 */
export function extractFrontmatter(text) {
  return splitFrontmatter(text)
}

/**
 * Render a frontmatter object as YAML for model-facing listings.
 * @param {object} frontmatter - plain JSON frontmatter values.
 * @returns {string} YAML text without a trailing newline.
 */
export function stringifyFrontmatter(frontmatter) {
  return stringify(frontmatter, { lineWidth: 0 }).trimEnd()
}
