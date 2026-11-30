import { useMemo, type Ref, type RefObject } from "react";
import type { LexedMarkdown } from "../../../utils/marked-config.types.js";
import { buildMarkdownFindText, toTokenMarks } from "./markdown-find.js";
import { useFindSurface } from "./use-find-surface.js";
import type { FindResult, FindSurfaceHandle } from "./find.types.js";
import type { MarkdownFindMarks } from "./markdown-find.types.js";

interface MarkdownFindOptions {
  itemId: string;
  /** Undefined until the content is loaded */
  markdownDocument?: LexedMarkdown;
  /** The element the surface's selection and focus belong to */
  containerRef: RefObject<HTMLElement | null>;
  /** Called with undefined while the surface holds no query */
  onResult: (result?: FindResult) => void;
  ref?: Ref<FindSurfaceHandle>;
}

/**
 * A find surface over one parsed markdown document: its find text is derived from the document's tokens,
 * matched against the query, and recounted whenever the document changes. Returns the renderer's marks.
 */
export function useMarkdownFind({
  itemId,
  markdownDocument,
  containerRef,
  onResult,
  ref,
}: MarkdownFindOptions): MarkdownFindMarks | undefined {
  const findText = useMemo(
    () => (markdownDocument ? buildMarkdownFindText(markdownDocument) : undefined),
    [markdownDocument]
  );
  const items = useMemo(() => (findText ? [{ id: itemId, text: findText.text }] : []), [findText, itemId]);
  const { drawWindow, revealKey } = useFindSurface({ items, containerRef, onResult, ref });

  return useMemo(
    () =>
      findText ? { marks: toTokenMarks(findText, drawWindow.matches, drawWindow.currentIndex), revealKey } : undefined,
    [findText, drawWindow, revealKey]
  );
}
