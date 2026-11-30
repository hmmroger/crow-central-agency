import type { ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "../../utils/cn.js";

interface ChipProps {
  label: string;
  /**
   * Rendered before the label: an interactive control (for a selection carrying more than
   * membership) or a decorative icon that sets the chip's kind apart. Size it to a 2.5 icon with a
   * 0.5 inset so both kinds line up.
   */
  leading?: ReactNode;
  /** When provided, renders a trailing remove button */
  onRemove?: () => void;
  /** Accessible name for the remove button; defaults to `Remove {label}` */
  removeAriaLabel?: string;
  /** Typography and colour of the label — the caller owns the chip's flavour */
  className?: string;
}

/** Compact bordered label pill, optionally removable and optionally carrying a leading control or icon. */
export function Chip({ label, leading, onRemove, removeAriaLabel, className }: ChipProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 max-w-full rounded-sm border border-border bg-surface-elevated py-0.5 text-2xs",
        leading ? "pl-0.5" : "pl-1.5",
        onRemove ? "pr-0.5" : "pr-1.5",
        className
      )}
    >
      {leading && <span className="shrink-0">{leading}</span>}
      <span className="truncate">{label}</span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="shrink-0 rounded-xs p-0.5 text-text-muted hover:text-error transition-colors"
          aria-label={removeAriaLabel ?? `Remove ${label}`}
        >
          <X className="h-2.5 w-2.5" />
        </button>
      )}
    </span>
  );
}
