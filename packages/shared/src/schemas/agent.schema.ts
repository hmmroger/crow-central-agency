import { z } from "zod";
import { DiscordConfigSchema } from "./discord-config.schema.js";
import { SessionLabelSchema } from "./session-history.schema.js";
import { DayOfWeekSchema, SchedulerTimeSchema, TIME_MODE, TimeModeSchema } from "./scheduler.schema.js";

export const CLAUDE_MODELS = {
  HAIKU: "claude-haiku-5-5",
  HAIKU_4_5: "claude-haiku-4-5",
  SONNET: "claude-sonnet-5-6",
  SONNET_5_5: "claude-sonnet-5-5",
  SONNET_5: "claude-sonnet-5",
  SONNET_4_6: "claude-sonnet-4-6",
  SONNET_4_5: "claude-sonnet-4-5",
  OPUS: "claude-opus-5-6",
  OPUS_5_5: "claude-opus-5-5",
  OPUS_5: "claude-opus-5",
  OPUS_4_8: "claude-opus-4-8",
  OPUS_4_7: "claude-opus-4-7",
  OPUS_4_6: "claude-opus-4-6",
  OPUS_4_5: "claude-opus-4-5",
  FABLE: "claude-fable-5-2",
  FABLE_5_1: "claude-fable-5-1",
  FABLE_5: "claude-fable-5",
} as const;

export type ClaudeModel = (typeof CLAUDE_MODELS)[keyof typeof CLAUDE_MODELS];

export const GITHUB_COPILOT_MODELS = {
  AUTO: "auto",
  HAIKU: "claude-haiku-4.5",
  SONNET: "claude-sonnet-4.6",
  OPUS: "claude-opus-4.8",
  GPT_5_5: "gpt-5.5",
  GPT_5_4: "gpt-5.4",
  GPT_5_3_CODEX: "gpt-5.3-codex",
  GPT_5_4_MINI: "gpt-5.4-mini",
  GPT_5_MINI: "gpt-5-mini",
} as const;

export type GitHubCopilotModel = (typeof GITHUB_COPILOT_MODELS)[keyof typeof GITHUB_COPILOT_MODELS];

export const REASONING_EFFORT = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  XHIGH: "xhigh",
  MAX: "max",
} as const;

export type ReasoningEffort = (typeof REASONING_EFFORT)[keyof typeof REASONING_EFFORT];

export const ReasoningEffortSchema = z.enum([
  REASONING_EFFORT.LOW,
  REASONING_EFFORT.MEDIUM,
  REASONING_EFFORT.HIGH,
  REASONING_EFFORT.XHIGH,
  REASONING_EFFORT.MAX,
]);

export const THINKING_MODE = {
  ENABLED: "enabled",
  DISABLED: "disabled",
  ADAPTIVE: "adaptive",
} as const;

export const ThinkingModeSchema = z.enum([THINKING_MODE.ENABLED, THINKING_MODE.DISABLED, THINKING_MODE.ADAPTIVE]);

export type ThinkingMode = (typeof THINKING_MODE)[keyof typeof THINKING_MODE];

/** Extended-thinking control for Claude Code agents; budget applies only to `enabled` mode. */
export const AgentThinkingConfigSchema = z.object({
  mode: ThinkingModeSchema,
  budget: z.number().int().positive().optional(),
});

export type AgentThinkingConfig = z.infer<typeof AgentThinkingConfigSchema>;

/** A selectable agent model, surfaced to the editor's model picker. */
export const ModelOptionSchema = z.object({
  value: z.string(),
  label: z.string(),
  /** Reasoning effort levels the model supports; omitted when the model has no effort control. */
  supportedEfforts: z.array(ReasoningEffortSchema).optional(),
  supportsAdaptiveThinking: z.boolean().optional(),
});

export type ModelOption = z.infer<typeof ModelOptionSchema>;

