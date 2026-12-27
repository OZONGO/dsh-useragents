/**
 * `dsh-useragents` Host half: Markdown-defined subagents, discovery and
 * delegation tools, child runtime application, and the settings Remote.
 *
 * @module dsh-useragents
 */

import { randomUUID } from 'node:crypto'
import { defineTool, ToolContextUnavailableError } from '@deepseek-ai/dsh-tools'
import { dshHomePath, dshPath } from '@deepseek-ai/dsh-home-paths'
import { FIELD_DOCS } from './constants.js'
import { resolveEffectiveAgent, resolveEffectiveAgents } from './agents/registry.js'
import { stringifyFrontmatter } from './agents/markdown.js'
import { applyDefinition, buildAgentOptions, computeMaxDepth } from './agents/runtime.js'
import { ChildrenStore } from './agents/children.js'
import { workspaceAgentsDir, workspacePathForAgent } from './agents/workspace.js'
import { mountUseragentsRemote } from './remote.js'

export const name = 'dsh-useragents'
export const inject = ['tools', 'subagents', 'systemPrompt']

const LIST_USERAGENTS_DESCRIPTION = 'List the user-defined subagents available to this agent, with field definitions and each subagent\'s effective YAML frontmatter. Call this before subagent_user when you do not know which subagents exist or what their definitions mean.'

const SUBAGENT_USER_DESCRIPTION = 'Delegate a task to a user-defined subagent from .dsh/agents. Call list_useragents first if you do not know which subagents are available. Starts an independently managed subagent and returns its name immediately; the completion notice arrives later. Use send_message to continue the child.'

function effectiveFrontmatter(def) {
  return {
    name: def.name,
    description: def.description,
    context: def.context,
    ...(def.provider !== undefined ? { provider: def.provider } : {}),
    model: def.model,
    ...(def.reasoningEffort !== undefined ? { reasoningEffort: def.reasoningEffort } : {}),
    ...(def.maxTokens !== undefined ? { maxTokens: def.maxTokens } : {}),
    tools: def.tools,
    disallowedTools: Array.isArray(def.disallowedTools) ? [...def.disallowedTools] : [],
    delegate: def.delegate,
    agentsMd: def.agentsMd,
    enabled: def.enabled,
    order: def.order,
  }
}

function renderUseragents(value) {
  const lines = ['Field definitions:']
  for (const doc of value.fieldDocs) {
    lines.push(`- ${doc.field}: ${doc.meaning}`)
  }
  lines.push('Available subagents:')
  if (value.agents.length === 0) {
    lines.push('(none)')
  }
  for (const entry of value.agents) {
    lines.push(`scope: ${entry.scope}`)
    lines.push('---')
    lines.push(stringifyFrontmatter(entry.frontmatter))
    lines.push('---')
  }
  return lines.join('\n')
}

function warn(ctx, message) {
  if (typeof ctx.logger?.warn === 'function') ctx.logger.warn(message)
  else console.warn(`[dsh-useragents] ${message}`)
}

/**
 * Register the two model-facing tools.
 * @param {object} ctx - host plugin context.
 * @param {{ userAgentsDir: string, children: ChildrenStore }} deps - shared state.
 */
