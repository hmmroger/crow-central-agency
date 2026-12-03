import { randomUUID, type UUID } from "node:crypto";
import { query as sdkQuery } from "@anthropic-ai/claude-agent-sdk";
import type {
  CanUseTool,
  HookEvent,
  HookCallbackMatcher,
  SyncHookJSONOutput,
  HookInput,
  Query,
  McpServerConfig,
  SDKUserMessage,
  ThinkingConfig,
} from "@anthropic-ai/claude-agent-sdk";
import {
  AGENT_COMMAND,
  ASK_USER_QUESTION_TOOL_NAME,
  AskUserQuestionSchema,
  MESSAGE_SOURCE_TYPE,
  modelSupportsAdaptiveThinking,
  resolveModel,
  THINKING_MODE,
  type AgentCommand,
  type AgentThinkingConfig,
} from "@crow-central-agency/shared";
import { AgentRunner } from "./agent-runner.js";
import { partitionAllowRules } from "./claude-code-allow-partition.js";
import { PermissionRuleSet } from "./permission-rule/rule-set.js";
import { SUBCOMMAND_MATCH_MODE } from "./permission-rule/command-decomposition.js";
import { resolveRulesToPersist } from "../services/runtime/permission-rule-override.js";
import { processStream } from "./stream-processor.js";
import { parseToolActivity } from "./tool-activity-parser.js";
import { env } from "../config/env.js";
import { DEFAULT_PERMISSION_DENY_MESSAGE } from "../config/constants.js";
import { logger } from "../utils/logger.js";
import { userMessageForAgent } from "../utils/message-template.js";
import { AsyncInputChannel } from "../utils/async-input-channel.js";
import {
  AGENT_STREAM_EVENT_TYPE,
  type AgentRunQueryRequest,
  type AgentStreamEvent,
  type OOBStreamEventCallback,
  type PermissionRequestCallback,
  type QuestionRequestCallback,
} from "./agent-runner.types.js";
import type { AgentRegistry } from "../services/agent-registry.js";
import type { CrowMcpManager } from "../mcp/crow-mcp-manager.js";
import type { SensorManager } from "../sensors/sensor-manager.js";
import type { AgentCircleManager } from "../services/agent-circle-manager.js";
import type { FragmentManager } from "../services/fragment/fragment-manager.js";
import type { CrowMcpServerConfig } from "../mcp/crow-mcp-manager.types.js";
import { toClaudeServer, toClaudeTransport } from "../mcp/claude-mcp-adapter.js";

const log = logger.child({ context: "claude-code-agent-runner" });

/** Maps an agent command to the slash command prompt the Claude SDK interprets. */
const CLAUDE_COMMAND_PROMPT: Record<AgentCommand, string> = {
  [AGENT_COMMAND.COMPACT]: "/compact",
};

/** Build the slash-command prompt for a command turn, appending any operator steering text. */
function buildClaudeCommandPrompt(command: AgentCommand, steering: string): string {
  const slash = CLAUDE_COMMAND_PROMPT[command];
  const trimmed = steering.trim();
  return trimmed ? `${slash} ${trimmed}` : slash;
}

/**
 * Maps the agent's thinking config to the SDK `thinking` option. An unset config defaults to the
 * model's natural mode — adaptive for adaptive-capable models, otherwise enabled — both summarized;
 * budget applies only to enabled mode; disabled stays bare.
 */
function buildThinkingOption(
  config: AgentThinkingConfig | undefined,
  supportsAdaptiveThinking: boolean
): ThinkingConfig {
  const mode = config ? config.mode : supportsAdaptiveThinking ? THINKING_MODE.ADAPTIVE : THINKING_MODE.ENABLED;
  if (mode === THINKING_MODE.ENABLED) {
    return config?.budget
      ? { type: "enabled", budgetTokens: config.budget, display: "summarized" }
      : { type: "enabled", display: "summarized" };
  }

  if (mode === THINKING_MODE.ADAPTIVE) {
    return { type: "adaptive", display: "summarized" };
  }

  return { type: "disabled" };
}

/**
 * Claude Code agent runner. Translates a provider-agnostic AgentRunQueryRequest into a
 * `@anthropic-ai/claude-agent-sdk` query, drives the SDK stream through the shared stream
 * processor, and delivers injected messages live through the query's streamed input. The base class
 * owns status, the abort signal, and ABORTED/ERROR synthesis.
 */
