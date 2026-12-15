import test from 'node:test'
import assert from 'node:assert/strict'
import {
  AgentValidationError,
  defaultAgentInput,
  normalizeAgentFields,
  normalizeAgentInput,
} from '../src/host/agents/schema.js'

const base = () => ({
  name: 'reviewer',
  description: 'Reviews code changes',
  systemPrompt: 'You are a careful reviewer.',
  context: 'fresh',
  model: 'inherit',
  tools: '*',
  disallowedTools: [],
  delegate: true,
  agentsMd: true,
  enabled: true,
  order: 100,
})

test('defaults: minimal input fills every default', () => {
  const result = normalizeAgentFields({
    name: 'reviewer',
    description: 'Reviews code',
    systemPrompt: 'You review.',
  })
  assert.equal(result.ok, true)
  assert.deepEqual(result.value, {
    name: 'reviewer',
    description: 'Reviews code',
    systemPrompt: 'You review.',
    context: 'fresh',
    model: 'inherit',
    tools: '*',
    disallowedTools: [],
    delegate: true,
    agentsMd: true,
    enabled: true,
    order: 100,
  })
  assert.equal(defaultAgentInput().model, 'inherit')
})

test('name: pattern, trim, required, and filename stem match', () => {
  for (const valid of ['abc', 'a-b-c', 'a'.repeat(50), 'rev2']) {
    const result = normalizeAgentFields({ ...base(), name: `  ${valid}  ` })
    assert.equal(result.ok, true, valid)
    assert.equal(result.value.name, valid)
  }
  for (const invalid of ['ab', 'Aabc', '1abc', '-abc', 'a_b', 'a'.repeat(51), 'abc def', '']) {
    const result = normalizeAgentFields({ ...base(), name: invalid })
    assert.equal(result.ok, false, invalid)
    assert.equal(result.errors[0].code, invalid === '' ? 'invalid-name' : 'invalid-name')
  }
  const missing = normalizeAgentFields({ ...base(), name: undefined })
  assert.equal(missing.ok, false)
  assert.equal(missing.errors[0].field, 'name')

  const mismatch = normalizeAgentFields({ ...base(), name: 'reviewer' }, { fileNameStem: 'other' })
  assert.equal(mismatch.ok, false)
  assert.equal(mismatch.errors[0].code, 'name-mismatch')
})

test('description and body are required and trimmed', () => {
  const noDescription = normalizeAgentFields({ ...base(), description: '   ' })
  assert.equal(noDescription.ok, false)
  assert.equal(noDescription.errors[0].field, 'description')

  const noBody = normalizeAgentFields({ ...base(), systemPrompt: '\n\t ' })
  assert.equal(noBody.ok, false)
  assert.equal(noBody.errors[0].field, 'systemPrompt')

  const trimmed = normalizeAgentFields({ ...base(), description: '  hi  ', systemPrompt: '\nbody\n' })
  assert.equal(trimmed.ok, true)
  assert.equal(trimmed.value.description, 'hi')
  assert.equal(trimmed.value.systemPrompt, 'body')
})

test('context defaults to fresh and rejects unknown modes', () => {
  const missing = normalizeAgentFields({ ...base(), context: undefined })
  assert.equal(missing.value.context, 'fresh')
  const invalid = normalizeAgentFields({ ...base(), context: 'resume' })
  assert.equal(invalid.ok, false)
  assert.equal(invalid.errors[0].field, 'context')
})

test('provider/model pairing rules', () => {
  const inheritNoProvider = normalizeAgentFields({ ...base(), model: 'inherit', provider: undefined })
  assert.equal(inheritNoProvider.ok, true)
  assert.equal('provider' in inheritNoProvider.value, false)

  const inheritWithProvider = normalizeAgentFields({ ...base(), model: 'inherit', provider: 'magpie' })
  assert.equal(inheritWithProvider.ok, false)
  assert.equal(inheritWithProvider.errors[0].code, 'provider-forbidden')

  const explicit = normalizeAgentFields({
    ...base(),
    model: 'workbuddy-ai/deepseek-v4.1-flash',
    provider: 'magpie',
  })
  assert.equal(explicit.ok, true)
  assert.equal(explicit.value.provider, 'magpie')
  assert.equal(explicit.value.model, 'workbuddy-ai/deepseek-v4.1-flash')

  const missingProvider = normalizeAgentFields({ ...base(), model: 'm', provider: undefined })
  assert.equal(missingProvider.ok, false)
  assert.equal(missingProvider.errors[0].code, 'missing-provider')

  const missingModel = normalizeAgentFields({ ...base(), model: undefined, provider: 'magpie' })
  assert.equal(missingModel.ok, false)
  assert.equal(missingModel.errors[0].code, 'provider-forbidden')

  const emptyModel = normalizeAgentFields({ ...base(), model: '   ' })
  assert.equal(emptyModel.ok, false)
  assert.equal(emptyModel.errors[0].code, 'invalid-model')
})