export const CLAUDE_CODE_MODEL_OPTIONS: readonly ModelOption[] = [
  {
    value: CLAUDE_MODELS.SONNET,
    label: "Claude Sonnet 5.6",
    supportedEfforts: [
      REASONING_EFFORT.LOW,
      REASONING_EFFORT.MEDIUM,
      REASONING_EFFORT.HIGH,
      REASONING_EFFORT.XHIGH,
      REASONING_EFFORT.MAX,
    ],
    supportsAdaptiveThinking: true,
  },
  {
    value: CLAUDE_MODELS.SONNET_5_5,
    label: "Claude Sonnet 5.5",
    supportedEfforts: [
      REASONING_EFFORT.LOW,
      REASONING_EFFORT.MEDIUM,
      REASONING_EFFORT.HIGH,
      REASONING_EFFORT.XHIGH,
      REASONING_EFFORT.MAX,
    ],
    supportsAdaptiveThinking: true,
  },
  {
    value: CLAUDE_MODELS.SONNET_5,
    label: "Claude Sonnet 5",
    supportedEfforts: [
      REASONING_EFFORT.LOW,
      REASONING_EFFORT.MEDIUM,
      REASONING_EFFORT.HIGH,
      REASONING_EFFORT.XHIGH,
      REASONING_EFFORT.MAX,
    ],
    supportsAdaptiveThinking: true,
  },
  {
    value: CLAUDE_MODELS.SONNET_4_6,
    label: "Claude Sonnet 4.6",
    supportedEfforts: [REASONING_EFFORT.LOW, REASONING_EFFORT.MEDIUM, REASONING_EFFORT.HIGH, REASONING_EFFORT.MAX],
    supportsAdaptiveThinking: true,
  },
  {
    value: CLAUDE_MODELS.OPUS,
    label: "Claude Opus 5.6",
    supportedEfforts: [
      REASONING_EFFORT.LOW,
      REASONING_EFFORT.MEDIUM,
      REASONING_EFFORT.HIGH,
      REASONING_EFFORT.XHIGH,
      REASONING_EFFORT.MAX,
    ],
    supportsAdaptiveThinking: true,
  },
  {
    value: CLAUDE_MODELS.OPUS_5_5,
    label: "Claude Opus 5.5",
    supportedEfforts: [
      REASONING_EFFORT.LOW,
      REASONING_EFFORT.MEDIUM,
      REASONING_EFFORT.HIGH,
      REASONING_EFFORT.XHIGH,
      REASONING_EFFORT.MAX,
    ],
    supportsAdaptiveThinking: true,
  },
  {
    value: CLAUDE_MODELS.OPUS_5,
    label: "Claude Opus 5",
    supportedEfforts: [
      REASONING_EFFORT.LOW,
      REASONING_EFFORT.MEDIUM,
      REASONING_EFFORT.HIGH,
      REASONING_EFFORT.XHIGH,
      REASONING_EFFORT.MAX,
    ],
    supportsAdaptiveThinking: true,
  },
  {
    value: CLAUDE_MODELS.OPUS_4_8,
    label: "Claude Opus 4.8",
    supportedEfforts: [
      REASONING_EFFORT.LOW,
      REASONING_EFFORT.MEDIUM,
      REASONING_EFFORT.HIGH,
      REASONING_EFFORT.XHIGH,
      REASONING_EFFORT.MAX,
    ],
    supportsAdaptiveThinking: true,
  },
  {
    value: CLAUDE_MODELS.OPUS_4_7,
    label: "Claude Opus 4.7",
    supportedEfforts: [
      REASONING_EFFORT.LOW,
      REASONING_EFFORT.MEDIUM,
      REASONING_EFFORT.HIGH,
      REASONING_EFFORT.XHIGH,
      REASONING_EFFORT.MAX,
    ],
    supportsAdaptiveThinking: true,
  },
  {
    value: CLAUDE_MODELS.HAIKU,
    label: "Claude Haiku 5.5",
    supportedEfforts: [
      REASONING_EFFORT.LOW,
      REASONING_EFFORT.MEDIUM,
      REASONING_EFFORT.HIGH,
      REASONING_EFFORT.XHIGH,
      REASONING_EFFORT.MAX,
    ],
    supportsAdaptiveThinking: true,
  },
  { value: CLAUDE_MODELS.HAIKU_4_5, label: "Claude Haiku 4.5" },
  {
    value: CLAUDE_MODELS.FABLE,
    label: "Claude Fable 5.2",
    supportedEfforts: [
      REASONING_EFFORT.LOW,
      REASONING_EFFORT.MEDIUM,
      REASONING_EFFORT.HIGH,
      REASONING_EFFORT.XHIGH,
      REASONING_EFFORT.MAX,
    ],
    supportsAdaptiveThinking: true,
  },
  {
    value: CLAUDE_MODELS.FABLE_5_1,
    label: "Claude Fable 5.1",
    supportedEfforts: [
      REASONING_EFFORT.LOW,
      REASONING_EFFORT.MEDIUM,
      REASONING_EFFORT.HIGH,
      REASONING_EFFORT.XHIGH,
      REASONING_EFFORT.MAX,
    ],
    supportsAdaptiveThinking: true,
  },
  {
    value: CLAUDE_MODELS.FABLE_5,
    label: "Claude Fable 5",
    supportedEfforts: [
      REASONING_EFFORT.LOW,
      REASONING_EFFORT.MEDIUM,
      REASONING_EFFORT.HIGH,
      REASONING_EFFORT.XHIGH,
      REASONING_EFFORT.MAX,
    ],
    supportsAdaptiveThinking: true,
  },
];

