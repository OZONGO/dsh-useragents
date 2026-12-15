import test from 'node:test'
import assert from 'node:assert/strict'
import {
  parseMarkdownAgent,
  serializeAgent,
  setEnabledInMarkdown,
  splitFrontmatter,
  stringifyFrontmatter,
} from '../src/host/agents/markdown.js'

const minimal = `---
name: reviewer
description: Reviews code changes
model: inherit
tools:
  - read
  - glob
agentsMd: true
delegate: false
enabled: true
order: 100
---
You are a careful reviewer.
`

test('splitFrontmatter handles BOM, CRLF, fences, and body trim', () => {
  const split = splitFrontmatter(`\uFEFF---\r\nname: reviewer\r\ndescription: x\r\n---\r\n\r\nbody line 1\r\nbody line 2\r\n`)
  assert.equal(split.ok, true)
  assert.equal(split.frontmatter, 'name: reviewer\ndescription: x')
  assert.equal(split.body, 'body line 1\nbody line 2')

  const noFence = splitFrontmatter('name: reviewer\n---\nbody')
  assert.equal(noFence.ok, false)
  assert.equal(noFence.code, 'missing-frontmatter')

  const unterminated = splitFrontmatter('---\nname: reviewer\nbody')
  assert.equal(unterminated.ok, false)
  assert.equal(unterminated.code, 'unterminated-frontmatter')
})

test('parseMarkdownAgent parses known fields, defaults context, and keeps unknown keys', () => {
  const text = `---
name: reviewer
description: Reviews code changes
model: inherit
x-note: keep
tools:
  - read
  - read
  - glob
agentsMd: true
delegate: false
enabled: true
order: 100
---
You are a careful reviewer.
`
  const result = parseMarkdownAgent(text, { fileName: 'reviewer.md', scope: 'user', path: '/agents/reviewer.md' })
  assert.equal(result.diagnostics.length, 0)
  assert.equal(result.agent.name, 'reviewer')
  assert.equal(result.agent.context, 'fresh')
  assert.equal(result.agent.model, 'inherit')
  assert.equal('provider' in result.agent, false)
  assert.deepEqual(result.agent.tools, ['read', 'glob'])
  assert.deepEqual(result.agent.disallowedTools, [])
  assert.equal(result.agent.delegate, false)
  assert.equal(result.agent.agentsMd, true)
  assert.equal(result.agent.enabled, true)
  assert.equal(result.agent.order, 100)
  assert.equal(result.agent.systemPrompt, 'You are a careful reviewer.')
  assert.deepEqual(result.agent.unknownKeys, ['x-note'])
  assert.equal(result.agent.scope, 'user')
  assert.equal(result.agent.path, '/agents/reviewer.md')
  assert.equal(result.agent.raw, text)
})

test('parseMarkdownAgent reports diagnostics for bad files', () => {
  const mismatch = parseMarkdownAgent(minimal, { fileName: 'other.md', path: '/a/other.md' })
  assert.equal(mismatch.agent, undefined)
  assert.equal(mismatch.diagnostics[0].code, 'name-mismatch')
  assert.equal(mismatch.diagnostics[0].file, '/a/other.md')

  const badYaml = parseMarkdownAgent('---\nname: [reviewer\n---\nbody', { fileName: 'reviewer.md', path: '/a/reviewer.md' })
  assert.equal(badYaml.agent, undefined)
  assert.equal(badYaml.diagnostics[0].code, 'invalid-frontmatter')

  const noBody = parseMarkdownAgent(`---\nname: reviewer\ndescription: x\n---\n   \n`, { fileName: 'reviewer.md', path: '/a/reviewer.md' })
  assert.equal(noBody.agent, undefined)
  assert.equal(noBody.diagnostics[0].code, 'missing-body')

  const forkFalse = parseMarkdownAgent(
    `---\nname: reviewer\ndescription: x\ncontext: fork\nagentsMd: false\n---\nbody\n`,
    { fileName: 'reviewer.md', path: '/a/reviewer.md' },
  )
  assert.equal(forkFalse.agent, undefined)
  assert.equal(forkFalse.diagnostics[0].code, 'fork-requires-agents-md')

  const scalarFrontmatter = parseMarkdownAgent('---\n- just\n- a list\n---\nbody', { fileName: 'reviewer.md', path: '/a/reviewer.md' })
  assert.equal(scalarFrontmatter.agent, undefined)
  assert.equal(scalarFrontmatter.diagnostics[0].code, 'invalid-frontmatter')
})

