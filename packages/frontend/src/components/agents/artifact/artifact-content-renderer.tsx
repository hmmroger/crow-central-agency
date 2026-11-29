import { useEffect, useMemo, useRef, type Ref } from "react";
import type { EntityType } from "@crow-central-agency/shared";
import {
  isMarkdownRenderedContent,
  useArtifactContentQuery,
} from "../../../hooks/queries/use-artifact-content-query.js";
import type { ArtifactContent } from "../../../hooks/queries/use-artifact-content-query.js";
import { lexMarkdown } from "../../../utils/marked-config.js";
import { MarkdownDocumentRenderer } from "../../common/markdown/markdown-document-renderer.js";
import { ImageViewer } from "../../common/image-viewer.js";
import { AudioPlayer } from "../../common/audio-player.js";
import { useMarkdownFind } from "../../common/find/use-markdown-find.js";
import type { FindResult, FindSurfaceHandle } from "../../common/find/find.types.js";

interface ArtifactContentRendererProps {
  entityType: EntityType;
  entityId: string;
  filename: string;
  findRef: Ref<FindSurfaceHandle>;
  onFindResult: (result?: FindResult) => void;
}

interface ArtifactContentViewProps {
  data: ArtifactContent;
  filename: string;
}

/**
 * Fetch and render artifact content. Handles text/markdown/image/binary,
 * loading/error states, and blob URL cleanup on unmount. Rendered markdown is the find surface.
 */
export function ArtifactContentRenderer({
  entityType,
  entityId,
  filename,
  findRef,
  onFindResult,
}: ArtifactContentRendererProps) {
  const { data, isLoading: loading, isError } = useArtifactContentQuery(entityType, entityId, filename);
  const markdownContent = isMarkdownRenderedContent(data, filename) ? data.content : undefined;
  const markdownDocument = useMemo(
    () => (markdownContent === undefined ? undefined : lexMarkdown(markdownContent)),
    [markdownContent]
  );
  const markdownRef = useRef<HTMLDivElement>(null);
  const find = useMarkdownFind({
    itemId: filename,
    markdownDocument,
    containerRef: markdownRef,
    onResult: onFindResult,
    ref: findRef,
  });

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

  if (markdownDocument) {
    return (
      <div ref={markdownRef} tabIndex={-1} className="outline-none">
        <MarkdownDocumentRenderer markdownDocument={markdownDocument} marks={find?.marks} revealKey={find?.revealKey} />
      </div>
    );
  }

  return <ArtifactContentView data={data} filename={filename} />;
}

function ArtifactContentView({ data, filename }: ArtifactContentViewProps) {
  if (data.type === "text") {
    return <pre className="text-xs font-mono text-text-neutral whitespace-pre-wrap">{data.content}</pre>;
  }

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
