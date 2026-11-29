import { useMemo, useRef, type Ref } from "react";
import { lexMarkdown } from "../../../utils/marked-config.js";
import { MarkdownDocumentRenderer } from "../../common/markdown/markdown-document-renderer.js";
import { useMarkdownFind } from "../../common/find/use-markdown-find.js";
import type { FindResult, FindSurfaceHandle } from "../../common/find/find.types.js";

interface MarkdownArtifactViewProps {
  filename: string;
  content: string;
  findRef: Ref<FindSurfaceHandle>;
  onFindResult: (result?: FindResult) => void;
}

/** An artifact's text rendered as markdown, parsed once for both find and the renderer */
export function MarkdownArtifactView({ filename, content, findRef, onFindResult }: MarkdownArtifactViewProps) {
  const markdownDocument = useMemo(() => lexMarkdown(content), [content]);
  const containerRef = useRef<HTMLDivElement>(null);
  const find = useMarkdownFind({
    itemId: filename,
    markdownDocument,
    containerRef,
    onResult: onFindResult,
    ref: findRef,
  });

  return (
    <div ref={containerRef} tabIndex={-1} className="outline-none">
      <MarkdownDocumentRenderer markdownDocument={markdownDocument} marks={find?.marks} revealKey={find?.revealKey} />
    </div>
  );
}
