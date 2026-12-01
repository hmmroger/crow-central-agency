import { createContext, useCallback, useMemo, useState, type ReactNode } from "react";
import type {
  HeaderAction,
  HeaderBreadcrumb,
  HeaderContextValue,
  HeaderDropdownConfig,
} from "./header-provider.types.js";

export const EMPTY_HEADER_ACTIONS: HeaderAction[] = [];
export const EMPTY_HEADER_BREADCRUMBS: HeaderBreadcrumb[] = [];

export const HeaderContext = createContext<HeaderContextValue | undefined>(undefined);

/**
 * Provides header title + optional dropdown + optional actions state. Views push values via HeaderPortal.
 * Setters are stable refs that only trigger re-renders when the value actually changes.
 */
export function HeaderProvider({ children }: { children: ReactNode }) {
  const [title, setTitleState] = useState("");
  const [onTitleClick, setOnTitleClickState] = useState<(() => void) | undefined>(undefined);
  const [dropdown, setDropdownState] = useState<HeaderDropdownConfig | undefined>(undefined);
  const [actions, setActionsState] = useState<HeaderAction[]>(EMPTY_HEADER_ACTIONS);
  const [breadcrumbs, setBreadcrumbsState] = useState<HeaderBreadcrumb[]>(EMPTY_HEADER_BREADCRUMBS);

  const setTitle = useCallback((newTitle: string) => {
    setTitleState((prev) => (prev === newTitle ? prev : newTitle));
  }, []);

  const setOnTitleClick = useCallback((newOnTitleClick: (() => void) | undefined) => {
    setOnTitleClickState(() => newOnTitleClick);
  }, []);

  const setDropdown = useCallback((newDropdown: HeaderDropdownConfig | undefined) => {
    setDropdownState((prev) => (prev === newDropdown ? prev : newDropdown));
  }, []);

  const setActions = useCallback((newActions: HeaderAction[]) => {
    setActionsState((prev) => (prev === newActions ? prev : newActions));
  }, []);

  const setBreadcrumbs = useCallback((newBreadcrumbs: HeaderBreadcrumb[]) => {
    setBreadcrumbsState((prev) => (prev === newBreadcrumbs ? prev : newBreadcrumbs));
  }, []);

  const value = useMemo<HeaderContextValue>(
    () => ({
      title,
      setTitle,
      onTitleClick,
      setOnTitleClick,
      dropdown,
      setDropdown,
      actions,
      setActions,
      breadcrumbs,
      setBreadcrumbs,
    }),
    [
      title,
      setTitle,
      onTitleClick,
      setOnTitleClick,
      dropdown,
      setDropdown,
      actions,
      setActions,
      breadcrumbs,
      setBreadcrumbs,
    ]
  );

  return <HeaderContext.Provider value={value}>{children}</HeaderContext.Provider>;
}