test('serializeAgent round-trips minimal input and writes LF body with trailing newline', () => {
  const input = {
    name: 'reviewer',
    description: 'Reviews code changes',
    systemPrompt: 'You are a careful reviewer.',
    context: 'fresh',
    model: 'inherit',
    tools: ['read', 'glob'],
    disallowedTools: [],
    delegate: false,
    agentsMd: true,
    enabled: true,
    order: 100,
  }
  const { raw, agent } = serializeAgent(input, { scope: 'user', path: '/agents/reviewer.md' })
  assert.ok(raw.startsWith('---\n'))
  assert.ok(raw.endsWith('\n'))
  assert.ok(!raw.includes('\r'))
  assert.ok(raw.includes('model: inherit'))
  assert.ok(!raw.includes('provider:'))
  assert.ok(raw.includes('context: fresh'))
  assert.ok(raw.includes('disallowedTools') === false)
  assert.equal(agent.name, 'reviewer')
  assert.equal(agent.model, 'inherit')
  assert.deepEqual(agent.tools, ['read', 'glob'])

  const reparsed = parseMarkdownAgent(raw, { fileName: 'reviewer.md', path: '/agents/reviewer.md' })
  assert.equal(reparsed.diagnostics.length, 0)
  assert.deepEqual(reparsed.agent.tools, ['read', 'glob'])
})

test('serializeAgent preserves unknown fields and comments from existing frontmatter', () => {
  const existing = `---
# keep this comment
name: reviewer
description: Old
x-note: keep
x-nested:
  a: 1
---
Old body
`
  const { raw } = serializeAgent({
    name: 'reviewer',
    description: 'New description',
    systemPrompt: 'New body',
    context: 'fresh',
    model: 'inherit',
    tools: '*',
    disallowedTools: [],
    delegate: true,
    agentsMd: true,
    enabled: true,
    order: 110,
  }, { existingFrontmatter: 'name: reviewer\ndescription: Old\nx-note: keep\nx-nested:\n  a: 1', scope: 'user' })
  assert.ok(raw.includes('x-note: keep'))
  assert.ok(raw.includes('x-nested:'))
  assert.ok(raw.includes('a: 1'))
  assert.ok(raw.includes('description: New description'))
  assert.ok(raw.includes('New body'))
  assert.ok(!raw.includes('Old body'))

  const withComment = serializeAgent({
    name: 'reviewer',
    description: 'New description',
    systemPrompt: 'New body',
    context: 'fresh',
    model: 'inherit',
    tools: '*',
    disallowedTools: [],
    delegate: true,
    agentsMd: true,
    enabled: true,
    order: 110,
  }, { existingFrontmatter: '# keep this comment\nname: reviewer\ndescription: Old\nx-note: keep' })
  assert.ok(withComment.raw.includes('# keep this comment'))
  assert.ok(existing.includes('x-note'))
})

