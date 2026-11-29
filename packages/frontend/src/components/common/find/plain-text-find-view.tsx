import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { FIND_CURRENT_CLASS, FIND_MATCH_CLASS } from "../../../utils/marked-config.js";
import type { FindRange } from "./find.types.js";

interface PlainTextFindViewProps {
  text: string;
  /** In text order, non-overlapping */
  matches: FindRange[];
  currentIndex?: number;
  /** Each change scrolls the current match into view */
  revealKey?: number;
  className?: string;
}

/** Raw text with its find matches highlighted */
export function PlainTextFindView({ text, matches, currentIndex, revealKey, className }: PlainTextFindViewProps) {
  const currentRef = useRef<HTMLElement>(null);

  const segments = useMemo(() => {
    const nodes: ReactNode[] = [];
    let offset = 0;
    matches.forEach((match, index) => {
      const isCurrent = index === currentIndex;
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
  }, [text, matches, currentIndex]);

  useEffect(() => {
    if (revealKey !== undefined) {
      currentRef.current?.scrollIntoView({ block: "center" });
    }
  }, [revealKey]);

  return <pre className={className}>{segments}</pre>;
}
