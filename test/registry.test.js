import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {
  readAgents,
  resolveEffectiveAgent,
  resolveEffectiveAgents,
  sortAgents,
} from '../src/host/agents/registry.js'
import { isInside, samePath, workspaceAgentsDir, workspaceDirectory, workspacePathForAgent } from '../src/host/agents/workspace.js'

function makeTempDir() {
  const base = path.join(process.cwd(), '.test-tmp')
  fs.mkdirSync(base, { recursive: true })
  return fs.mkdtempSync(path.join(base, 'case-'))
}

function writeAgent(dir, fileName, { name, description = 'desc', body = 'body', ...fields }) {
  fs.mkdirSync(dir, { recursive: true })
  const lines = ['---', `name: ${name}`, `description: ${JSON.stringify(description)}`]
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue
    if (Array.isArray(value)) {
      lines.push(`${key}:`)
      for (const item of value) lines.push(`  - ${JSON.stringify(item)}`)
    } else if (typeof value === 'string') {
      lines.push(`${key}: ${JSON.stringify(value)}`)
    } else {
      lines.push(`${key}: ${String(value)}`)
    }
  }
  lines.push('---', body, '')
  fs.writeFileSync(path.join(dir, fileName), lines.join('\n'), 'utf8')
}

function cleanup(dir) {
  fs.rmSync(dir, { recursive: true, force: true })
}

test('workspace agent completely overrides user agent with the same name', () => {
  const root = makeTempDir()
  try {
    const userDir = path.join(root, 'user')
    const workspaceRoot = path.join(root, 'workspace')
    const workspaceDir = workspaceAgentsDir(workspaceRoot)

    writeAgent(userDir, 'reviewer.md', {
      name: 'reviewer',
      description: 'User reviewer',
      tools: ['read'],
      order: 100,
    })
    writeAgent(userDir, 'helper.md', {
      name: 'helper',
      description: 'User helper',
      tools: '*',
      order: 50,
    })
    writeAgent(workspaceDir, 'reviewer.md', {
      name: 'reviewer',
      description: 'Workspace reviewer',
      tools: ['glob', 'grep'],
      order: 10,
    })

    const { agents, diagnostics } = resolveEffectiveAgents({ userDir, workspaceDir })
    assert.equal(diagnostics.length, 0)
    assert.equal(agents.length, 2)
    assert.equal(agents[0].name, 'reviewer')
    assert.equal(agents[0].scope, 'workspace')
    assert.equal(agents[0].description, 'Workspace reviewer')
    assert.deepEqual(agents[0].tools, ['glob', 'grep'])
    assert.equal(agents[0].overridesUser, true)
    assert.equal(agents[1].name, 'helper')
    assert.equal(agents[1].scope, 'user')
    assert.equal(agents[1].overridesUser, undefined)
  } finally {
    cleanup(root)
  }
})

test('agents sort by order ascending, then name', () => {
  const root = makeTempDir()
  try {
    const userDir = path.join(root, 'user')
    writeAgent(userDir, 'zeta.md', { name: 'zeta', order: 100 })
    writeAgent(userDir, 'alpha.md', { name: 'alpha', order: 100 })
    writeAgent(userDir, 'first.md', { name: 'first', order: 5 })
    const { agents } = readAgents(userDir, 'user')
    assert.deepEqual(sortAgents(agents).map(agent => agent.name), ['first', 'alpha', 'zeta'])
  } finally {
    cleanup(root)
  }
})

test('duplicate names in one scope exclude every related file and emit diagnostics', () => {
  const root = makeTempDir()
  try {
    const userDir = path.join(root, 'user')
    writeAgent(userDir, 'reviewer.md', { name: 'reviewer', description: 'One' })
    writeAgent(userDir, 'reviewer.markdown', { name: 'reviewer', description: 'Two' })
    writeAgent(userDir, 'helper.md', { name: 'helper', description: 'Helper' })

    const { agents, diagnostics } = readAgents(userDir, 'user')
    assert.deepEqual(agents.map(agent => agent.name), ['helper'])
    const duplicateDiagnostics = diagnostics.filter(item => item.code === 'duplicate-name')
    assert.equal(duplicateDiagnostics.length, 2)
    assert.ok(duplicateDiagnostics.every(item => item.name === 'reviewer'))
  } finally {
    cleanup(root)
  }
})

test('bad files produce diagnostics instead of disappearing silently', () => {
  const root = makeTempDir()
  try {
    const userDir = path.join(root, 'user')
    writeAgent(userDir, 'mismatch.md', { name: 'other' })
    writeAgent(userDir, 'empty-body.md', { name: 'empty-body', body: '   ' })
    writeAgent(userDir, 'broken.md', { name: 'broken', context: 'weird' })
    fs.writeFileSync(path.join(userDir, 'bad-yaml.md'), '---\nname: [oops\n---\nbody\n', 'utf8')
    fs.writeFileSync(path.join(userDir, 'no-frontmatter.md'), 'just body\n', 'utf8')
    writeAgent(userDir, 'good.md', { name: 'good', description: 'Good' })

    const { agents, diagnostics } = readAgents(userDir, 'user')
    assert.deepEqual(agents.map(agent => agent.name), ['good'])
    const codes = diagnostics.map(item => item.code)
    assert.ok(codes.includes('name-mismatch'))
    assert.ok(codes.includes('missing-body'))
    assert.ok(codes.includes('invalid-context'))
    assert.ok(codes.includes('invalid-frontmatter'))
    assert.ok(codes.includes('missing-frontmatter'))
    assert.ok(diagnostics.every(item => typeof item.file === 'string' && item.message.length > 0))
  } finally {
    cleanup(root)
  }
})

