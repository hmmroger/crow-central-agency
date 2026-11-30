import { useCallback, useEffect, useImperativeHandle, useMemo, useState, type Ref, type RefObject } from "react";
import { locateCurrentMatch, matchFindItems, sliceDrawWindow } from "./find-matcher.js";
import type { FindItem, FindMatch, FindQuery, FindResult, FindSurfaceHandle, FindSurfaceState } from "./find.types.js";

const DRAW_WINDOW_SIZE = 1000;

interface FindSurfaceOptions {
  /** Empty until the content is loaded */
  items: FindItem[];
  /** The element the surface's selection and focus belong to */
  containerRef: RefObject<HTMLElement | null>;
  /** Called with undefined while the surface holds no query */
  onResult: (result?: FindResult) => void;
  ref?: Ref<FindSurfaceHandle>;
}

interface FindSurfaceQueryState {
  query?: FindQuery;
  current?: FindMatch;
  revealKey: number;
}

/**
 * The state every find surface shares: its query, current match, stepping and reveal key, and the handle its
 * host drives. Matches are recounted whenever the items change; the surface only supplies items and draws its
 * draw window.
 */
export function useFindSurface({ items, containerRef, onResult, ref }: FindSurfaceOptions): FindSurfaceState {
  const [{ query, current, revealKey }, setState] = useState<FindSurfaceQueryState>({ revealKey: 0 });
  const matches = useMemo(() => (query ? matchFindItems(items, query) : []), [items, query]);
  const currentIndex = useMemo(() => locateCurrentMatch(items, matches, current), [items, matches, current]);
  const drawWindow = useMemo(() => sliceDrawWindow(matches, DRAW_WINDOW_SIZE, currentIndex), [matches, currentIndex]);

  useEffect(() => {
    onResult(query ? { currentIndex, total: matches.length } : undefined);
  }, [onResult, query, currentIndex, matches.length]);

  const step = useCallback(
    (offset: number) => {
      const index = currentIndex === undefined ? undefined : (currentIndex + offset + matches.length) % matches.length;
      setState((previous) => ({
        query: previous.query,
        current: index === undefined ? previous.current : matches[index],
        revealKey: previous.revealKey + 1,
      }));
    },
    [currentIndex, matches]
  );

  useImperativeHandle(
    ref,
    () => ({
      setQuery: (query) =>
        setState((previous) => ({ query, current: previous.current, revealKey: previous.revealKey + 1 })),
      next: () => step(1),
      previous: () => step(-1),
      clear: () => setState((previous) => ({ revealKey: previous.revealKey })),
      getSelectionQuery: () => {
        const selection = window.getSelection();
        const container = containerRef.current;
        if (!selection || !container || selection.isCollapsed || !container.contains(selection.anchorNode)) {
          return undefined;
        }

        const text = selection.toString();
        return text.trim() ? text : undefined;
      },
      focus: () => containerRef.current?.focus(),
    }),
    [step, containerRef]
  );

  return { drawWindow, revealKey };
}
