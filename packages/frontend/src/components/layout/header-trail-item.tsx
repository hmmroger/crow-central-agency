interface HeaderTrailItemProps {
  label: string;
  /** The last level of the trail, i.e. where the user is now */
  isCurrent: boolean;
  /** Makes a parent item a button; the current item is always plain text */
  onClick?: () => void;
}

/** One level of the header trail (title or breadcrumb), styled by its position in the trail. */
export function HeaderTrailItem({ label, isCurrent, onClick }: HeaderTrailItemProps) {
  if (isCurrent) {
    return (
      <span title={label} aria-current="page" className="min-w-0 truncate text-sm font-medium text-text-base">
        {label}
      </span>
    );
  }

  return onClick ? (
    <button
      type="button"
      title={label}
      className="min-w-0 truncate rounded-sm text-sm text-text-muted underline-offset-2 hover:text-text-base hover:underline focus-visible:text-text-base focus-visible:underline transition-colors"
      onClick={onClick}
    >
      {label}
    </button>
  ) : (
    <span title={label} className="min-w-0 truncate text-sm text-text-muted">
      {label}
    </span>
  );
}