/** Default model for new agents */
export const CLAUDE_DEFAULT_MODEL = CLAUDE_MODELS.SONNET;
export const COPILOT_DEFAULT_MODEL = GITHUB_COPILOT_MODELS.AUTO;

/**
 * Tool configuration modes for agent tool availability.
 */
export const TOOL_MODE = {
  /** All tools available - pass undefined to SDK */
  UNRESTRICTED: "unrestricted",
  /** User-selected tool subset - pass explicit string[] to SDK */
  RESTRICTED: "restricted",
} as const;

export type ToolMode = (typeof TOOL_MODE)[keyof typeof TOOL_MODE];

/** The SDK tool name used to launch a subagent */
export const SUBAGENT_TOOL_NAME = "Agent" as const;

/**
 * Builtin tool names for Claude Code agents.
 */
export const CLAUDE_CODE_TOOL = {
  ASK_USER_QUESTION: "AskUserQuestion",
  BASH: "Bash",
  CRON_CREATE: "CronCreate",
  CRON_DELETE: "CronDelete",
  CRON_LIST: "CronList",
  DESIGN_SYNC: "DesignSync",
  EDIT: "Edit",
  ENTER_PLAN_MODE: "EnterPlanMode",
  ENTER_WORKTREE: "EnterWorktree",
  EXIT_PLAN_MODE: "ExitPlanMode",
  EXIT_WORKTREE: "ExitWorktree",
  GLOB: "Glob",
  GREP: "Grep",
  LSP: "LSP",
  MONITOR: "Monitor",
  NOTEBOOK_EDIT: "NotebookEdit",
  POWER_SHELL: "PowerShell",
  PUSH_NOTIFICATION: "PushNotification",
  READ: "Read",
  REMOTE_TRIGGER: "RemoteTrigger",
  REPORT_FINDINGS: "ReportFindings",
  SCHEDULE_WAKEUP: "ScheduleWakeup",
  SEND_MESSAGE: "SendMessage",
  SKILL: "Skill",
  TASK: "Task",
  TASK_CREATE: "TaskCreate",
  TASK_GET: "TaskGet",
  TASK_LIST: "TaskList",
  TASK_OUTPUT: "TaskOutput",
  TASK_STOP: "TaskStop",
  TASK_UPDATE: "TaskUpdate",
  TOOL_SEARCH: "ToolSearch",
  WEB_FETCH: "WebFetch",
  WEB_SEARCH: "WebSearch",
  WORKFLOW: "Workflow",
  WRITE: "Write",
} as const;

