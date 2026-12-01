import { useLayoutEffect } from "react";
import { useHeader } from "../../hooks/use-header.js";
import { EMPTY_HEADER_ACTIONS, EMPTY_HEADER_BREADCRUMBS } from "../../providers/header-provider.js";
import type { HeaderAction, HeaderBreadcrumb, HeaderDropdownConfig } from "../../providers/header-provider.types.js";

interface HeaderPortalProps {
  /** Page/view title displayed in the header */
  title: string;
  /** Optional handler that makes the title clickable while breadcrumbs follow it. Pass a stable reference. */
  onTitleClick?: () => void;
  /** Optional dropdown attached to the end of the title. Pass a memoized value to avoid churn. */
  dropdown?: HeaderDropdownConfig;
  /** Optional action buttons rendered on the right edge of the header below the side-panel breakpoint. Pass a memoized array. */
  actions?: HeaderAction[];
  /** Optional crumbs rendered after the title. Pass a memoized array. */
  breadcrumbs?: HeaderBreadcrumb[];
}

/**
 * Declarative header registration - renders nothing.
 * Place in a view's render tree to push the title (and optional dropdown / actions) into the app header.
 * Uses useLayoutEffect to sync before paint, avoiding flash on view transitions.
 */
export function HeaderPortal({ title, onTitleClick, dropdown, actions, breadcrumbs }: HeaderPortalProps) {
  const { setTitle, setOnTitleClick, setDropdown, setActions, setBreadcrumbs } = useHeader();

  useLayoutEffect(() => {
    setTitle(title);
  }, [setTitle, title]);

  useLayoutEffect(() => {
    setOnTitleClick(onTitleClick);
    return () => setOnTitleClick(undefined);
  }, [setOnTitleClick, onTitleClick]);

  useLayoutEffect(() => {
    setDropdown(dropdown);
    return () => setDropdown(undefined);
  }, [setDropdown, dropdown]);

  useLayoutEffect(() => {
    setActions(actions ?? EMPTY_HEADER_ACTIONS);
    return () => setActions(EMPTY_HEADER_ACTIONS);
  }, [setActions, actions]);

  useLayoutEffect(() => {
    setBreadcrumbs(breadcrumbs ?? EMPTY_HEADER_BREADCRUMBS);
    return () => setBreadcrumbs(EMPTY_HEADER_BREADCRUMBS);
  }, [setBreadcrumbs, breadcrumbs]);

  return null;
}
