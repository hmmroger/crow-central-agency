/**
 * Application-level constants
 */

export const LLM_PROVIDER_TYPE = {
  ANTHROPIC: "ANTHROPIC",
  GOOGLE: "GOOGLE",
  OPENAI: "OPENAI",
  CUSTOM: "CUSTOM",
} as const;

/** User-Agent sent by backend HTTP clients */
export const HTTP_USER_AGENT = "CrowCentralAgency/1.0 (+https://github.com/hmmroger/crow-central-agency)";

/** Default permission timeout in milliseconds (2 minutes) */
export const PERMISSION_TIMEOUT_MS = 2 * 60 * 1000;

/** WebSocket heartbeat interval in milliseconds */
export const WS_HEARTBEAT_INTERVAL_MS = 30 * 1000;

/** Artifact timestamp window for inter-agent validation (5 minutes) */
export const ARTIFACT_TIMESTAMP_WINDOW_MS = 5 * 60 * 1000;

/** Max size of an uploaded file or artifact payload, shared by every multipart upload and the artifact PATCH body */
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

/** Default message sent to the agent when a tool permission is denied without a typed response */
export const DEFAULT_PERMISSION_DENY_MESSAGE = "Permission denied by user";

/** Denial reason used when an agent runs with permission prompting suppressed (Claude "dontAsk" mode). */
export const PERMISSION_USER_UNAVAILABLE_MESSAGE = "Permission denied: no user is available to approve this request";

/** Subdirectory name under CROW_SYSTEM_PATH for per-agent folders */
export const AGENTS_DIR_NAME = "agents";

/** Subdirectory name under CROW_SYSTEM_PATH for per-circle folders */
export const CIRCLES_DIR_NAME = "circles";

/** Subdirectory name under each agent's folder for artifact files */
export const AGENT_ARTIFACTS_DIR_NAME = "artifacts";

/** Subdirectory name under CROW_SYSTEM_PATH for per-session proprietary data (annotations, audio) */
export const SESSIONS_DIR_NAME = "sessions";

/** Subdirectory name under each session's folder for audio binaries associated with messages */
export const SESSION_AUDIO_DIR_NAME = "audio";

/** Filename for the per-agent instruction file */
export const AGENT_MD_FILENAME = "AGENT.md";

/** Filename for the per-agent message queue */
export const MESSAGE_QUEUE_FILENAME = "message-queue.json";

/** Subdirectory name under CROW_SYSTEM_PATH for the system agents' project */
export const SYSTEM_AGENTS_PROJECT_DIR_NAME = "system-project";

/** Default workspace directory for agents without an explicit workspace */
export const DEFAULT_PROJECT_DIR_NAME = "default-project";

/** Object store table name for agent reminders */
export const REMINDERS_STORE_TABLE = "reminders";

/** Object store table name for top-level schedules */
export const SCHEDULES_STORE_TABLE = "schedules";

export const CLIENT_STORE_TABLE = "client";
export const CLIENT_STORE_TIMEZONE_KEY = "timezone";
export const CLIENT_STORE_LOCATION_KEY = "location";

/** Environment variable the Copilot runtime reads for its home directory. */
export const COPILOT_HOME_ENV = "COPILOT_HOME";

/** Default Copilot home directory name under the user's home when COPILOT_HOME is unset. */
export const COPILOT_DEFAULT_HOME_DIR_NAME = ".copilot";

/** Subdirectory under the Copilot home holding user-level skills. */
export const COPILOT_SKILLS_DIR_NAME = "skills";

/** Header shown for a Copilot ask_user question. */
export const COPILOT_QUESTION_HEADER = "Question";

/** Max time a single graceful-shutdown step may run before it is abandoned. */
export const SHUTDOWN_STEP_TIMEOUT_MS = 5 * 1000;

/** Max total time for the whole graceful-shutdown sequence before forcing exit. */
export const SHUTDOWN_TOTAL_TIMEOUT_MS = 30 * 1000;