/**
 * Builtin tool names for GitHub Copilot agents. Superset across platforms, models, and config:
 * the runtime swaps the shell family (bash on Linux/macOS, powershell on Windows) and the file-edit
 * tools (str_replace_editor vs create/edit/view vs apply_patch) per model, and surfaces web_search
 * only when config discovery is enabled. Agents may run on any of these, so all known names are listed.
 */
export const GITHUB_COPILOT_TOOL = {
  BASH: "bash",
  WRITE_BASH: "write_bash",
  READ_BASH: "read_bash",
  STOP_BASH: "stop_bash",
  LIST_BASH: "list_bash",
  POWER_SHELL: "powershell",
  WRITE_POWER_SHELL: "write_powershell",
  READ_POWER_SHELL: "read_powershell",
  STOP_POWER_SHELL: "stop_powershell",
  LIST_POWER_SHELL: "list_powershell",
  STR_REPLACE_EDITOR: "str_replace_editor",
  APPLY_PATCH: "apply_patch",
  VIEW: "view",
  CREATE: "create",
  EDIT: "edit",
  GREP: "grep",
  RG: "rg",
  GLOB: "glob",
  WEB_FETCH: "web_fetch",
  WEB_SEARCH: "web_search",
  READ_AGENT: "read_agent",
  LIST_AGENTS: "list_agents",
  SKILL: "skill",
  TASK: "task",
  SQL: "sql",
  REPORT_INTENT: "report_intent",
  ASK_USER: "ask_user",
  FETCH_COPILOT_CLI_DOCUMENTATION: "fetch_copilot_cli_documentation",
} as const;

/**
 * Default builtin tool catalog for Claude Code agents.
 */
export const DEFAULT_CLAUDE_CODE_AVAILABLE_TOOLS = Object.values(CLAUDE_CODE_TOOL);

/**
 * Default builtin tool catalog for GitHub Copilot agents.
 */
export const DEFAULT_GITHUB_COPILOT_AVAILABLE_TOOLS = Object.values(GITHUB_COPILOT_TOOL);

/**
 * Setting sources matching SDK SettingSource type.
 * Controls which SDK configuration sources are included in agent queries.
 */
export const SETTING_SOURCE = {
  USER: "user",
  PROJECT: "project",
  LOCAL: "local",
} as const;

export type SettingSource = (typeof SETTING_SOURCE)[keyof typeof SETTING_SOURCE];

/** Default setting sources for new agent creation */
export const DEFAULT_SETTING_SOURCES: SettingSource[] = [
  SETTING_SOURCE.USER,
  SETTING_SOURCE.PROJECT,
  SETTING_SOURCE.LOCAL,
];

/**
 * Permission modes matching SDK PermissionMode type.
 * Controls how tool permissions are handled during agent execution.
 */
export const PERMISSION_MODE = {
  DEFAULT: "default",
  ACCEPT_EDITS: "acceptEdits",
  BYPASS_PERMISSIONS: "bypassPermissions",
  PLAN: "plan",
  DONT_ASK: "dontAsk",
} as const;

export type PermissionMode = (typeof PERMISSION_MODE)[keyof typeof PERMISSION_MODE];

export const AGENT_TYPE = {
  CLAUDE_CODE: "CLAUDE_CODE",
  GITHUB_COPILOT: "GITHUB_COPILOT",
} as const;

export type AgentType = (typeof AGENT_TYPE)[keyof typeof AGENT_TYPE];

export const AgentTypeSchema = z.enum([AGENT_TYPE.CLAUDE_CODE, AGENT_TYPE.GITHUB_COPILOT]);

/** Default agent type applied when none is specified. */
export const DEFAULT_AGENT_TYPE = AGENT_TYPE.CLAUDE_CODE;

