import { ChevronRight } from "lucide-react";
import type { HeaderBreadcrumb } from "../../providers/header-provider.types.js";
import { cn } from "../../utils/cn.js";

interface HeaderBreadcrumbsProps {
  breadcrumbs: HeaderBreadcrumb[];
  hideLeadingSeparator?: boolean;
}

/**
 * Crumbs after the header title. Earlier crumbs give up their width before the
 * last one does, and below md only the last one is shown.
 */
export function HeaderBreadcrumbs({ breadcrumbs, hideLeadingSeparator }: HeaderBreadcrumbsProps) {
  const lastIndex = breadcrumbs.length - 1;

  return (
    <nav aria-label="Breadcrumb" className="min-w-0 flex">
      <ol className="min-w-0 flex items-center gap-1">
        {breadcrumbs.map((crumb, index) => {
          const isLast = index === lastIndex;

          return (
            <li
              key={crumb.id}
              className={cn("min-w-0 items-center gap-1", isLast ? "flex" : "hidden md:flex shrink-10")}
            >
              {!(hideLeadingSeparator && index === 0) && (
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-text-muted" aria-hidden="true" />
              )}
              {crumb.onClick ? (
                <button
                  type="button"
                  title={crumb.label}
                  aria-current={isLast ? "page" : undefined}
                  className={cn(
                    "min-w-0 truncate rounded-sm text-sm hover:text-text-base transition-colors",
                    isLast ? "text-text-base" : "text-text-muted"
                  )}
                  onClick={crumb.onClick}
                >
                  {crumb.label}
                </button>
              ) : (
                <span
                  title={crumb.label}
                  aria-current={isLast ? "page" : undefined}
                  className={cn("truncate text-sm", isLast ? "text-text-base" : "text-text-muted")}
                >
                  {crumb.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
