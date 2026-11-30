import type { ReactElement } from "react";

interface ChipRowProps {
  /** Keyed chip elements, rendered in order */
  chips: ReactElement[];
  /** Clear every chip; when provided, a "Clear" control shows once 2+ chips are present */
  onClear?: () => void;
}

/** Wrapping row of selection chips with an optional "Clear" control. Renders nothing when empty. */
export function ChipRow({ chips, onClear }: ChipRowProps) {
  if (chips.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-1">
      {chips}
      {onClear && chips.length > 1 && (
        <button
          type="button"
          onClick={onClear}
          className="ml-0.5 text-2xs text-text-muted hover:text-text-neutral transition-colors"
        >
          Clear
        </button>
      )}
    </div>
  );
}
