import { useEffect, type Ref } from "react";
import type { EntityType } from "@crow-central-agency/shared";
import { useArtifactContentQuery } from "../../../hooks/queries/use-artifact-content-query.js";
import type { BinaryArtifactContent } from "../../../hooks/queries/use-artifact-content-query.js";
import { ImageViewer } from "../../common/image-viewer.js";
import { AudioPlayer } from "../../common/audio-player.js";
import { PlainTextFindView } from "../../common/find/plain-text-find-view.js";
import { MarkdownArtifactView } from "./markdown-artifact-view.js";
import type { FindResult, FindSurfaceHandle } from "../../common/find/find.types.js";

const MARKDOWN_RENDERED_EXTENSIONS = new Set([".md", ".docx"]);

interface ArtifactContentRendererProps {
  entityType: EntityType;
  entityId: string;
  filename: string;
  findRef: Ref<FindSurfaceHandle>;
  onFindResult: (result?: FindResult) => void;
}

interface BinaryArtifactViewProps {
  data: BinaryArtifactContent;
  filename: string;
}

/**
 * Fetch and render artifact content. Handles text/markdown/image/binary,
 * loading/error states, and blob URL cleanup on unmount. Text, rendered or raw, is the find surface.
 */
export function ArtifactContentRenderer({
  entityType,
  entityId,
  filename,
  findRef,
  onFindResult,
}: ArtifactContentRendererProps) {
  const { data, isLoading: loading, isError } = useArtifactContentQuery(entityType, entityId, filename);

  useEffect(() => {
    return () => {
      if (data?.type === "binary") {
        URL.revokeObjectURL(data.blobUrl);
      }
    };
  }, [data]);

  if (loading) {
    return <span className="text-sm text-text-muted">Loading...</span>;
  }

  if (isError) {
    return <span className="text-sm text-error">Failed to load artifact content.</span>;
  }

  if (!data) {
    return <span className="text-sm text-text-muted">No content</span>;
  }

  if (data.type === "binary") {
    return <BinaryArtifactView data={data} filename={filename} />;
  }

  if (isMarkdownRendered(filename)) {
    return (
      <MarkdownArtifactView filename={filename} content={data.content} findRef={findRef} onFindResult={onFindResult} />
    );
  }

  return (
    <PlainTextFindView
      itemId={filename}
      text={data.content}
      findRef={findRef}
      onFindResult={onFindResult}
      className="text-xs font-mono text-text-neutral whitespace-pre-wrap"
    />
  );
}

function BinaryArtifactView({ data, filename }: BinaryArtifactViewProps) {
  if (data.mimeType.startsWith("image/")) {
    return <ImageViewer src={data.blobUrl} alt={filename} filename={filename} />;
  }

  if (data.mimeType.startsWith("audio/")) {
    return <AudioPlayer src={data.blobUrl} filename={filename} />;
  }

  return (
    <div className="flex items-center justify-center h-full">
      <p className="text-sm text-text-muted italic">Preview not supported for this file type ({data.mimeType})</p>
    </div>
  );
}

function isMarkdownRendered(filename: string): boolean {
  const dotIndex = filename.lastIndexOf(".");
  if (dotIndex === -1) {
    return false;
  }

  return MARKDOWN_RENDERED_EXTENSIONS.has(filename.slice(dotIndex).toLowerCase());
}
