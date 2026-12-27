import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { UseragentsService } from '../src/host/remote.js'

function makeRoot() {
  const base = path.join(process.cwd(), '.test-tmp')
  fs.mkdirSync(base, { recursive: true })
  return fs.mkdtempSync(path.join(base, 'remote-'))
}

function makeWorkspaceRegistry(workspaces, { legacy = false } = {}) {
  const environments = new Map(workspaces.map((workspacePath, index) => [`env-${index}`, workspacePath]))
  return {
    environments: {
      mainDirectory(id) {
        if (!environments.has(id)) {
          const error = new Error(`unknown environment ${id}`)
          error.name = 'EnvironmentUnknownError'
          throw error
        }
        return environments.get(id)
      },
    },
    list() {
      return workspaces.map((workspacePath, index) => (
        legacy
          ? { path: workspacePath, title: path.basename(workspacePath) }
          : {
              id: `ws-${index}`,
              defaultEnvironmentId: `env-${index}`,
              title: path.basename(workspacePath),
            }
      ))
    },
  }
}

function makeService(root, workspaces = [], registryOptions = {}) {
  const scope = {
    get(name) {
      if (name === 'workspaceRegistry') return makeWorkspaceRegistry(workspaces, registryOptions)
      return undefined
    },
  }
  const userAgentsDir = path.join(root, 'user', 'agents')
  return {
    service: new UseragentsService(scope, { userAgentsDir }),
    userAgentsDir,
  }
}

const input = (overrides = {}) => ({
  name: 'ua-smoke',
  description: 'Smoke test agent',
  systemPrompt: 'You are a smoke test agent.',
  context: 'fresh',
  model: 'inherit',
  tools: ['read'],
  disallowedTools: [],
  delegate: true,
  agentsMd: true,
  enabled: true,
  order: 100,
  ...overrides,
})