function registerTools(ctx, deps) {
  const { userAgentsDir, children } = deps

  const listUseragents = defineTool({
    name: 'list_useragents',
    description: LIST_USERAGENTS_DESCRIPTION,
    parameters: {},
    host: 'independent',
    isConcurrencySafe: () => true,
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          fieldDocs: {
            type: 'array',
            required: true,
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                field: { type: 'string', required: true },
                meaning: { type: 'string', required: true },
              },
            },
          },
          agents: {
            type: 'array',
            required: true,
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                scope: { type: 'string', required: true },
                frontmatter: { type: 'object', required: true, additionalProperties: true },
              },
            },
          },
        },
      },
      render: (_args, value) => [{ type: 'text', text: renderUseragents(value) }],
    },
    async execute(_args, exec) {
      const caller = exec.agent
      if (!caller) {
        throw new ToolContextUnavailableError('list_useragents requires a calling agent (exec.agent was undefined)')
      }
      const workspacePath = workspacePathForAgent(ctx, caller, children)
      const { agents } = resolveEffectiveAgents({
        userDir: userAgentsDir,
        workspaceDir: workspacePath ? workspaceAgentsDir(workspacePath) : undefined,
      })
      const available = agents.filter(agent => agent.enabled === true)
      return {
        fieldDocs: FIELD_DOCS.map(doc => ({ field: doc.field, meaning: doc.meaning })),
        agents: available.map(agent => ({
          scope: agent.scope,
          frontmatter: effectiveFrontmatter(agent),
        })),
      }
    },
  })

  const subagentUser = defineTool({
    name: 'subagent_user',
    description: SUBAGENT_USER_DESCRIPTION,
    parameters: {
      agent: {
        type: 'string',
        required: true,
        description: 'Name of an enabled user-defined subagent.',
      },
      description: {
        type: 'string',
        required: true,
        description: 'A short (3-5 word) description of the delegated task, for display.',
      },
      prompt: {
        type: 'string',
        required: true,
        description: 'The complete, self-contained task for the subagent.',
      },
      name: {
        type: 'string',
        description: 'Optional short name for the subagent, unique among the subagents you create: lower-case letters, digits, and hyphens, starting with a letter, at most 32 characters; lead is reserved for the root agent. Omitted names default to agent-1, agent-2, and so on.',
      },
    },
    host: 'independent',
    isConcurrencySafe: () => true,
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          kind: { type: 'string', required: true, const: 'activation' },
          name: { type: 'string', required: true },
        },
      },
      render: (_args, value) => [{ type: 'text', text: `started subagent ${value.name}` }],
      presentationMeta: (_args, value) => ({ kind: value.kind, name: value.name }),
    },
    async execute(args, exec) {
      const parent = exec.agent
      if (!parent) {
        throw new ToolContextUnavailableError('subagent_user requires a calling agent (exec.agent was undefined)')
      }
      const workspacePath = workspacePathForAgent(ctx, parent, children)
      const { agents } = resolveEffectiveAgents({
        userDir: userAgentsDir,
        workspaceDir: workspacePath ? workspaceAgentsDir(workspacePath) : undefined,
      })
      const available = agents.filter(agent => agent.enabled === true)
      const def = available.find(agent => agent.name === args.agent)
      if (def === undefined) {
        const names = available.map(agent => agent.name)
        throw new Error(
          `Subagent "${args.agent}" is not available. Available subagents: ${names.length > 0 ? names.join(', ') : '(none)'}. `
          + 'Call list_useragents to see available subagents and their definitions.',
        )
      }

      const provider = def.context === 'fork' ? 'fork' : 'spawn'
      const agentOptions = buildAgentOptions(def)
      const maxDepth = computeMaxDepth(ctx, parent, def)
      const childId = randomUUID()
      const entry = {
        agent: def.name,
        ...(workspacePath !== undefined ? { workspacePath } : {}),
        createdAt: new Date().toISOString(),
      }

      children.set(childId, entry)
      try {
        await children.persist()
      } catch (error) {
        children.delete(childId)
        throw error
      }

      try {
        const started = await ctx.subagents.startActivation({
          provider,
          childId,
          label: `${def.name}: ${args.description}`,
          ...(args.name === undefined ? {} : { name: args.name }),
          prompt: [{ type: 'text', text: args.prompt }],
          parent,
          signal: exec.signal,
          delivery: 'parent',
          ...(agentOptions === undefined ? {} : { agentOptions }),
          ...(maxDepth === undefined ? {} : { maxDepth }),
        })
        return { kind: 'activation', name: started.name }
      } catch (error) {
        children.delete(childId)
        try {
          await children.persist()
        } catch {
          /* keep the original startup error */
        }
        throw error
      }
    },
  })

  ctx.effect(() => ctx.tools.register(listUseragents), 'dsh-useragents: list_useragents')
  ctx.effect(() => ctx.tools.register(subagentUser), 'dsh-useragents: subagent_user')
}

/**
 * Plugin entry.
 * @param {object} ctx - host plugin context.
 * @returns {Promise<void>} resolves after startup loading and registrations.
 */
export async function apply(ctx) {
  const userAgentsDir = dshHomePath('agents')
  const children = new ChildrenStore(dshPath('state', 'dsh-useragents', 'children.json'))

  await children.load()
  if (children.loadError !== undefined) {
    warn(ctx, `could not read child mapping (${children.file}): ${children.loadError?.message ?? children.loadError}`)
  }

  registerTools(ctx, { userAgentsDir, children })

  /** @type {Map<string, () => void>} */
  const childCleanups = new Map()
  ctx.effect(() => () => {
    for (const dispose of childCleanups.values()) {
      try {
        dispose()
      } catch {
        /* best-effort cleanup */
      }
    }
    childCleanups.clear()
  }, 'dsh-useragents: child registrations')

  ctx.on('agent/created', async ({ agent }) => {
    const entry = children.get(agent.id)
    if (entry === undefined) return
    const workspaceDir = entry.workspacePath !== undefined ? workspaceAgentsDir(entry.workspacePath) : undefined
    const def = resolveEffectiveAgent({
      userDir: userAgentsDir,
      workspaceDir,
      name: entry.agent,
      includeDisabled: true,
    })
    if (def === undefined) return
    const dispose = applyDefinition(agent.ctx, def, {
      agent,
      warn: message => warn(ctx, message),
    })
    childCleanups.set(agent.id, dispose)
  })

  ctx.on('agent/disposed', ({ agent }) => {
    const dispose = childCleanups.get(agent.id)
    if (dispose === undefined) return
    childCleanups.delete(agent.id)
    try {
      dispose()
    } catch {
      /* best-effort cleanup */
    }
  })

  ctx.inject(['typert'], (scope) => {
    try {
      mountUseragentsRemote(scope, { userAgentsDir })
    } catch (error) {
      warn(ctx, `settings remote unavailable: ${error?.message ?? error}`)
    }
  })
}