test('only direct .md/.markdown files are read; hidden files and directories are ignored', () => {
  const root = makeTempDir()
  try {
    const userDir = path.join(root, 'user')
    writeAgent(userDir, 'visible.md', { name: 'visible' })
    writeAgent(userDir, 'upper.MD', { name: 'upper' })
    writeAgent(userDir, '.hidden.md', { name: 'hidden' })
    fs.writeFileSync(path.join(userDir, 'notes.txt'), 'not an agent', 'utf8')
    writeAgent(path.join(userDir, 'nested'), 'nested.md', { name: 'nested' })

    const { agents } = readAgents(userDir, 'user')
    assert.deepEqual(agents.map(agent => agent.name).sort(), ['upper', 'visible'])
  } finally {
    cleanup(root)
  }
})

test('missing directory is an empty scope, not an error', () => {
  const root = makeTempDir()
  try {
    const result = readAgents(path.join(root, 'does-not-exist'), 'user')
    assert.deepEqual(result.agents, [])
    assert.deepEqual(result.diagnostics, [])
    const merged = resolveEffectiveAgents({ userDir: path.join(root, 'nope'), workspaceDir: undefined })
    assert.deepEqual(merged.agents, [])
  } finally {
    cleanup(root)
  }
})

test('resolveEffectiveAgent honors enabled unless includeDisabled is true', () => {
  const root = makeTempDir()
  try {
    const userDir = path.join(root, 'user')
    writeAgent(userDir, 'off.md', { name: 'off', enabled: false })
    writeAgent(userDir, 'active.md', { name: 'active', enabled: true })

    assert.equal(resolveEffectiveAgent({ userDir, name: 'off' }), undefined)
    assert.equal(resolveEffectiveAgent({ userDir, name: 'off', includeDisabled: true })?.name, 'off')
    assert.equal(resolveEffectiveAgent({ userDir, name: 'active' })?.name, 'active')
    assert.equal(resolveEffectiveAgent({ userDir, name: 'missing' }), undefined)
  } finally {
    cleanup(root)
  }
})

test('workspace path helpers compare case-insensitively and detect descendants', () => {
  const root = makeTempDir()
  try {
    const workspaceRoot = path.join(root, 'Project')
    const nested = path.join(workspaceRoot, 'src', 'deep')
    assert.equal(isInside(workspaceRoot, workspaceRoot), true)
    assert.equal(isInside(nested, workspaceRoot), true)
    assert.equal(isInside(path.join(root, 'Other'), workspaceRoot), false)
    assert.equal(samePath(workspaceRoot, workspaceRoot.toUpperCase()), true)
    assert.equal(workspaceAgentsDir(workspaceRoot), path.join(workspaceRoot, '.dsh', 'agents'))
  } finally {
    cleanup(root)
  }
})

test('workspaceDirectory reads the default environment (DSH 0.4) with legacy path fallback', () => {
  const registry = {
    environments: {
      mainDirectory(id) {
        if (id === 'env-ok') return '/projects/demo'
        throw new Error('EnvironmentUnknownError')
      },
    },
  }
  assert.equal(workspaceDirectory(registry, { defaultEnvironmentId: 'env-ok' }), '/projects/demo')
  assert.equal(workspaceDirectory(registry, { defaultEnvironmentId: 'env-missing', path: '/legacy/demo' }), '/legacy/demo')
  assert.equal(workspaceDirectory(registry, { defaultEnvironmentId: 'env-missing' }), undefined)
  assert.equal(workspaceDirectory({}, { path: '/legacy/demo' }), '/legacy/demo')
  assert.equal(workspaceDirectory(registry, undefined), undefined)
})

test('workspacePathForAgent resolves the deepest registered workspace through the environments store', () => {
  const root = makeTempDir()
  try {
    const outer = path.join(root, 'Project')
    const inner = path.join(outer, 'packages', 'app')
    fs.mkdirSync(path.join(inner, 'src'), { recursive: true })
    const registry = {
      environments: {
        mainDirectory(id) {
          if (id === 'env-outer') return outer
          if (id === 'env-inner') return inner
          throw new Error('EnvironmentUnknownError')
        },
      },
      list: () => [
        { id: 'ws-broken', defaultEnvironmentId: 'env-missing' },
        { id: 'ws-outer', defaultEnvironmentId: 'env-outer' },
        { id: 'ws-inner', defaultEnvironmentId: 'env-inner' },
      ],
    }
    const ctx = {
      get(name) {
        if (name === 'workspaceRegistry') return registry
        if (name === 'workingDirectory') return { get: session => session.header.cwd }
        return undefined
      },
    }
    const children = { get: () => undefined }
    const atInner = { id: 'a', session: { header: { cwd: path.join(inner, 'src') } } }
    const atOuter = { id: 'b', session: { header: { cwd: path.join(outer, 'docs') } } }

    assert.equal(workspacePathForAgent(ctx, atInner, children), path.resolve(inner))
    assert.equal(workspacePathForAgent(ctx, atOuter, children), path.resolve(outer))

    // A persisted child mapping wins over the live working directory.
    const mapped = { get: id => (id === 'a' ? { agent: 'reviewer', workspacePath: path.resolve(outer) } : undefined) }
    assert.equal(workspacePathForAgent(ctx, atInner, mapped), path.resolve(outer))

    // Legacy path-only Workspace entities still resolve.
    const legacyCtx = {
      get(name) {
        return name === 'workspaceRegistry' ? { list: () => [{ path: inner }] } : undefined
      },
    }
    assert.equal(workspacePathForAgent(legacyCtx, atInner, children), path.resolve(inner))
  } finally {
    cleanup(root)
  }
})
