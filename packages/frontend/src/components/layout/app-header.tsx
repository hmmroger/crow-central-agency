import { useCallback, useMemo, type MouseEvent } from "react";
import { ChevronDown, ChevronRight, FileSearch, Search } from "lucide-react";
import { CrowIcon } from "../common/icons/crow.js";
import { useHeader } from "../../hooks/use-header.js";
import { useOpenAgentPalette } from "../../hooks/dialogs/use-open-agent-palette.js";
import { useOpenDocumentPalette } from "../../hooks/dialogs/use-open-document-palette.js";
import { useContextMenu } from "../../providers/context-menu-provider.js";
import { useGetNotification } from "../../providers/notifications-provider.js";
import { ContextMenuTypes, type ContextMenuItem } from "../../providers/context-menu-provider.types.js";
import type { HeaderAction } from "../../providers/header-provider.types.js";
import { useAppStore } from "../../stores/app-store.js";
import { cn } from "../../utils/cn.js";
import { APP_NAV_ITEMS } from "./app-nav-items.js";
import { ConnectionStatus } from "./connection-status.js";
import { HeaderBreadcrumbs } from "./header-breadcrumbs.js";
import { partition } from "es-toolkit";

const LOGO_NAV_MENU_ID = "header-logo-nav";

/**
 * Top bar - logo + title (set by views via HeaderPortal).
 * Below the md breakpoint the sidebar is hidden, so the logo doubles as a nav menu trigger.
 * When a view registers a header dropdown, a chevron button is rendered after the title.
 */
