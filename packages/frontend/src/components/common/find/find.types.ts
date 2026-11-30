import type { RefObject } from "react";

export const FIND_SHORTCUT_SCOPE = {
  /** While no dialog is open */
  PAGE: "page",
  /** While the given dialog is the top dialog */
  DIALOG: "dialog",
  /** While no dialog is open and focus or the selection is inside the region */
  REGION: "region",
} as const;

/** When a host takes Ctrl/⌘+F from the browser */
export type FindShortcutScope =
  | { type: typeof FIND_SHORTCUT_SCOPE.PAGE }
  | { type: typeof FIND_SHORTCUT_SCOPE.DIALOG; dialogId: string }
  | { type: typeof FIND_SHORTCUT_SCOPE.REGION; regionRef: RefObject<HTMLElement | null> };

export interface FindQuery {
  text: string;
  isCaseSensitive: boolean;
}

export interface FindResult {
  /** Omitted when nothing matches */
  currentIndex?: number;
  total: number;
}

/** What a searchable surface takes from its host */
export interface FindSurfaceHandle {
  setQuery: (query: FindQuery) => void;
  next: () => void;
  previous: () => void;
  clear: () => void;
  /** The surface's non-empty selection, to start the query from */
  getSelectionQuery: () => string | undefined;
  focus: () => void;
}

/** One searchable unit's text, as the matcher sees it */
export interface FindItem {
  id: string;
  text: string;
}

export interface FindRange {
  start: number;
  end: number;
}

export interface FindMatch extends FindRange {
  itemId: string;
}

/** The find bar's display state and intents, as `useFind` provides them */
export interface FindBarProps {
  inputRef: RefObject<HTMLTextAreaElement | null>;
  query: string;
  isCaseSensitive: boolean;
  /** Undefined until the surface reports for the current query */
  result?: FindResult;
  onQueryChange: (query: string) => void;
  onCaseSensitiveToggle: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onClose: () => void;
}

/** The matches a surface draws, around the current one */
export interface FindDrawWindow {
  matches: FindMatch[];
  /** Index into `matches` */
  currentIndex?: number;
}

/** What a surface draws from: its draw window and a key that changes on every move to a match */
export interface FindSurfaceState {
  drawWindow: FindDrawWindow;
  revealKey: number;
}