/** Default builtin tool catalog per provider, used to seed new agents and the editor's tool picker. */
export const DEFAULT_AVAILABLE_TOOLS_BY_TYPE: Record<AgentType, readonly string[]> = {
  [AGENT_TYPE.CLAUDE_CODE]: DEFAULT_CLAUDE_CODE_AVAILABLE_TOOLS,
  [AGENT_TYPE.GITHUB_COPILOT]: DEFAULT_GITHUB_COPILOT_AVAILABLE_TOOLS,
};

export const AgentIdSchema = z.uuid();

/** Maximum length of an agent name, enforced on the create/update input path. */
export const AGENT_NAME_MAX_LENGTH = 50;

/** Maximum number of time entries allowed in a loop config */
export const MAX_LOOP_TIMES = 6;

/** Loop configuration */
export const LoopConfigSchema = z.object({
  enabled: z.boolean().default(false),
  daysOfWeek: z.array(DayOfWeekSchema).default([]),
  timeMode: TimeModeSchema.default(TIME_MODE.EVERY),
  times: z.array(SchedulerTimeSchema).min(1).max(MAX_LOOP_TIMES).default([{}]),
  prompt: z.string(),
});

export type LoopConfig = z.infer<typeof LoopConfigSchema>;

export const ConfiguredFeedSchema = z.object({
  feedId: z.string(),
  isNotify: z.boolean().optional(),
});

export type ConfiguredFeed = z.infer<typeof ConfiguredFeedSchema>;

export const PermissionModeSchema = z.enum([
  PERMISSION_MODE.DEFAULT,
  PERMISSION_MODE.ACCEPT_EDITS,
  PERMISSION_MODE.BYPASS_PERMISSIONS,
  PERMISSION_MODE.PLAN,
  PERMISSION_MODE.DONT_ASK,
]);

export const SettingSourceSchema = z.enum([SETTING_SOURCE.USER, SETTING_SOURCE.PROJECT, SETTING_SOURCE.LOCAL]);

export const DiscoveredSkillSchema = z.object({
  name: z.string(),
  source: z.string(),
});

export type DiscoveredSkill = z.infer<typeof DiscoveredSkillSchema>;

/**
 * How a customize-config list is interpreted: block the selected items (newly discovered items are on),
 * or enable only the selected items (newly discovered items are off). Absent = disable selected.
 */
export const CONFIG_SELECTION_MODE = {
  DISABLE_SELECTED: "disable_selected",
  ENABLE_SELECTED: "enable_selected",
} as const;

export type ConfigSelectionMode = (typeof CONFIG_SELECTION_MODE)[keyof typeof CONFIG_SELECTION_MODE];

export const ConfigSelectionModeSchema = z.enum([
  CONFIG_SELECTION_MODE.DISABLE_SELECTED,
  CONFIG_SELECTION_MODE.ENABLE_SELECTED,
]);

export const SettingSourceConfigSchema = z.object({
  disableFileHooks: z.boolean().optional(),
  instructionSources: z.array(z.string()).optional(),
  disabledInstructionSources: z.array(z.string()).optional(),
  instructionSourceSelectionMode: ConfigSelectionModeSchema.optional(),
  enabledInstructionSources: z.array(z.string()).optional(),
  discoveredSkills: z.array(DiscoveredSkillSchema).optional(),
  disabledSkills: z.array(z.string()).optional(),
  skillSelectionMode: ConfigSelectionModeSchema.optional(),
  enabledSkills: z.array(z.string()).optional(),
});

export const SettingSourceConfigInputSchema = SettingSourceConfigSchema.omit({
  instructionSources: true,
  discoveredSkills: true,
});

/**
 * Tool configuration for agent
 */
export const ToolConfigSchema = z.object({
  mode: z.enum([TOOL_MODE.UNRESTRICTED, TOOL_MODE.RESTRICTED]).default(TOOL_MODE.UNRESTRICTED),
  tools: z.array(z.string()).optional(),
  autoApprovedTools: z.array(z.string()).optional(),
  disallowedTools: z.array(z.string()).optional(),
});

