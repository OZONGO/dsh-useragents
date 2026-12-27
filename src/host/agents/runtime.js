/**
 * Child runtime integration: persona, tool restrictions, AGENTS.md
 * suppression, model options, and delegation depth.
 *
 * @module dsh-useragents/agents/runtime
 */

import { PERSONA_PREFIX_SECTION } from '@deepseek-ai/dsh-system-prompt'
import { DELEGATION_TOOLS } from '../constants.js'

/**
 * Build the `agentOptions` override for one definition.
 *
 * - Explicit model: `{ provider, model, ...reasoningEffort, ...maxTokens }`.
 * - Follow the main conversation: only configured `reasoningEffort` /
 *   `maxTokens`; omitted entirely when neither is set.
 *
 * @param {object} def - normalized agent definition.
 * @returns {object | undefined} agent options, or undefined to omit.
 */
export function buildAgentOptions(def) {
  const explicit = def.model !== 'inherit'
  if (explicit) {
    return {
      provider: def.provider,
      model: def.model,
      ...(def.reasoningEffort ? { reasoningEffort: def.reasoningEffort } : {}),
      ...(def.maxTokens ? { maxTokens: def.maxTokens } : {}),
    }
  }
  const options = {
    ...(def.reasoningEffort ? { reasoningEffort: def.reasoningEffort } : {}),
    ...(def.maxTokens ? { maxTokens: def.maxTokens } : {}),
  }
  return Object.keys(options).length > 0 ? options : undefined
}

/**
 * Compute the absolute delegation-depth cap passed to `startActivation`.
 *
 * `delegate: false` tightens the cap to the child's own depth so the child
 * cannot delegate further; `delegate: true` still respects the Host setting.
 *
 * @param {object} ctx - host plugin context.
 * @param {object} parent - calling agent.
 * @param {object} def - normalized agent definition.
 * @returns {number | undefined} absolute depth cap.
 */
export function computeMaxDepth(ctx, parent, def) {
  const childDepth = (parent.session?.header?.delegationDepth ?? 0) + 1
  const hostMaxDepth = ctx.subagents.resolveMaxDepth()
  if (def.delegate === false) {
    return hostMaxDepth === undefined ? childDepth : Math.min(hostMaxDepth, childDepth)
  }
  return hostMaxDepth
}

/**
 * Apply a tool allowlist without letting one stale or unavailable tool name
 * fail the whole child startup.
 *
 * DSH 0.4 rejects `tools.restrict({ allow })` when a name is not inherited by
 * the scope. Names this child cannot see are dropped with a warning first, and
 * the remaining names still form the allowlist. When the tools service cannot
 * answer visibility, or the restriction still rejects, the allowlist is skipped
 * with a warning so the child can start.
 *
 * @param {object} tools - child tools service.
 * @param {string[]} names - configured allowlist.
 * @param {string} agentName - definition name, for diagnostics.
 * @param {object | undefined} agent - live child agent (scope key).
 * @param {(message: string) => void} warn - diagnostics sink.
 * @returns {(() => void) | undefined} restriction disposer, when applied.
 */
function restrictAllowlist(tools, names, agentName, agent, warn) {
  let allow = names
  if (agent !== undefined && typeof tools.getRegistration === 'function') {
    const known = []
    const missing = []
    for (const name of names) {
      let visible = false
      try {
        visible = tools.getRegistration(name, agent) !== undefined
      } catch {
        visible = false
      }
      if (visible) known.push(name)
      else missing.push(name)
    }
    if (missing.length > 0) {
      warn(`dsh-useragents: ignoring unavailable tool${missing.length > 1 ? 's' : ''} for "${agentName}": ${missing.join(', ')}`)
    }
    allow = known
  }
  try {
    return tools.restrict({ allow })
  } catch (error) {
    warn(`dsh-useragents: skipping tool allowlist for "${agentName}": ${error?.message ?? error}`)
    return undefined
  }
}

/**
 * Apply a definition to a child agent context.
 *
 * All registrations belong to `childCtx` and are removed when the child is
 * disposed. The returned disposer also lets the plugin release them on unload.
 *
 * @param {object} childCtx - child agent's scoped context.
 * @param {object} def - normalized agent definition.
 * @param {{ warn?: (message: string) => void, agent?: object }} [options] - diagnostics sink and live child agent.
 * @returns {() => void} disposer for every registration installed here.
 */
export function applyDefinition(childCtx, def, options = {}) {
  const warn = typeof options.warn === 'function' ? options.warn : () => {}
  const agent = options.agent
  const disposers = []

  const disposeAll = () => {
    for (const dispose of disposers.splice(0).reverse()) {
      try {
        dispose?.()
      } catch {
        /* best-effort cleanup */
      }
    }
  }

  try {
    const systemPrompt = typeof childCtx.get === 'function' ? childCtx.get('systemPrompt') : childCtx.systemPrompt
    if (systemPrompt && typeof systemPrompt.section === 'function') {
      disposers.push(systemPrompt.section({
        name: PERSONA_PREFIX_SECTION,
        order: systemPrompt.getSectionOrder('DEPLOYMENT_PERSONA_PREFIX'),
        text: def.systemPrompt,
        // User-authored Markdown is literal text; strict `{{variable}}`
        // interpolation would fail prompt assembly on a literal `{{`.
        interpolate: false,
      }))
    } else {
      warn(`dsh-useragents: child context has no systemPrompt service; skipping persona for "${def.name}"`)
    }

    const tools = typeof childCtx.get === 'function' ? childCtx.get('tools') : childCtx.tools
    if (tools && typeof tools.restrict === 'function') {
      if (def.tools !== '*') {
        const disposeAllow = restrictAllowlist(tools, def.tools, def.name, agent, warn)
        if (disposeAllow !== undefined) disposers.push(disposeAllow)
      }
      const deny = new Set(Array.isArray(def.disallowedTools) ? def.disallowedTools : [])
      if (def.delegate === false) {
        for (const tool of DELEGATION_TOOLS) deny.add(tool)
      }
      if (deny.size > 0) {
        disposers.push(tools.restrict({ deny: [...deny] }))
      }
    } else {
      warn(`dsh-useragents: child context has no tools service; skipping tool restrictions for "${def.name}"`)
    }

    if (def.agentsMd === false) {
      // Prepend so this waterfall wrapper sees the full decision, including the
      // AGENTS.md message inserted by the agent-instructions listener.
      disposers.push(childCtx.on('agent/pre-step', async (_payload, next) => {
        const decision = await next()
        if (decision.kind !== 'enter') return decision
        const messages = decision.messages.filter(message => message.source?.kind !== 'agent-instructions')
        return messages.length === decision.messages.length ? decision : { ...decision, messages }
      }, { prepend: true }))
    }
  } catch (error) {
    disposeAll()
    throw error
  }

  return disposeAll
}
