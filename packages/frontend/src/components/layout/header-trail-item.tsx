import { cn } from "../../utils/cn.js";

interface HeaderTrailItemProps {
  label: string;
  /** The last level of the trail, i.e. where the user is now */
  isCurrent: boolean;
  /** Makes the item a button; without it the item is plain text */
  onClick?: () => void;
}

/** One level of the header trail (title or breadcrumb), styled by its position in the trail. */
export function HeaderTrailItem({ label, isCurrent, onClick }: HeaderTrailItemProps) {
  const className = cn(
    "min-w-0 truncate text-sm",
    isCurrent ? "font-medium text-text-base" : "text-text-muted",
    onClick && "rounded-sm hover:text-text-base transition-colors"
  );
  const ariaCurrent = isCurrent ? "page" : undefined;

  return onClick ? (
    <button type="button" title={label} aria-current={ariaCurrent} className={className} onClick={onClick}>
      {label}
    </button>
  ) : (
    <span title={label} aria-current={ariaCurrent} className={className}>
      {label}
    </span>
  );
}
