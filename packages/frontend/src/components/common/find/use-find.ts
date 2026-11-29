import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useModalDialog } from "../../../providers/modal-dialog-provider.js";
import { hasCommandModifier } from "../../../utils/platform-utils.js";
import {
  FIND_SHORTCUT_SCOPE,
  type FindBarProps,
  type FindResult,
  type FindShortcutScope,
  type FindSurfaceHandle,
} from "./find.types.js";

interface FindOptions {
  isEnabled: boolean;
  /** Identifies the mounted surface, for a host that switches between several */
  surfaceKey?: string;
  shortcutScope?: FindShortcutScope;
}

const FIND_KEY = "f";
const PAGE_SCOPE: FindShortcutScope = { type: FIND_SHORTCUT_SCOPE.PAGE };

/** Focus decides when something is focused; otherwise the selection does */
function isWithinRegion(region: HTMLElement): boolean {
  const ownerDocument = region.ownerDocument;
  const activeElement = ownerDocument.activeElement;
  if (activeElement && activeElement !== ownerDocument.body) {
    return region.contains(activeElement);
  }

  const anchorNode = ownerDocument.getSelection()?.anchorNode;
  return anchorNode !== null && anchorNode !== undefined && region.contains(anchorNode);
}

function isInShortcutScope(scope: FindShortcutScope, openDialogIds: readonly string[]): boolean {
  switch (scope.type) {
    case FIND_SHORTCUT_SCOPE.PAGE:
      return openDialogIds.length === 0;
    case FIND_SHORTCUT_SCOPE.DIALOG:
      return openDialogIds.at(-1) === scope.dialogId;
    case FIND_SHORTCUT_SCOPE.REGION: {
      const region = scope.regionRef.current;
      return openDialogIds.length === 0 && region !== null && isWithinRegion(region);
    }
  }
}

/**
 * The host side of find: the bar's open state, query, match case and last result, and Ctrl/⌘+F.
 * The shortcut is taken only while `isEnabled` and in `shortcutScope`, so the browser's find runs otherwise.
 * The bar shows only while enabled; its query and open state outlast a surface switch. A new `surfaceKey` means
 * another surface is mounted: its result is unknown until it reports, and the query is sent to it.
 */
export function useFind({ isEnabled, surfaceKey, shortcutScope = PAGE_SCOPE }: FindOptions) {
  const { openDialogIds } = useModalDialog();
  const surfaceRef = useRef<FindSurfaceHandle>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [isCaseSensitive, setIsCaseSensitive] = useState(false);
  const [result, setResult] = useState<FindResult>();
  const [focusRequest, setFocusRequest] = useState(0);
  const isActive = isOpen && isEnabled;

  useEffect(() => {
    setResult(undefined);
  }, [surfaceKey]);

  useEffect(() => {
    if (isActive) {
      surfaceRef.current?.setQuery({ text: query, isCaseSensitive });
    } else {
      surfaceRef.current?.clear();
      setResult(undefined);
    }
  }, [isActive, query, isCaseSensitive, surfaceKey]);

  useEffect(() => {
    if (focusRequest > 0) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [focusRequest]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const isFindKey =
        hasCommandModifier(event) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === FIND_KEY;
      if (!isFindKey || !isEnabled || !isInShortcutScope(shortcutScope, openDialogIds)) {
        return;
      }

      event.preventDefault();
      if (event.repeat) {
        return;
      }

      if (!isOpen) {
        const selectionQuery = surfaceRef.current?.getSelectionQuery();
        if (selectionQuery) {
          setQuery(selectionQuery);
        }

        setIsOpen(true);
      }

      setFocusRequest((request) => request + 1);
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isEnabled, isOpen, openDialogIds, shortcutScope]);

  const next = useCallback(() => surfaceRef.current?.next(), []);
  const previous = useCallback(() => surfaceRef.current?.previous(), []);
  const toggleCaseSensitive = useCallback(() => setIsCaseSensitive((value) => !value), []);
  const isQueryFocused = useCallback(
    () => inputRef.current !== null && inputRef.current === inputRef.current.ownerDocument.activeElement,
    []
  );

  const close = useCallback(() => {
    setIsOpen(false);
    surfaceRef.current?.focus();
  }, []);

  const bar = useMemo<FindBarProps>(
    () => ({
      inputRef,
      query,
      isCaseSensitive,
      result,
      onQueryChange: setQuery,
      onCaseSensitiveToggle: toggleCaseSensitive,
      onNext: next,
      onPrevious: previous,
      onClose: close,
    }),
    [query, isCaseSensitive, result, toggleCaseSensitive, next, previous, close]
  );

  return {
    surfaceRef,
    isOpen: isActive,
    bar,
    isQueryFocused,
    onResult: setResult,
  };
}