export function AppHeader() {
  const { title, onTitleClick, dropdown, actions, breadcrumbs } = useHeader();
  const hasBreadcrumbs = breadcrumbs.length > 0;
  const { toggleMenu, isMenuOpen } = useContextMenu();
  const openAgentPalette = useOpenAgentPalette();
  const openDocumentPalette = useOpenDocumentPalette();
  const viewMode = useAppStore((state) => state.viewMode);
  const setViewMode = useAppStore((state) => state.setViewMode);
  const getNotification = useGetNotification();
  const isDropdownOpen = dropdown ? isMenuOpen(dropdown.menuId) : false;
  const isLogoMenuOpen = isMenuOpen(LOGO_NAV_MENU_ID);
  const renderedActions = useMemo(() => {
    if (actions.length === 0) {
      return null;
    }

    const [persistent, narrow] = partition(actions, (action) => action.alwaysVisible === true);

    return (
      <>
        {narrow.length > 0 && (
          <div className="flex items-center gap-1 mr-1 lg:hidden">
            {narrow.map((action) => (
              <HeaderActionButton key={action.id} action={action} />
            ))}
          </div>
        )}
        {persistent.length > 0 && (
          <div className="flex items-center gap-1 mr-1">
            {persistent.map((action) => (
              <HeaderActionButton key={action.id} action={action} />
            ))}
          </div>
        )}
      </>
    );
  }, [actions]);

  const logoMenuItems = useMemo<ContextMenuItem[]>(() => {
    const items: ContextMenuItem[] = [];

    APP_NAV_ITEMS.forEach((item, index) => {
      const previous = APP_NAV_ITEMS[index - 1];
      if (item.pinBottom && previous && !previous.pinBottom) {
        items.push({ type: ContextMenuTypes.separator });
      }

      const notification = getNotification(item.mode);
      items.push({
        type: ContextMenuTypes.action,
        label: item.label,
        icon: item.icon,
        onClick: () => setViewMode(item.mode),
        selected: viewMode === item.mode,
        hasBadge: notification.hasNotification,
        badgeCount: notification.count,
        badgeDescription: notification.description,
      });
    });

    return items;
  }, [getNotification, setViewMode, viewMode]);

  const handleLogoClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      toggleMenu({
        id: LOGO_NAV_MENU_ID,
        anchorRect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
        items: logoMenuItems,
        placement: "bottom-start",
      });
    },
    [logoMenuItems, toggleMenu]
  );

  const handleDropdownClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      if (!dropdown) {
        return;
      }

      const rect = event.currentTarget.getBoundingClientRect();
      toggleMenu({
        id: dropdown.menuId,
        anchorRect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
        items: dropdown.items,
        placement: "bottom-start",
      });
    },
    [dropdown, toggleMenu]
  );

  return (
    <header className="flex items-center h-(--header-height) px-4 border-b border-border-subtle/20 bg-surface/80 backdrop-blur-sm shrink-0">
      {/* Mobile: logo doubles as nav menu trigger (sidebar is hidden below md) */}
      <button
        type="button"
        className={cn(
          "md:hidden flex items-center shrink-0 font-mono gap-2 -mx-1 px-1 py-1 rounded-md transition-colors",
          isLogoMenuOpen ? "bg-surface-hover" : "hover:bg-surface-hover"
        )}
        onClick={handleLogoClick}
        aria-haspopup="menu"
        aria-expanded={isLogoMenuOpen}
        aria-label="Open navigation menu"
      >
        <CrowIcon className="h-5 w-5 text-primary" size={20} />
        <div className="flex flex-col text-sm font-semibold tracking-tight text-text-base">
          <span className="leading-none">cr</span>
          <span className="leading-none">ow</span>
        </div>
      </button>

      {/* Desktop: decorative logo (sidebar handles navigation) */}
      <div className="hidden md:flex items-center shrink-0 font-mono gap-2">
        <CrowIcon className="h-5 w-5 text-primary" size={20} />
        <div className="flex flex-col text-sm font-semibold tracking-tight text-text-base">
          <span className="leading-none">cr</span>
          <span className="leading-none">ow</span>
        </div>
      </div>

      <div className="h-5 w-px bg-border-subtle mx-5 shrink-0" />

      {/* Title + optional dropdown - set by views via HeaderPortal */}
      <div className="flex-1 min-w-0 flex items-center gap-1.5">
        {title &&
          (onTitleClick ? (
            <button
              type="button"
              title={title}
              className="min-w-0 truncate rounded-sm text-sm font-medium text-text-muted hover:text-text-base transition-colors"
              onClick={onTitleClick}
            >
              {title}
            </button>
          ) : (
            <span className={cn("text-sm font-medium truncate", hasBreadcrumbs ? "text-text-muted" : "text-text-base")}>
              {title}
            </span>
          ))}
        {dropdown && (
          <button
            type="button"
            className={cn(
              "shrink-0 inline-flex items-center justify-center rounded-md h-6 w-6 transition-colors",
              isDropdownOpen
                ? "text-text-base bg-surface-hover"
                : "text-text-muted hover:text-text-base hover:border-border"
            )}
            onClick={handleDropdownClick}
            aria-haspopup="menu"
            aria-expanded={isDropdownOpen}
            aria-label="Open header menu"
          >
            {hasBreadcrumbs ? (
              <ChevronRight className={cn("h-3.5 w-3.5 transition-transform", isDropdownOpen && "rotate-90")} />
            ) : (
              <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", isDropdownOpen && "rotate-180")} />
            )}
          </button>
        )}
        {hasBreadcrumbs && <HeaderBreadcrumbs breadcrumbs={breadcrumbs} hideLeadingSeparator={!!dropdown} />}
      </div>

      {renderedActions}

      <button
        type="button"
        onClick={openAgentPalette}
        title="Find agent (Ctrl/⌘+E)"
        aria-label="Find agent (Ctrl/⌘+E)"
        className="mr-1 p-1.5 rounded-md text-text-muted hover:text-text-base hover:bg-surface-hover transition-colors"
      >
        <Search className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={openDocumentPalette}
        title="Find note, artifact or fragment (Ctrl/⌘+P)"
        aria-label="Find note, artifact or fragment (Ctrl/⌘+P)"
        className="mr-1 p-1.5 rounded-md text-text-muted hover:text-text-base hover:bg-surface-hover transition-colors"
      >
        <FileSearch className="h-4 w-4" />
      </button>

      <div className="hidden lg:flex items-center">
        <ConnectionStatus />
      </div>
    </header>
  );
}

function HeaderActionButton({ action }: { action: HeaderAction }) {
  const Icon = action.icon;
  return (
    <button
      type="button"
      onClick={action.onClick}
      title={action.label}
      aria-label={action.label}
      aria-pressed={action.selected}
      className={cn(
        "p-1.5 rounded-md transition-colors",
        action.selected
          ? "text-text-base bg-surface-hover"
          : "text-text-muted hover:text-text-base hover:bg-surface-hover"
      )}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