export class ClaudeCodeAgentRunner extends AgentRunner {
  private query?: Query;
  private inputChannel?: AsyncInputChannel<SDKUserMessage>;
  private inputTimezone?: string;

  constructor(
    agentId: string,
    registry: AgentRegistry,
    mcpManager: CrowMcpManager,
    sensorManager: SensorManager,
    circleManager: AgentCircleManager,
    fragmentManager: FragmentManager,
    private readonly permissionRequestHandler: PermissionRequestCallback,
    private readonly questionRequestHandler: QuestionRequestCallback,
    private readonly oobEventCallback: OOBStreamEventCallback
  ) {
    super(agentId, registry, mcpManager, sensorManager, circleManager, fragmentManager);
  }

  protected async *runProviderQuery(request: AgentRunQueryRequest): AsyncGenerator<AgentStreamEvent, void, unknown> {
    const { message, messageId, messageSource, instructionReminder, timezone } = request;
    const inputChannel = new AsyncInputChannel<SDKUserMessage>();
    const firstMessage = this.toSdkUserMessage(
      messageSource.sourceType === MESSAGE_SOURCE_TYPE.COMMAND
        ? buildClaudeCommandPrompt(messageSource.command, message)
        : userMessageForAgent(new Date(), message, timezone, instructionReminder)
    );
    inputChannel.push(messageId ? { ...firstMessage, uuid: messageId } : firstMessage);

    this.inputChannel = inputChannel;
    this.inputTimezone = timezone;
    try {
      yield* this.streamQuery(request, inputChannel);
    } finally {
      inputChannel.close();
      this.inputChannel = undefined;
      this.inputTimezone = undefined;
    }
  }

  protected cancelProviderQuery(): void {
    this.inputChannel?.close();
    this.query?.close();
  }

  protected deliverLiveMessage(text: string): UUID | undefined {
    const uuid = randomUUID();
    const isAccepted = this.inputChannel?.push({
      ...this.toSdkUserMessage(userMessageForAgent(new Date(), text, this.inputTimezone)),
      priority: "next",
      origin: { kind: "human" },
      uuid,
    });

    return isAccepted ? uuid : undefined;
  }

