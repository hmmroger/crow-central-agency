import { useCallback, useMemo } from "react";
import { useRecordNoteVisit } from "../../hooks/use-record-note-visit.js";
import { useResizablePanel } from "../../hooks/use-resizable-panel.js";
import type { HeaderBreadcrumb } from "../../providers/header-provider.types.js";
import { useNotesContext } from "../../providers/notes-provider.js";
import {
  NOTES_SIDEBAR_MAX_WIDTH,
  NOTES_SIDEBAR_MIN_WIDTH,
  NOTES_SIDEBAR_TAB,
  useAppStore,
} from "../../stores/app-store.js";
import { HeaderPortal } from "../layout/header-portal.js";
import { PanelResizeHandle } from "../layout/panel-resize-handle.js";
import { NotesSidebar } from "./notes-sidebar.js";
import { NoteWorkspace } from "./note-workspace.js";

const VIEW_TITLE = "Notes";
/** Note ids are lowercased, so an uppercase id never collides with one */
const TRASH_CRUMB_ID = "TRASH";

/** Notes layout and header; the open note is the active tab's selection. */
export function NotesView() {
  const { getNote, getAncestorIds } = useNotesContext();
  const sidebarWidth = useAppStore((state) => state.notesSidebarWidth);
  const setSidebarWidth = useAppStore((state) => state.setNotesSidebarWidth);
  const isTrashTab = useAppStore((state) => state.notesSidebarTab === NOTES_SIDEBAR_TAB.TRASH);
  const openNoteId = useAppStore((state) => (isTrashTab ? state.selectedTrashNoteId : state.selectedNoteId));
  const goToNote = useAppStore((state) => state.goToNote);
  const selectTrashNote = useAppStore((state) => state.selectTrashNote);
  const selectNote = useAppStore((state) => state.selectNote);
  const setSidebarTab = useAppStore((state) => state.setNotesSidebarTab);

  useRecordNoteVisit(isTrashTab ? undefined : openNoteId);

  const resizeHandle = useResizablePanel({
    minWidth: NOTES_SIDEBAR_MIN_WIDTH,
    maxWidth: NOTES_SIDEBAR_MAX_WIDTH,
    currentWidth: sidebarWidth,
    onResize: setSidebarWidth,
    direction: "left",
  });

  const breadcrumbs = useMemo<HeaderBreadcrumb[]>(() => {
    // Folders aren't rows in the Tags tree, so a live folder crumb opens it in the Notes tab.
    const selectFolder = isTrashTab ? selectTrashNote : goToNote;
    const pathCrumbs: HeaderBreadcrumb[] = [];
    if (openNoteId) {
      for (const folderId of getAncestorIds(openNoteId)) {
        pathCrumbs.push({
          id: folderId,
          label: getNote(folderId)?.name ?? folderId,
          onClick: () => selectFolder(folderId),
        });
      }

      pathCrumbs.push({ id: openNoteId, label: getNote(openNoteId)?.name ?? openNoteId });
    }

    if (!isTrashTab) {
      return pathCrumbs;
    }

    const trashCrumb: HeaderBreadcrumb = { id: TRASH_CRUMB_ID, label: "Trash", onClick: () => selectTrashNote() };
    return [trashCrumb].concat(pathCrumbs);
  }, [openNoteId, isTrashTab, getAncestorIds, getNote, selectTrashNote, goToNote]);

  const handleTitleClick = useCallback(() => {
    setSidebarTab(NOTES_SIDEBAR_TAB.NOTES);
    selectNote();
  }, [setSidebarTab, selectNote]);

  return (
    <div className="flex h-full">
      <HeaderPortal title={VIEW_TITLE} onTitleClick={handleTitleClick} breadcrumbs={breadcrumbs} />
      <aside
        style={{ width: sidebarWidth }}
        className="flex shrink-0 flex-col overflow-hidden border-r border-border-subtle p-2"
      >
        <NotesSidebar />
      </aside>

      <PanelResizeHandle onPointerDown={resizeHandle.handlePointerDown} onKeyDown={resizeHandle.handleKeyDown} />

      <section className="flex-1 min-w-0 overflow-hidden">
        <NoteWorkspace key={openNoteId} noteId={openNoteId} />
      </section>
    </div>
  );
}
