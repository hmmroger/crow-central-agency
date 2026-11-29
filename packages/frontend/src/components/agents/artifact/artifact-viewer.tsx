import { useEffect, useMemo, useRef } from "react";
import { ArrowLeft } from "lucide-react";
import type { ArtifactMetadata } from "@crow-central-agency/shared";
import {
  isMarkdownRenderedContent,
  useArtifactContentQuery,
} from "../../../hooks/queries/use-artifact-content-query.js";
import { FindBar } from "../../common/find/find-bar.js";
import { useFind } from "../../common/find/use-find.js";
import { FIND_SHORTCUT_SCOPE, type FindShortcutScope } from "../../common/find/find.types.js";
import { ArtifactContentRenderer } from "./artifact-content-renderer.js";
import { ArtifactTagEditor } from "./artifact-tag-editor.js";

interface ArtifactViewerProps {
  artifact: ArtifactMetadata;
  availableTags: string[];
  onUpdated: () => void;
  onClose: () => void;
}

const FIND_SURFACE_KEY = "content";

/**
 * View artifact file content in a slide-over panel.
 * Renders text, markdown, images, or a not-supported message based on content type.
 * The header shows an editable tag control for every artifact, regardless of author.
 * Remounted per artifact by the caller, so find never outlives the artifact it searched.
 */
export function ArtifactViewer({ artifact, availableTags, onUpdated, onClose }: ArtifactViewerProps) {
  const { entityType, entityId, filename } = artifact;
  const { data } = useArtifactContentQuery(entityType, entityId, filename);
  const panelRef = useRef<HTMLDivElement>(null);
  const shortcutScope = useMemo<FindShortcutScope>(
    () => ({ type: FIND_SHORTCUT_SCOPE.REGION, regionRef: panelRef }),
    []
  );
  const find = useFind(isMarkdownRenderedContent(data, filename), FIND_SURFACE_KEY, shortcutScope);

  // The list row that opened the viewer is gone, so focus would otherwise fall outside the panel.
  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      className="flex flex-col h-full border-l border-border-subtle bg-surface outline-none"
    >
      {/* Header */}
      <div className="flex items-start gap-2 px-3 py-2 border-b border-border-subtle">
        <button
          type="button"
          className="shrink-0 p-1 rounded text-text-muted hover:text-text-base hover:bg-surface-elevated transition-colors"
          onClick={onClose}
          aria-label="Back"
          title="Back"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </button>
        <div className="flex flex-col gap-1.5 min-w-0 flex-1 pt-0.5">
          <span className="text-sm font-mono text-text-neutral truncate">{filename}</span>
          <ArtifactTagEditor artifact={artifact} availableTags={availableTags} onUpdated={onUpdated} />
        </div>
      </div>

      {find.isOpen && (
        <FindBar
          inputRef={find.inputRef}
          query={find.query}
          isCaseSensitive={find.isCaseSensitive}
          result={find.result}
          onQueryChange={find.setQuery}
          onCaseSensitiveToggle={find.toggleCaseSensitive}
          onNext={find.next}
          onPrevious={find.previous}
          onClose={find.close}
        />
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3">
        <ArtifactContentRenderer
          entityType={entityType}
          entityId={entityId}
          filename={filename}
          findRef={find.surfaceRef}
          onFindResult={find.onResult}
        />
      </div>
    </div>
  );
}