test('serializeAgent model modes: inherit deletes provider, explicit writes the pair', () => {
  const inherit = serializeAgent({
    name: 'reviewer',
    description: 'd',
    systemPrompt: 'p',
    context: 'fresh',
    model: 'inherit',
    tools: '*',
    disallowedTools: [],
    delegate: true,
    agentsMd: true,
    enabled: true,
    order: 100,
  }, { existingFrontmatter: 'name: reviewer\ndescription: d\nprovider: magpie\nmodel: old\nx-note: keep' })
  assert.ok(inherit.raw.includes('model: inherit'))
  assert.ok(!inherit.raw.includes('provider: magpie'))
  assert.ok(!inherit.raw.includes('model: old'))
  assert.ok(inherit.raw.includes('x-note: keep'))

  const explicit = serializeAgent({
    name: 'reviewer',
    description: 'd',
    systemPrompt: 'p',
    context: 'fork',
    provider: 'magpie',
    model: 'workbuddy-ai/deepseek-v4.1-flash',
    reasoningEffort: 'high',
    maxTokens: 32768,
    tools: '*',
    disallowedTools: ['write', 'edit'],
    delegate: false,
    agentsMd: true,
    enabled: true,
    order: 110,
  })
  assert.ok(explicit.raw.includes('provider: magpie'))
  assert.ok(explicit.raw.includes('model: workbuddy-ai/deepseek-v4.1-flash'))
  assert.ok(explicit.raw.includes('reasoningEffort: high'))
  assert.ok(explicit.raw.includes('maxTokens: 32768'))
  assert.ok(explicit.raw.includes('context: fork'))
  assert.ok(explicit.raw.includes('disallowedTools:'))
  assert.ok(explicit.raw.includes('agentsMd: true'))
})

test('serializeAgent writes tools "*" as a string, [] as an empty array, and deletes empty disallowedTools', () => {
  const star = serializeAgent({
    name: 'reviewer', description: 'd', systemPrompt: 'p', context: 'fresh', model: 'inherit',
    tools: '*', disallowedTools: [], delegate: true, agentsMd: true, enabled: true, order: 100,
  }, { existingFrontmatter: 'name: reviewer\ndisallowedTools:\n  - write\nreasoningEffort: high\nmaxTokens: 5' })
  assert.ok(star.raw.includes('tools: "*"') || star.raw.includes("tools: '*'") || star.raw.includes('tools: *'))
  assert.ok(!star.raw.includes('disallowedTools'))
  assert.ok(!star.raw.includes('reasoningEffort'))
  assert.ok(!star.raw.includes('maxTokens'))

  const none = serializeAgent({
    name: 'reviewer', description: 'd', systemPrompt: 'p', context: 'fresh', model: 'inherit',
    tools: [], disallowedTools: [], delegate: true, agentsMd: true, enabled: true, order: 100,
  })
  assert.ok(none.raw.includes('tools: []'))
})

test('serializeAgent rejects invalid input and rejects unparseable existing frontmatter', () => {
  assert.throws(() => serializeAgent({ name: 'Bad', description: 'd', systemPrompt: 'p' }))
  assert.throws(() => serializeAgent({
    name: 'reviewer', description: 'd', systemPrompt: 'p', context: 'fresh', model: 'inherit',
    tools: '*', disallowedTools: [], delegate: true, agentsMd: true, enabled: true, order: 100,
  }, { existingFrontmatter: 'name: [broken' }))
})

test('setEnabledInMarkdown changes only enabled and keeps unknown fields and body', () => {
  const text = `---
name: reviewer
description: Reviews
x-note: keep
model: inherit
enabled: true
order: 100
---
Line one
Line two
`
  const next = setEnabledInMarkdown(text, false)
  assert.ok(next.includes('enabled: false'))
  assert.ok(next.includes('x-note: keep'))
  assert.ok(next.includes('model: inherit'))
  assert.ok(next.includes('Line one\nLine two'))
  assert.throws(() => setEnabledInMarkdown('not frontmatter', true))
})

test('stringifyFrontmatter renders stable YAML', () => {
  const text = stringifyFrontmatter({ name: 'reviewer', tools: ['read', 'glob'], enabled: true })
  assert.ok(text.includes('name: reviewer'))
  assert.ok(text.includes('  - read'))
})