test('remote service: save, list, setEnabled, preview, rename, and delete', async () => {
  const root = makeRoot()
  try {
    const { service, userAgentsDir } = makeService(root)

    const initial = await service.list({ scope: 'user' })
    assert.deepEqual(initial.agents, [])

    const saved = await service.save({ scope: 'user', agent: input() })
    assert.equal(saved.agent.name, 'ua-smoke')
    assert.equal(saved.agent.scope, 'user')
    assert.equal(saved.agent.path, path.join(userAgentsDir, 'ua-smoke.md'))
    const fileText = fs.readFileSync(saved.agent.path, 'utf8')
    assert.ok(fileText.includes('name: ua-smoke'))
    assert.ok(fileText.includes('You are a smoke test agent.'))
    assert.ok(fileText.endsWith('\n'))

    // Unknown frontmatter fields survive a form save.
    fs.writeFileSync(saved.agent.path, fileText.replace('---\nname: ua-smoke', '---\nx-note: keep\nname: ua-smoke'), 'utf8')
    const edited = await service.save({
      scope: 'user',
      originalName: 'ua-smoke',
      agent: input({ description: 'Updated smoke agent', order: 120 }),
    })
    assert.ok(edited.agent.raw.includes('x-note: keep'))
    assert.ok(edited.agent.raw.includes('description: Updated smoke agent'))
    assert.ok(edited.agent.raw.includes('order: 120'))

    const listed = await service.list({ scope: 'user' })
    assert.equal(listed.agents.length, 1)
    assert.equal(listed.agents[0].description, 'Updated smoke agent')
    assert.equal(listed.agents[0].order, 120)

    // setEnabled edits only enabled and keeps x-note.
    const disabled = await service.setEnabled({ scope: 'user', name: 'ua-smoke', enabled: false })
    assert.equal(disabled.agent.enabled, false)
    const disabledText = fs.readFileSync(saved.agent.path, 'utf8')
    assert.ok(disabledText.includes('enabled: false'))
    assert.ok(disabledText.includes('x-note: keep'))

    // Preview is read-only and preserves unknown fields for an existing file.
    const preview = await service.preview({
      scope: 'user',
      originalName: 'ua-smoke',
      agent: input({ description: 'Preview description' }),
    })
    assert.ok(preview.raw.includes('x-note: keep'))
    assert.ok(preview.raw.includes('description: Preview description'))
    assert.ok(fs.readFileSync(saved.agent.path, 'utf8').includes('description: Updated smoke agent'))

    // Rename writes the new file and removes the old one.
    const renamed = await service.save({
      scope: 'user',
      originalName: 'ua-smoke',
      agent: input({ name: 'ua-smoke2', description: 'Renamed' }),
    })
    assert.equal(renamed.renamedFrom, 'ua-smoke')
    assert.equal(fs.existsSync(path.join(userAgentsDir, 'ua-smoke.md')), false)
    assert.equal(fs.existsSync(path.join(userAgentsDir, 'ua-smoke2.md')), true)

    // Creating a duplicate name is rejected; renaming onto an existing target is rejected.
    await assert.rejects(() => service.save({ scope: 'user', agent: input({ name: 'ua-smoke2' }) }), /already exists/)
    await service.save({ scope: 'user', agent: input({ name: 'ua-other' }) })
    await assert.rejects(
      () => service.save({ scope: 'user', originalName: 'ua-smoke2', agent: input({ name: 'ua-other' }) }),
      /already exists/,
    )

    // Delete is idempotent.
    assert.deepEqual(await service.delete({ scope: 'user', name: 'ua-smoke2' }), { deleted: true })
    assert.deepEqual(await service.delete({ scope: 'user', name: 'ua-smoke2' }), { deleted: true })
    assert.equal(fs.existsSync(path.join(userAgentsDir, 'ua-smoke2.md')), false)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('remote service: workspace scope validates registration and reports overrides', async () => {
  const root = makeRoot()
  try {
    const workspaceRoot = path.join(root, 'project')
    fs.mkdirSync(workspaceRoot, { recursive: true })
    const { service } = makeService(root, [workspaceRoot])

    await service.save({ scope: 'user', agent: input({ description: 'User version' }) })
    const saved = await service.save({
      scope: 'workspace',
      workspacePath: workspaceRoot,
      agent: input({ description: 'Workspace version', tools: ['glob'] }),
    })
    assert.equal(saved.agent.scope, 'workspace')
    assert.equal(saved.agent.overridesUser, true)
    assert.ok(saved.agent.path.startsWith(path.join(workspaceRoot, '.dsh', 'agents')))

    const listed = await service.list({ scope: 'workspace', workspacePath: workspaceRoot })
    assert.equal(listed.agents.length, 1)
    assert.equal(listed.agents[0].description, 'Workspace version')
    assert.equal(listed.agents[0].overridesUser, true)

    const userListed = await service.list({ scope: 'user' })
    assert.equal(userListed.agents[0].description, 'User version')

    await assert.rejects(
      () => service.list({ scope: 'workspace', workspacePath: path.join(root, 'unregistered') }),
      /not a registered workspace/,
    )
    await assert.rejects(() => service.list({ scope: 'workspace' }), /workspacePath is required/)
    await assert.rejects(() => service.list({ scope: 'other' }), /invalid scope/)

    // Without a registry, an existing absolute directory is accepted and a missing one is rejected.
    const fallbackScope = { get: () => undefined }
    const fallback = new UseragentsService(fallbackScope, { userAgentsDir: path.join(root, 'user', 'agents') })
    const emptyWorkspace = path.join(root, 'empty-project')
    fs.mkdirSync(emptyWorkspace, { recursive: true })
    const fallbackList = await fallback.list({ scope: 'workspace', workspacePath: emptyWorkspace })
    assert.deepEqual(fallbackList.agents, [])
    await assert.rejects(
      () => fallback.list({ scope: 'workspace', workspacePath: path.join(root, 'missing') }),
      /does not exist/,
    )
    await assert.rejects(
      () => fallback.list({ scope: 'workspace', workspacePath: 'relative/path' }),
      /absolute path/,
    )
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('remote service: workspace registry follows DSH 0.4 environments and tolerates legacy shapes', async () => {
  const root = makeRoot()
  try {
    const projectA = path.join(root, 'project-a')
    const projectB = path.join(root, 'project-b')
    fs.mkdirSync(projectA, { recursive: true })
    fs.mkdirSync(projectB, { recursive: true })

    // DSH 0.4 Workspace entities carry defaultEnvironmentId instead of path.
    const { service } = makeService(root, [projectA, projectB])
    const listedA = await service.list({ scope: 'workspace', workspacePath: projectA })
    assert.deepEqual(listedA.agents, [])
    const saved = await service.save({ scope: 'workspace', workspacePath: projectB, agent: input() })
    assert.equal(saved.agent.path, path.join(projectB, '.dsh', 'agents', 'ua-smoke.md'))

    // A workspace whose default environment cannot be read is not matched.
    const brokenScope = {
      get(name) {
        if (name !== 'workspaceRegistry') return undefined
        return {
          list: () => [{ id: 'ws-broken', defaultEnvironmentId: 'env-missing', title: 'broken' }],
          environments: { mainDirectory() { throw new Error('EnvironmentUnknownError') } },
        }
      },
    }
    const broken = new UseragentsService(brokenScope, { userAgentsDir: path.join(root, 'user', 'agents') })
    await assert.rejects(
      () => broken.list({ scope: 'workspace', workspacePath: projectA }),
      /not a registered workspace/,
    )

    // Legacy Workspace entities with `path` still resolve.
    const legacy = makeService(root, [projectA], { legacy: true })
    const legacyList = await legacy.service.list({ scope: 'workspace', workspacePath: projectA })
    assert.deepEqual(legacyList.agents, [])
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('remote service: model modes, fork lock, and diagnostics', async () => {
  const root = makeRoot()
  try {
    const { service, userAgentsDir } = makeService(root)

    const explicit = await service.save({
      scope: 'user',
      agent: input({
        name: 'ua-model',
        provider: 'magpie',
        model: 'workbuddy-ai/deepseek-v4.1-flash',
        reasoningEffort: 'high',
        maxTokens: 1024,
        context: 'fork',
        agentsMd: true,
      }),
    })
    assert.equal(explicit.agent.provider, 'magpie')
    assert.equal(explicit.agent.model, 'workbuddy-ai/deepseek-v4.1-flash')
    assert.equal(explicit.agent.reasoningEffort, 'high')
    assert.equal(explicit.agent.maxTokens, 1024)
    assert.equal(explicit.agent.context, 'fork')

    const inherit = await service.save({
      scope: 'user',
      originalName: 'ua-model',
      agent: input({ name: 'ua-model', model: 'inherit', context: 'fresh' }),
    })
    assert.equal(inherit.agent.model, 'inherit')
    assert.equal('provider' in inherit.agent, false)
    assert.ok(!inherit.agent.raw.includes('provider:'))

    await assert.rejects(
      () => service.save({ scope: 'user', agent: input({ name: 'ua-fork', context: 'fork', agentsMd: false }) }),
      /agentsMd must be true/,
    )

    // A hand-written fork + agentsMd:false file is a diagnostic and is not listed as an agent.
    fs.writeFileSync(
      path.join(userAgentsDir, 'ua-badfork.md'),
      '---\nname: ua-badfork\ndescription: bad fork\ncontext: fork\nagentsMd: false\n---\nbody\n',
      'utf8',
    )
    const listed = await service.list({ scope: 'user' })
    assert.equal(listed.agents.some(agent => agent.name === 'ua-badfork'), false)
    assert.ok(listed.diagnostics.some(diagnostic => diagnostic.code === 'fork-requires-agents-md'))
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})