  private async *streamQuery(
    request: AgentRunQueryRequest,
    inputChannel: AsyncInputChannel<SDKUserMessage>
  ): AsyncGenerator<AgentStreamEvent, void, unknown> {
    const { agentConfig, cwd, systemPrompt, serverConfigs, sessionId, abortController } = request;
    const mcpServers = await this.buildMcpServers(serverConfigs);
    // auto approve internal tools and filter out from discovered tools list
    const internalMcpPrefixes = serverConfigs
      .filter((server) => server.kind === "internal" && server.isAutoApproved)
      .map((server) => server.mcpToolPrefix);
    const systemPromptOption = systemPrompt
      ? agentConfig.excludeClaudeCodeSystemPrompt
        ? { type: "custom" as const, prompt: systemPrompt, snapshot: false }
        : { type: "preset" as const, preset: "claude_code" as const, append: systemPrompt, snapshot: false }
      : undefined;

    const toolsOption =
      agentConfig.toolConfig.mode === "restricted"
        ? agentConfig.toolConfig.tools
        : { type: "preset" as const, preset: "claude_code" as const };
    const persistSession = agentConfig.persistSession === false ? false : true;
    const thinkingOption = buildThinkingOption(
      agentConfig.thinkingConfig,
      modelSupportsAdaptiveThinking(agentConfig.model)
    );
    // A configured token threshold turns on auto-compaction with that context window; unset leaves
    // the SDK's own default behavior untouched.
    const autoCompactTokensThreshold = agentConfig.contextAutoCompactionConfig?.tokensThreshold;
    const compactionSettings =
      autoCompactTokensThreshold !== undefined
        ? { autoCompactEnabled: true, autoCompactWindow: autoCompactTokensThreshold }
        : undefined;

    // Specifier rules our matcher can't yet evaluate (path/domain globs on non-command tools) go
    // back to Claude-native allowedTools — the reference matcher — while everything else stays in
    // our set. Interim bridge for the D5 gap; empties once the real strategies land.
    const { ownedByMatcher, delegatedToNative } = partitionAllowRules(agentConfig.toolConfig.autoApprovedTools ?? []);

    const queryInstance = sdkQuery({
      prompt: inputChannel,
      options: {
        cwd,
        model: resolveModel(agentConfig.model),
        effort: agentConfig.effort,
        thinking: thinkingOption,
        resume: persistSession ? sessionId : undefined,
        settings: { syncClaudeAiSkills: false, syncClaudeAiPlugins: false, ...compactionSettings },
        systemPrompt: systemPromptOption,
        abortController,
        includePartialMessages: true,
        permissionMode: agentConfig.permissionMode,
        tools: toolsOption,
        allowedTools: delegatedToNative.length > 0 ? delegatedToNative : undefined,
        disallowedTools: agentConfig.toolConfig.disallowedTools,
        canUseTool: this.buildCanUseTool(
          new PermissionRuleSet([...ownedByMatcher, ...internalMcpPrefixes.map((prefix) => `${prefix}*`)]),
          new PermissionRuleSet(agentConfig.toolConfig.disallowedTools ?? []),
          sessionId ?? ""
        ),
        settingSources: agentConfig.settingSources,
        mcpServers,
        strictMcpConfig: agentConfig.isSystemAgent || !env.CLAUDE_USE_ALL_MCP_CONFIG ? true : undefined,
        persistSession,
        agentProgressSummaries: true,
        pathToClaudeCodeExecutable: env.CLAUDE_CLI_PATH,
        toolConfig: {
          askUserQuestion: { previewFormat: "html" },
        },
        hooks: this.buildSdkHooks(),
      },
    });

    this.query = queryInstance;
    try {
      // Read to the stream's end: a message accepted just before the channel closed can add a turn.
      let reportedCostUsd = 0;
      for await (const agentStreamEvent of processStream(this.agentId, queryInstance, internalMcpPrefixes)) {
        if (agentStreamEvent.type !== AGENT_STREAM_EVENT_TYPE.DONE) {
          yield agentStreamEvent;
          continue;
        }

        inputChannel.close();
        const usage = agentStreamEvent.usage;
        if (!usage) {
          yield agentStreamEvent;
          continue;
        }

        // The SDK reports cost cumulatively across a streamed query's turns.
        const turnCostUsd = Math.max(0, usage.totalCostUsd - reportedCostUsd);
        yield { ...agentStreamEvent, usage: { ...usage, totalCostUsd: turnCostUsd } };
        reportedCostUsd = Math.max(reportedCostUsd, usage.totalCostUsd);
      }
    } catch (error) {
      log.error(
        { agentId: this.agentId, error: error instanceof Error ? error.message : String(error) },
        "Agent stream processing failed"
      );
    } finally {
      this.query = undefined;
    }
  }

  private toSdkUserMessage(text: string): SDKUserMessage {
    return {
      type: "user",
      message: { role: "user", content: [{ type: "text", text }] },
      parent_tool_use_id: null,
    };
  }

