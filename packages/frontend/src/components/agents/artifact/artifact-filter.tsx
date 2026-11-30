import { useCallback, useMemo, useRef, type ChangeEvent } from "react";
import { ChevronDown, Search, Tag } from "lucide-react";
import { normalizeTagName } from "@crow-central-agency/shared";
import { cn } from "../../../utils/cn.js";
import { ComboboxDropdown } from "../../common/combobox-dropdown.js";
import { ComboboxOption } from "../../common/combobox-option.js";
import { useComboboxDropdown } from "../../common/use-combobox-dropdown.js";
import { ChipRow } from "../../common/chip-row.js";
import { TagChip } from "./tag-chip.js";
import { ArtifactNameChip } from "./artifact-name-chip.js";

const FILTER_OPTION_KIND = {
  NAME: "name",
  TAG: "tag",
} as const;

type FilterOptionKind = (typeof FILTER_OPTION_KIND)[keyof typeof FILTER_OPTION_KIND];

interface FilterOption {
  kind: FilterOptionKind;
  value: string;
}

interface ArtifactFilterProps {
  /** Tags present in the panel's list, in display order */
  availableTags: string[];
  selectedTags: string[];
  /** Committed name terms, already normalized */
  nameTerms: string[];
  /** Raw text in the input */
  filterText: string;
  /** `filterText` as a normalized name term; empty when there is nothing to filter by name */
  filterTerm: string;
  onFilterTextChange: (text: string) => void;
  onToggleTag: (tag: string) => void;
  onToggleNameTerm: (term: string) => void;
  /** Remove every chip and the typed text */
  onClear: () => void;
}

const PLACEHOLDER = "Filter artifacts...";

/**
 * Unified artifact filter: typed text previews a name filter, the first dropdown row commits it
 * as a name chip and the remaining rows toggle tag chips. All filter state is owned by the caller.
 */
export function ArtifactFilter({
  availableTags,
  selectedTags,
  nameTerms,
  filterText,
  filterTerm,
  onFilterTextChange,
  onToggleTag,
  onToggleNameTerm,
  onClear,
}: ArtifactFilterProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const tagCandidate = normalizeTagName(filterText);
  const options = useMemo<FilterOption[]>(() => {
    const tagOptions = availableTags
      .filter((tag) => tag.includes(tagCandidate))
      .map((tag): FilterOption => ({ kind: FILTER_OPTION_KIND.TAG, value: tag }));

    if (filterTerm.length === 0) {
      return tagOptions;
    }

    const nameOption: FilterOption = { kind: FILTER_OPTION_KIND.NAME, value: filterTerm };
    return [nameOption].concat(tagOptions);
  }, [availableTags, tagCandidate, filterTerm]);

  const selectOption = useCallback(
    (index: number) => {
      const option = options[index];
      if (!option) {
        return;
      }

      if (option.kind === FILTER_OPTION_KIND.NAME) {
        onToggleNameTerm(option.value);
      } else {
        onToggleTag(option.value);
      }

      onFilterTextChange("");
      inputRef.current?.focus();
    },
    [options, onToggleNameTerm, onToggleTag, onFilterTextChange]
  );

  const {
    isOpen,
    activeIndex,
    setActiveIndex,
    commitOption,
    open,
    toggle,
    handleKeyDown,
    handleContainerBlur,
    referenceRef,
    referenceProps,
    floatingRef,
    floatingProps,
    floatingStyles,
  } = useComboboxDropdown({
    optionCount: options.length,
    onCommitOption: selectOption,
  });

  const handleInputChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      onFilterTextChange(event.target.value);
      setActiveIndex(0);
      open();
    },
    [onFilterTextChange, setActiveIndex, open]
  );

  const handleToggleOpen = useCallback(() => {
    toggle();
    if (!isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen, toggle]);

  const isOptionSelected = (option: FilterOption) =>
    option.kind === FILTER_OPTION_KIND.NAME ? nameTerms.includes(option.value) : selectedTags.includes(option.value);

  // No empty state: the dropdown only shows while it has rows
  const isDropdownShown = isOpen && options.length > 0;

  return (
    <div className="space-y-1.5">
      <div
        ref={referenceRef}
        {...referenceProps}
        aria-expanded={isDropdownShown}
        onBlur={handleContainerBlur}
        className={cn(
          "flex items-center gap-1.5 rounded border bg-surface-inset px-2 py-1 transition-colors",
          isDropdownShown ? "border-border-focus" : "border-border-subtle"
        )}
      >
        <Search className="h-3 w-3 shrink-0 text-text-muted" />
        <input
          ref={inputRef}
          type="text"
          value={filterText}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={PLACEHOLDER}
          aria-label={PLACEHOLDER}
          className="min-w-0 flex-1 bg-transparent text-xs text-text-base placeholder:text-text-muted focus:outline-none"
        />
        {availableTags.length > 0 && (
          <button
            type="button"
            onClick={handleToggleOpen}
            aria-label={isDropdownShown ? "Hide tags" : "Browse tags"}
            className="shrink-0 text-text-muted hover:text-text-neutral transition-colors"
          >
            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", isDropdownShown && "rotate-180")} />
          </button>
        )}
      </div>

      {isDropdownShown && (
        <ComboboxDropdown floatingRef={floatingRef} floatingStyles={floatingStyles} floatingProps={floatingProps}>
          {options.map((option, index) => (
            <ComboboxOption
              key={`${option.kind}:${option.value}`}
              index={index}
              isActive={index === activeIndex}
              isSelected={isOptionSelected(option)}
              onActivate={setActiveIndex}
              onCommit={commitOption}
            >
              {option.kind === FILTER_OPTION_KIND.NAME ? (
                <>
                  <Search className="h-3 w-3 shrink-0 text-text-muted" />
                  <span className="min-w-0 flex-1 truncate">
                    <span className="sr-only">Filter by name: </span>
                    {option.value}
                  </span>
                </>
              ) : (
                <>
                  <Tag className="h-3 w-3 shrink-0 text-text-muted" />
                  <span className="min-w-0 flex-1 truncate font-mono">{option.value}</span>
                </>
              )}
            </ComboboxOption>
          ))}
        </ComboboxDropdown>
      )}

      <ChipRow
        chips={nameTerms
          .map((term) => <ArtifactNameChip key={`name:${term}`} term={term} onRemove={onToggleNameTerm} />)
          .concat(selectedTags.map((tag) => <TagChip key={`tag:${tag}`} label={tag} onRemove={onToggleTag} />))}
        onClear={onClear}
      />
    </div>
  );
}
