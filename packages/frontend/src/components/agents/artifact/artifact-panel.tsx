import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { ENTITY_TYPE } from "@crow-central-agency/shared";
import type { ArtifactMetadata } from "@crow-central-agency/shared";
import { deleteAgentArtifact, deleteCircleArtifact, unwrapResponse } from "../../../services/api-client.js";
import { useConfirmDialog } from "../../../hooks/dialogs/use-confirm-dialog.js";
import { useOpenArtifactViewer } from "./use-open-artifact-viewer.js";
import { ArtifactItem } from "./artifact-item.js";
import { ArtifactFilter } from "./artifact-filter.js";
import { normalizeArtifactNameTerm } from "./artifact-name-term.js";
import { ArtifactViewer } from "./artifact-viewer.js";

interface ArtifactPanelProps {
  artifacts: ArtifactMetadata[];
  loading: boolean;
  isError: boolean;
  onRefresh: () => void;
  onAdd?: () => void;
  label: string;
}

/** Stable identity for an artifact within a panel's list */
function buildArtifactKey(artifact: ArtifactMetadata): string {
  return `${artifact.entityId}/${artifact.filename}`;
}

/**
 * Browse a list of artifacts. Shows file list with click to view content.
 */
export function ArtifactPanel({ artifacts, loading, isError, onRefresh, onAdd, label }: ArtifactPanelProps) {
  const [selectedKey, setSelectedKey] = useState<string | undefined>(undefined);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [nameTerms, setNameTerms] = useState<string[]>([]);
  const [filterText, setFilterText] = useState("");

  const handleRefresh = useCallback(() => {
    onRefresh();
  }, [onRefresh]);

  const confirm = useConfirmDialog();
  const openArtifactViewer = useOpenArtifactViewer();

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const artifact of artifacts) {
      for (const tag of artifact.tags ?? []) {
        tagSet.add(tag);
      }
    }

    return [...tagSet].sort();
  }, [artifacts]);

  // Derive the open artifact from the live list (by key) so its tags stay current after a
  // refetch following an edit; the selection drops automatically when it no longer exists.
  const selectedArtifact = useMemo(
    () => (selectedKey ? artifacts.find((artifact) => buildArtifactKey(artifact) === selectedKey) : undefined),
    [artifacts, selectedKey]
  );

  useEffect(() => {
    if (selectedKey && !selectedArtifact) {
      setSelectedKey(undefined);
    }
  }, [selectedKey, selectedArtifact]);

  const handleSelect = useCallback((artifact: ArtifactMetadata) => {
    setSelectedKey(buildArtifactKey(artifact));
  }, []);

  const handleCloseViewer = useCallback(() => {
    setSelectedKey(undefined);
  }, []);

  // Ignore any selected tag no longer present in the list (e.g. after a refetch)
  const activeTags = useMemo(() => selectedTags.filter((tag) => allTags.includes(tag)), [selectedTags, allTags]);

  const filterTerm = normalizeArtifactNameTerm(filterText);

  const filteredArtifacts = useMemo(() => {
    const activeNameTerms = filterTerm.length > 0 ? nameTerms.concat(filterTerm) : nameTerms;
    if (activeTags.length === 0 && activeNameTerms.length === 0) {
      return artifacts;
    }

    return artifacts.filter((artifact) => {
      const filename = normalizeArtifactNameTerm(artifact.filename);
      return (
        activeNameTerms.every((term) => filename.includes(term)) &&
        activeTags.every((tag) => artifact.tags?.includes(tag))
      );
    });
  }, [artifacts, activeTags, nameTerms, filterTerm]);

  const handleToggleTag = useCallback(
    (tag: string) => {
      setSelectedTags((current) => {
        // Drop any tag no longer present in the list so state never accumulates ghosts
        const valid = current.filter((value) => allTags.includes(value));
        return valid.includes(tag) ? valid.filter((value) => value !== tag) : [...valid, tag];
      });
    },
    [allTags]
  );

  const handleToggleNameTerm = useCallback((term: string) => {
    setNameTerms((current) =>
      current.includes(term) ? current.filter((value) => value !== term) : current.concat(term)
    );
  }, []);

  const handleClearFilter = useCallback(() => {
    setSelectedTags([]);
    setNameTerms([]);
    setFilterText("");
  }, []);

  const handleDelete = useCallback(
    (artifact: ArtifactMetadata) => {
      confirm({
        title: "Delete Artifact",
        message: `Are you sure you want to delete "${artifact.filename}"?`,
        confirmLabel: "Delete",
        destructive: true,
        onConfirm: async () => {
          const isCircle = artifact.entityType === ENTITY_TYPE.AGENT_CIRCLE;
          const response = isCircle
            ? await deleteCircleArtifact(artifact.entityId, artifact.filename)
            : await deleteAgentArtifact(artifact.entityId, artifact.filename);

          unwrapResponse(response);
          onRefresh();
        },
      });
    },
    [confirm, onRefresh]
  );

  if (selectedArtifact) {
    return (
      <ArtifactViewer
        key={selectedKey}
        artifact={selectedArtifact}
        availableTags={allTags}
        onUpdated={onRefresh}
        onClose={handleCloseViewer}
      />
    );
  }

  return (
    <div className="flex flex-col h-full border-l border-border-subtle bg-surface">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border-subtle">
        <span className="text-sm font-medium text-text-neutral">{label}</span>
        <div className="flex items-center gap-0.5">
          {onAdd && (
            <button
              type="button"
              className="p-1 rounded text-text-muted hover:text-text-base hover:bg-surface-elevated transition-colors"
              onClick={onAdd}
              title="Add artifact"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            className="p-1 rounded text-text-muted hover:text-text-base hover:bg-surface-elevated transition-colors"
            onClick={handleRefresh}
            title="Refresh"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {artifacts.length > 0 && (
        <div className="px-3 py-2 border-b border-border-subtle">
          <ArtifactFilter
            availableTags={allTags}
            selectedTags={activeTags}
            nameTerms={nameTerms}
            filterText={filterText}
            filterTerm={filterTerm}
            onFilterTextChange={setFilterText}
            onToggleTag={handleToggleTag}
            onToggleNameTerm={handleToggleNameTerm}
            onClear={handleClearFilter}
          />
        </div>
      )}

      {/* File list */}
      <div className="flex-1 overflow-y-auto">
        {loading && <div className="p-3 text-xs text-text-muted">Loading...</div>}

        {!loading && isError && (
          <div className="p-3 text-xs text-error">Failed to load artifacts. Use the refresh button to retry.</div>
        )}

        {!loading && !isError && artifacts.length === 0 && (
          <div className="p-3 text-xs text-text-muted italic">No artifacts</div>
        )}

        {!loading && !isError && artifacts.length > 0 && filteredArtifacts.length === 0 && (
          <div className="p-3 text-xs text-text-muted italic">No artifacts match the current filter.</div>
        )}

        {filteredArtifacts.map((artifact) => (
          <ArtifactItem
            key={buildArtifactKey(artifact)}
            artifact={artifact}
            onClick={() => handleSelect(artifact)}
            onExpand={openArtifactViewer}
            onDelete={handleDelete}
          />
        ))}
      </div>
    </div>
  );
}
