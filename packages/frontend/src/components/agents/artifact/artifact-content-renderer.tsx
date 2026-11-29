import { useEffect, useMemo, useRef, type Ref } from "react";
import type { EntityType } from "@crow-central-agency/shared";
import {
  isMarkdownRenderedContent,
  useArtifactContentQuery,
} from "../../../hooks/queries/use-artifact-content-query.js";
import type { BinaryArtifactContent } from "../../../hooks/queries/use-artifact-content-query.js";
import { lexMarkdown } from "../../../utils/marked-config.js";
import { MarkdownDocumentRenderer } from "../../common/markdown/markdown-document-renderer.js";
import { ImageViewer } from "../../common/image-viewer.js";
import { AudioPlayer } from "../../common/audio-player.js";
import { buildMarkdownFindText, toTokenMarks } from "../../common/find/markdown-find.js";
import { useFindSurface } from "../../common/find/use-find-surface.js";
import { PlainTextFindView } from "../../common/find/plain-text-find-view.js";
import type { FindResult, FindSurfaceHandle } from "../../common/find/find.types.js";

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
  const isMarkdown = isMarkdownRenderedContent(data, filename);
  const textContent = data?.type === "text" ? data.content : undefined;
  const markdownDocument = useMemo(
    () => (isMarkdown && textContent !== undefined ? lexMarkdown(textContent) : undefined),
    [isMarkdown, textContent]
  );
  const markdownFindText = useMemo(
    () => (markdownDocument ? buildMarkdownFindText(markdownDocument) : undefined),
    [markdownDocument]
  );
  const findItemText = markdownFindText ? markdownFindText.text : textContent;
  const findItems = useMemo(
    () => (findItemText === undefined ? [] : [{ id: filename, text: findItemText }]),
    [findItemText, filename]
  );
  const contentRef = useRef<HTMLDivElement>(null);
  const find = useFindSurface({ items: findItems, containerRef: contentRef, onResult: onFindResult, ref: findRef });
  const markdownMarks = useMemo(
    () => (markdownFindText ? toTokenMarks(markdownFindText, find.matches, find.currentIndex) : undefined),
    [markdownFindText, find.matches, find.currentIndex]
  );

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

  return (
    <div ref={contentRef} tabIndex={-1} className="outline-none">
      {markdownDocument ? (
        <MarkdownDocumentRenderer
          markdownDocument={markdownDocument}
          marks={markdownMarks}
          revealKey={find.revealKey}
        />
      ) : (
        <PlainTextFindView
          text={data.content}
          matches={find.matches}
          currentIndex={find.currentIndex}
          revealKey={find.revealKey}
          className="text-xs font-mono text-text-neutral whitespace-pre-wrap"
        />
      )}
    </div>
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