  private buildCanUseTool(
    permissionRules: PermissionRuleSet,
    disallowedRules: PermissionRuleSet,
    sessionId: string
  ): CanUseTool {
    return async (toolName, input, options) => {
      // AskUserQuestion is a clarification pause, not a permission gate: park the query on the user
      // and resume with the assembled answer. Branch before the auto-approve/permission path.
      if (toolName === ASK_USER_QUESTION_TOOL_NAME) {
        const { questions } = AskUserQuestionSchema.parse(input);
        const updatedInput = await this.questionRequestHandler(this.agentId, options.toolUseID, questions);
        return { behavior: "allow" as const, updatedInput, toolUseID: options.toolUseID };
      }

      // The SDK's native deny list can't read specifiers on our strategy-owned tools (e.g. note ids).
      if (disallowedRules.matches(toolName, input, SUBCOMMAND_MATCH_MODE.ANY)) {
        log.info({ agentId: this.agentId, toolName, input }, "tool use auto-deny");
        return { behavior: "deny" as const, message: DEFAULT_PERMISSION_DENY_MESSAGE, toolUseID: options.toolUseID };
      }

      // Our set is the sole approve authority (config approvals + internal-MCP prefixes seeded at
      // construction, plus this run's allow_always additions), matched via the registry so command
      // tools match on their command while other tools keep the whole-name behavior.
      if (permissionRules.matches(toolName, input)) {
        log.info({ agentId: this.agentId, toolName, input }, "tool use auto-approved");
        return { behavior: "allow" as const, updatedInput: input, toolUseID: options.toolUseID };
      }

      // Compute the diff-aware rule(s) once against the set: shipped for the preview and reused
      // verbatim on allow_always, so what's shown equals what's persisted.
      const rulesToPersist = permissionRules.deriveNewRules(toolName, input);

      const result = await this.permissionRequestHandler(
        this.agentId,
        toolName,
        input,
        options.toolUseID,
        rulesToPersist,
        options.decisionReason
      );

      const rulesToApply = resolveRulesToPersist(result.rules, rulesToPersist);
      if (result.behavior === "allow_always" && rulesToApply.length > 0) {
        // Add to the set so later same-session calls auto-approve and later previews diff these out.
        // A read-only/unparseable/fully-covered command yields none.
        permissionRules.add(rulesToApply);
        this.oobEventCallback({
          type: AGENT_STREAM_EVENT_TYPE.TOOL_AUTO_APPROVED,
          agentId: this.agentId,
          sessionId,
          rules: rulesToApply,
        });
      }

      if (result.behavior === "allow" || result.behavior === "allow_always") {
        return { behavior: "allow" as const, updatedInput: result.updatedInput || input, toolUseID: options.toolUseID };
      }

      return {
        behavior: "deny" as const,
        message: result.message ?? DEFAULT_PERMISSION_DENY_MESSAGE,
        toolUseID: options.toolUseID,
      };
    };
  }

  /** Build MCP servers for a query — only includes servers the agent has access to */
  private async buildMcpServers(serverConfigs: CrowMcpServerConfig[]): Promise<Record<string, McpServerConfig>> {
    const servers: Record<string, McpServerConfig> = {};
    for (const config of serverConfigs) {
      servers[config.name] =
        config.kind === "internal" ? toClaudeServer(config.name, config.tools) : toClaudeTransport(config.transport);
    }

    return servers;
  }

  private buildSdkHooks(): Partial<Record<HookEvent, HookCallbackMatcher[]>> {
    const systemToolUseHookHandler = this.getSystemToolUseHookHandler();

    return {
      SubagentStart: [
        {
          hooks: [
            async (input) => {
              try {
                if (input.hook_event_name === "SubagentStart") {
                  this.oobEventCallback({
                    type: AGENT_STREAM_EVENT_TYPE.ACTIVITY,
                    agentId: this.agentId,
                    sessionId: input.session_id,
                    activity: "Agent",
                    description: `Subagent started: ${input.agent_type}`,
                    subAgentId: input.agent_id,
                  });
                }
              } catch (error) {
                log.warn({ agentId: this.agentId, error }, "SubagentStart hook callback event failed");
              }

              return { continue: true };
            },
          ],
        },
      ],
      SubagentStop: [
        {
          hooks: [
            async (input) => {
              try {
                if (input.hook_event_name === "SubagentStop") {
                  this.oobEventCallback({
                    type: AGENT_STREAM_EVENT_TYPE.ACTIVITY,
                    agentId: this.agentId,
                    sessionId: input.session_id,
                    activity: "Agent",
                    description: `Subagent completed: ${input.agent_type}`,
                    subAgentId: input.agent_id,
                  });
                }
              } catch (error) {
                log.warn({ agentId: this.agentId, error }, "SubagentStop hook callback event failed");
              }

              return { continue: true };
            },
          ],
        },
      ],
      PreToolUse: [
        {
          hooks: [systemToolUseHookHandler],
        },
      ],
    };
  }

  private getSystemToolUseHookHandler(): (input: HookInput) => Promise<SyncHookJSONOutput> {
    return async (input) => {
      try {
        if (input.hook_event_name === "PreToolUse") {
          const description = parseToolActivity(input.tool_name, input.tool_input);
          this.oobEventCallback({
            type: AGENT_STREAM_EVENT_TYPE.TOOL_USE,
            agentId: this.agentId,
            sessionId: input.session_id,
            toolName: input.tool_name,
            input: input.tool_input,
            description,
            subAgentId: input.agent_id,
          });
        }
      } catch (error) {
        log.warn({ agentId: this.agentId, error }, "PreToolUse hook broadcast failed");
      }

      return { continue: true };
    };
  }
}