export type ToolConfig = z.infer<typeof ToolConfigSchema>;

export const AgentVoiceConfigSchema = z.object({
  voiceName: z.string().optional(),
  stylePrompt: z.string().optional(),
});

export type AgentVoiceConfig = z.infer<typeof AgentVoiceConfigSchema>;

/**
 * Bounds the Claude Code SDK enforces on its auto-compact window (`int().min(1e5).max(1e6)`);
 * out-of-range values are silently dropped by the SDK, so we validate against the same range.
 */
export const CLAUDE_AUTO_COMPACT_TOKENS_MIN = 100000;
export const CLAUDE_AUTO_COMPACT_TOKENS_MAX = 1000000;

/** GitHub Copilot's background-compaction threshold is a fraction (0-1) of the context window. */
export const COPILOT_AUTO_COMPACT_UTILIZATION_MAX = 1;

/**
 * Manual auto-compaction thresholds. `tokensThreshold` drives Claude Code (context token count),
 * `utilizationThreshold` drives GitHub Copilot (0-1 fraction of the context window). Each provider
 * reads only its own field; an unset config leaves the provider's default behavior in place.
 */
export const ContextAutoCompactionConfigSchema = z.object({
  tokensThreshold: z.number().int().min(CLAUDE_AUTO_COMPACT_TOKENS_MIN).max(CLAUDE_AUTO_COMPACT_TOKENS_MAX).optional(),
  utilizationThreshold: z.number().positive().max(COPILOT_AUTO_COMPACT_UTILIZATION_MAX).optional(),
});

export type ContextAutoCompactionConfig = z.infer<typeof ContextAutoCompactionConfigSchema>;

/**
 * Full agent configuration - persisted to disk in agents.json
 */
export const AgentConfigSchema = z.object({
  id: AgentIdSchema,
  type: AgentTypeSchema.default(DEFAULT_AGENT_TYPE),
  name: z.string().min(1).max(64),
  description: z.string().optional(),
  workspace: z.string().min(1).optional(),
  persona: z.string().optional(),
  model: z.string().default(CLAUDE_DEFAULT_MODEL),
  effort: ReasoningEffortSchema.optional(),
  thinkingConfig: AgentThinkingConfigSchema.optional(),
  contextAutoCompactionConfig: ContextAutoCompactionConfigSchema.optional(),
  permissionMode: PermissionModeSchema.default(PERMISSION_MODE.DEFAULT),
  settingSources: z.array(SettingSourceSchema).default([...DEFAULT_SETTING_SOURCES]),
  settingSourceConfig: SettingSourceConfigSchema.optional(),
  availableTools: z.array(z.string()).optional(),
  toolConfig: ToolConfigSchema.default({ mode: TOOL_MODE.UNRESTRICTED }),
  agentVoiceConfig: AgentVoiceConfigSchema.optional(),
  /** IDs of user-configured MCP servers enabled for this agent */
  mcpServerIds: z.array(z.string()).optional(),
  configuredFeeds: z.array(ConfiguredFeedSchema).optional(),
  /** Session, named by ledger label, that feed notifications run in; unset uses the active session */
  feedNotificationSessionName: SessionLabelSchema.optional(),
  sensorIds: z.array(z.string()).optional(),
  /** @deprecated Legacy agent loop. Read only by ScheduleManager.migrateAgentLoops; no write path remains. */
  loop: LoopConfigSchema.optional(),
  discordConfig: DiscordConfigSchema.optional(),
  persistSession: z.boolean().optional(),
  isPinned: z.boolean().optional(),
  excludeClaudeCodeSystemPrompt: z.boolean().optional(),
  enableGmailNotification: z.boolean().optional(),
  /** System agents are built-in and cannot be edited, deleted, or persisted */
  isSystemAgent: z.boolean().optional(),
  /** Background agents does not show up in the list */
  isBackgroundAgent: z.boolean().optional(),
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
});

