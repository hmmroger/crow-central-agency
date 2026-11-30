import { useCallback } from "react";
import { Search } from "lucide-react";
import { Chip } from "../../common/chip.js";

interface ArtifactNameChipProps {
  term: string;
  /** Called with this chip's term */
  onRemove: (term: string) => void;
}

/** Removable chip for one artifact name filter term; the search icon sets it apart from tag chips. */
export function ArtifactNameChip({ term, onRemove }: ArtifactNameChipProps) {
  const handleRemove = useCallback(() => onRemove(term), [onRemove, term]);

  return (
    <Chip
      label={term}
      leading={<Search className="m-0.5 h-2.5 w-2.5 text-text-muted" aria-hidden="true" />}
      onRemove={handleRemove}
      removeAriaLabel={`Remove name filter ${term}`}
      className="text-text-neutral"
    />
  );
}
