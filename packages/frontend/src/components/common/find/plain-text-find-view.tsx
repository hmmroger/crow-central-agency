import { useEffect, useMemo, useRef, type ReactNode, type Ref } from "react";
import { FIND_CURRENT_CLASS, FIND_MATCH_CLASS } from "../../../utils/marked-config.js";
import { cn } from "../../../utils/cn.js";
import { useFindSurface } from "./use-find-surface.js";
import type { FindResult, FindSurfaceHandle } from "./find.types.js";

interface PlainTextFindViewProps {
  itemId: string;
  text: string;
  findRef: Ref<FindSurfaceHandle>;
  onFindResult: (result?: FindResult) => void;
  className?: string;
}

/** Raw text as a find surface: the text as given is searched, and its matches are highlighted */
export function PlainTextFindView({ itemId, text, findRef, onFindResult, className }: PlainTextFindViewProps) {
  const containerRef = useRef<HTMLPreElement>(null);
  const currentRef = useRef<HTMLElement>(null);
  const items = useMemo(() => [{ id: itemId, text }], [itemId, text]);
  const { drawWindow, revealKey } = useFindSurface({
    items,
    containerRef,
    onResult: onFindResult,
    ref: findRef,
  });

  const segments = useMemo(() => {
    const nodes: ReactNode[] = [];
    let offset = 0;
    drawWindow.matches.forEach((match, index) => {
      const isCurrent = index === drawWindow.currentIndex;
      nodes.push(
        text.slice(offset, match.start),
        <mark
          key={match.start}
          ref={isCurrent ? currentRef : undefined}
          className={isCurrent ? FIND_CURRENT_CLASS : FIND_MATCH_CLASS}
        >
          {text.slice(match.start, match.end)}
        </mark>
      );
      offset = match.end;
    });
    nodes.push(text.slice(offset));

    return nodes;
  }, [text, drawWindow]);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "center" });
  }, [revealKey]);

  return (
    <pre ref={containerRef} tabIndex={-1} className={cn("outline-none", className)}>
      {segments}
    </pre>
  );
}