export type AgentConfig = z.infer<typeof AgentConfigSchema>;

/**
 * Input for creating a new agent - only required fields
 */
export const CreateAgentInputSchema = z.object({
  type: AgentTypeSchema.default(DEFAULT_AGENT_TYPE),
  name: z.string().min(1).max(AGENT_NAME_MAX_LENGTH),
  description: z.string().optional(),
  workspace: z.string().min(1).optional(),
  persona: z.string().optional(),
  model: z.string().optional(),
  effort: ReasoningEffortSchema.optional(),
  thinkingConfig: AgentThinkingConfigSchema.optional(),
  contextAutoCompactionConfig: ContextAutoCompactionConfigSchema.optional(),
  permissionMode: PermissionModeSchema.optional(),
  settingSources: z.array(SettingSourceSchema).optional(),
  settingSourceConfig: SettingSourceConfigInputSchema.optional(),
  toolConfig: ToolConfigSchema.optional(),
  agentVoiceConfig: AgentVoiceConfigSchema.optional(),
  mcpServerIds: z.array(z.string()).optional(),
  configuredFeeds: z.array(ConfiguredFeedSchema).optional(),
  feedNotificationSessionName: SessionLabelSchema.optional(),
  sensorIds: z.array(z.string()).optional(),
  discordConfig: DiscordConfigSchema.optional(),
  excludeClaudeCodeSystemPrompt: z.boolean().optional(),
  enableGmailNotification: z.boolean().optional(),
  agentMd: z.string().optional(),
});

export type CreateAgentInput = z.infer<typeof CreateAgentInputSchema>;

/**
 * Input for updating an existing agent - all fields optional
 */
export const UpdateAgentInputSchema = z.object({
  name: z.string().min(1).max(AGENT_NAME_MAX_LENGTH).optional(),
  description: z.string().optional(),
  workspace: z.string().optional(),
  persona: z.string().optional(),
  model: z.string().optional(),
  effort: ReasoningEffortSchema.nullish(),
  thinkingConfig: AgentThinkingConfigSchema.nullish(),
  contextAutoCompactionConfig: ContextAutoCompactionConfigSchema.nullish(),
  permissionMode: PermissionModeSchema.optional(),
  settingSources: z.array(SettingSourceSchema).optional(),
  settingSourceConfig: SettingSourceConfigInputSchema.optional(),
  toolConfig: ToolConfigSchema.optional(),
  agentVoiceConfig: AgentVoiceConfigSchema.optional(),
  mcpServerIds: z.array(z.string()).optional(),
  configuredFeeds: z.array(ConfiguredFeedSchema).optional(),
  /** null clears the setting */
  feedNotificationSessionName: SessionLabelSchema.nullish(),
  sensorIds: z.array(z.string()).optional(),
  discordConfig: DiscordConfigSchema.optional(),
  isPinned: z.boolean().optional(),
  excludeClaudeCodeSystemPrompt: z.boolean().optional(),
  enableGmailNotification: z.boolean().optional(),
  agentMd: z.string().optional(),
});

export type UpdateAgentInput = z.infer<typeof UpdateAgentInputSchema>;

export const AgentConfigTemplateSchema = AgentConfigSchema.pick({
  type: true,
  description: true,
  workspace: true,
  persona: true,
  model: true,
  effort: true,
  thinkingConfig: true,
  contextAutoCompactionConfig: true,
  permissionMode: true,
  settingSources: true,
  availableTools: true,
  toolConfig: true,
  mcpServerIds: true,
  configuredFeeds: true,
  sensorIds: true,
}).extend({
  templateId: z.uuid(),
  templateName: z.string().min(1).max(64),
  agentMd: z.string().optional(),
});

export type AgentConfigTemplate = z.infer<typeof AgentConfigTemplateSchema>;
