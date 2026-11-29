import { useQuery } from "@tanstack/react-query";
import { ENTITY_TYPE, type ArtifactMetadata, type EntityType } from "@crow-central-agency/shared";
import { fetchRaw } from "../../services/api-client.js";
import { agentKeys } from "../../services/query-keys.js";
import type { ApiError } from "../../services/api-client.types.js";

interface TextArtifactContent {
  type: "text";
  metadata: ArtifactMetadata;
  content: string;
}

export interface BinaryArtifactContent {
  type: "binary";
  filename: string;
  blobUrl: string;
  mimeType: string;
}

export type ArtifactContent = TextArtifactContent | BinaryArtifactContent;

const MARKDOWN_RENDERED_EXTENSIONS = new Set([".md", ".docx"]);

/** Fetched text that is shown as rendered markdown rather than raw */
export function isMarkdownRenderedContent(
  content: ArtifactContent | undefined,
  filename: string
): content is TextArtifactContent {
  if (content?.type !== "text") {
    return false;
  }

  const dotIndex = filename.lastIndexOf(".");
  return dotIndex !== -1 && MARKDOWN_RENDERED_EXTENSIONS.has(filename.slice(dotIndex).toLowerCase());
}

function getArtifactPath(entityType: EntityType, entityId: string, filename: string): string {
  const prefix = entityType === ENTITY_TYPE.AGENT ? "agents" : "circles";
  return `/${prefix}/${entityId}/artifacts/${encodeURIComponent(filename)}`;
}

/**
 * Fetch artifact file content via React Query.
 * Returns text content for text artifacts, or a blob URL for binary artifacts.
 */
export function useArtifactContentQuery(entityType: EntityType, entityId: string, filename: string) {
  return useQuery<ArtifactContent, ApiError>({
    queryKey: agentKeys.artifactContent(entityType, entityId, filename),
    gcTime: 0, // blob URLs are ephemeral — don't cache after unmount
    queryFn: async () => {
      const response = await fetchRaw(getArtifactPath(entityType, entityId, filename));
      if (!response.ok) {
        throw new Error(`Failed to fetch artifact: ${response.status}`);
      }

      const contentType = response.headers.get("content-type") ?? "";
      if (contentType.includes("application/json")) {
        const json = (await response.json()) as {
          success: boolean;
          data: { metadata: ArtifactMetadata; content: string };
        };
        return { type: "text", metadata: json.data.metadata, content: json.data.content };
      }

      const blob = await response.blob();
      return { type: "binary", filename, blobUrl: URL.createObjectURL(blob), mimeType: contentType };
    },
  });
}