test('reasoningEffort and maxTokens types', () => {
  const effort = normalizeAgentFields({ ...base(), reasoningEffort: '  high  ' })
  assert.equal(effort.ok, true)
  assert.equal(effort.value.reasoningEffort, 'high')
  assert.equal(normalizeAgentFields({ ...base(), reasoningEffort: '' }).ok, false)
  assert.equal(normalizeAgentFields({ ...base(), reasoningEffort: 3 }).ok, false)

  assert.equal(normalizeAgentFields({ ...base(), maxTokens: 32768 }).value.maxTokens, 32768)
  for (const bad of [0, -1, 1.5, '32768', NaN, Infinity]) {
    assert.equal(normalizeAgentFields({ ...base(), maxTokens: bad }).ok, false, String(bad))
  }
})

test('tools normalization: *, arrays, dedupe, mixed *, and run_code', () => {
  assert.equal(normalizeAgentFields({ ...base(), tools: undefined }).value.tools, '*')
  assert.equal(normalizeAgentFields({ ...base(), tools: '*' }).value.tools, '*')
  assert.equal(normalizeAgentFields({ ...base(), tools: ['*'] }).value.tools, '*')
  assert.deepEqual(normalizeAgentFields({ ...base(), tools: [] }).value.tools, [])
  assert.deepEqual(
    normalizeAgentFields({ ...base(), tools: ['read', 'read', ' glob '] }).value.tools,
    ['read', 'glob'],
  )
  assert.equal(normalizeAgentFields({ ...base(), tools: 'read' }).ok, false)
  assert.equal(normalizeAgentFields({ ...base(), tools: ['*', 'read'] }).ok, false)
  assert.equal(normalizeAgentFields({ ...base(), tools: ['read', 'run_code'] }).ok, false)
  assert.equal(normalizeAgentFields({ ...base(), tools: [''] }).ok, false)
  assert.equal(normalizeAgentFields({ ...base(), tools: [1] }).ok, false)
})

test('disallowedTools normalization and run_code rejection', () => {
  assert.deepEqual(normalizeAgentFields({ ...base(), disallowedTools: undefined }).value.disallowedTools, [])
  assert.deepEqual(
    normalizeAgentFields({ ...base(), disallowedTools: ['write', 'write', ' edit '] }).value.disallowedTools,
    ['write', 'edit'],
  )
  assert.equal(normalizeAgentFields({ ...base(), disallowedTools: ['run_code'] }).ok, false)
  assert.equal(normalizeAgentFields({ ...base(), disallowedTools: [''] }).ok, false)
  assert.equal(normalizeAgentFields({ ...base(), disallowedTools: 'write' }).ok, false)
})

test('booleans and order type checks', () => {
  for (const field of ['delegate', 'agentsMd', 'enabled']) {
    assert.equal(normalizeAgentFields({ ...base(), [field]: 'true' }).ok, false, field)
    assert.equal(normalizeAgentFields({ ...base(), [field]: 1 }).ok, false, field)
  }
  assert.equal(normalizeAgentFields({ ...base(), delegate: undefined }).value.delegate, true)
  assert.equal(normalizeAgentFields({ ...base(), agentsMd: undefined }).value.agentsMd, true)
  assert.equal(normalizeAgentFields({ ...base(), enabled: undefined }).value.enabled, true)
  assert.equal(normalizeAgentFields({ ...base(), order: -5 }).value.order, -5)
  assert.equal(normalizeAgentFields({ ...base(), order: undefined }).value.order, 100)
  for (const bad of [1.5, '100', NaN, Infinity]) {
    assert.equal(normalizeAgentFields({ ...base(), order: bad }).ok, false, String(bad))
  }
})

test('fork with agentsMd false is invalid; fork defaults agentsMd true', () => {
  const invalid = normalizeAgentFields({ ...base(), context: 'fork', agentsMd: false })
  assert.equal(invalid.ok, false)
  assert.equal(invalid.errors[0].code, 'fork-requires-agents-md')

  const valid = normalizeAgentFields({ ...base(), context: 'fork', agentsMd: true })
  assert.equal(valid.ok, true)
  assert.equal(valid.value.agentsMd, true)

  const defaulted = normalizeAgentFields({ ...base(), context: 'fork', agentsMd: undefined })
  assert.equal(defaulted.ok, true)
  assert.equal(defaulted.value.agentsMd, true)
})

test('normalizeAgentInput throws AgentValidationError with structured errors', () => {
  assert.throws(
    () => normalizeAgentInput({ ...base(), name: 'Bad' }),
    error => error instanceof AgentValidationError
      && error.code === 'INVALID_AGENT'
      && error.errors.some(entry => entry.field === 'name'),
  )
})
