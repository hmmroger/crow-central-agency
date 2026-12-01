import { useCallback, useEffect, useMemo, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ENTITY_TYPE, type GraphData, type GraphNodePosition } from "@crow-central-agency/shared";
import { useGraphQuery } from "../../hooks/queries/use-graph-query.js";
import { useClearGraphPositions, useSaveGraphPositions } from "../../hooks/queries/use-graph-mutations.js";
import { graphKeys } from "../../services/query-keys.js";
import { useGraphInstance } from "./use-graph-instance.js";
import { useGraphAgentStatus } from "./use-graph-agent-status.js";
import { useOpenFragmentViewer } from "./use-open-fragment-viewer.js";
import { GraphControls } from "./graph-controls.js";
import { GraphLegend } from "./graph-legend.js";
import { GraphTooltip } from "./graph-tooltip.js";

interface GraphCanvasProps {
  className?: string;
  showControls?: boolean;
  showLegend?: boolean;
  /** When true, fragment nodes and their edges are excluded from the graph */
  hideFragments?: boolean;
  /** When set, only this agent's connected neighbourhood is shown */
  focusAgentId?: string;
}

/** Drops fragment nodes and any edges connected to them */
function excludeFragments(graphData: GraphData): GraphData {
  const fragmentIds = new Set(
    graphData.nodes.filter((node) => node.entityType === ENTITY_TYPE.FRAGMENT).map((node) => node.id)
  );

  return {
    nodes: graphData.nodes.filter((node) => !fragmentIds.has(node.id)),
    edges: graphData.edges.filter((edge) => !fragmentIds.has(edge.source) && !fragmentIds.has(edge.target)),
  };
}

/** Nodes reachable from the agent over drawn edges in either direction, never walking into other agents */
function collectAgentFocus(graphData: GraphData, agentId: string): Set<string> {
  const mapNodeIds = new Set(graphData.nodes.map((node) => node.id));
  const otherAgentIds = new Set(
    graphData.nodes
      .filter((node) => node.entityType === ENTITY_TYPE.AGENT && node.id !== agentId)
      .map((node) => node.id)
  );
  const adjacency = new Map<string, string[]>();
  const linkNodes = (fromId: string, toId: string) => {
    const neighborIds = adjacency.get(fromId);
    if (neighborIds) {
      neighborIds.push(toId);
    } else {
      adjacency.set(fromId, [toId]);
    }
  };

  for (const edge of graphData.edges) {
    if (!mapNodeIds.has(edge.source) || !mapNodeIds.has(edge.target)) {
      continue;
    }

    linkNodes(edge.source, edge.target);
    linkNodes(edge.target, edge.source);
  }

  const focusIds = new Set([agentId]);
  const pendingIds = [agentId];
  for (let nodeId = pendingIds.pop(); nodeId !== undefined; nodeId = pendingIds.pop()) {
    for (const neighborId of adjacency.get(nodeId) ?? []) {
      if (!focusIds.has(neighborId) && !otherAgentIds.has(neighborId)) {
        focusIds.add(neighborId);
        pendingIds.push(neighborId);
      }
    }
  }

  return focusIds;
}

/**
 * Self-contained graph canvas that encapsulates all sigma/graphology hooks.
 * Renders the WebGL graph into a container div.
 * Used by both the full GraphView and the dashboard MiniGraph.
 */
export function GraphCanvas({ className, showControls, showLegend, hideFragments, focusAgentId }: GraphCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { data: graphData } = useGraphQuery();
  const { mutate: saveGraphPositions } = useSaveGraphPositions();
  const { mutate: clearGraphPositions } = useClearGraphPositions();
  const displayData = useMemo(
    () => (graphData && hideFragments ? excludeFragments(graphData) : graphData),
    [graphData, hideFragments]
  );
  const visibleNodeIds = useMemo(
    () => (displayData && focusAgentId ? collectAgentFocus(displayData, focusAgentId) : undefined),
    [displayData, focusAgentId]
  );

  // Dragging persists layout, so it is enabled only on the interactive full graph (controls shown).
  const handlePersistPosition = useCallback(
    (position: GraphNodePosition) => saveGraphPositions([position]),
    [saveGraphPositions]
  );

  // Fragment view is read-only, so it is wired unconditionally (works in the full graph and MiniGraph).
  const openFragmentViewer = useOpenFragmentViewer();
  const handleFragmentClick = useCallback(
    (fragmentId: string) => {
      const node = displayData?.nodes.find((candidate) => candidate.id === fragmentId);
      if (!node) {
        return;
      }

      openFragmentViewer(fragmentId, node.name, node.kind);
    },
    [displayData, openFragmentViewer]
  );

  const { graphRef, sigmaRef, tooltip, resetLayout, frameVisibleNodes } = useGraphInstance(
    containerRef,
    displayData,
    showControls ? handlePersistPosition : undefined,
    handleFragmentClick,
    visibleNodeIds
  );

  useGraphAgentStatus(graphRef);

  useEffect(() => {
    frameVisibleNodes();
  }, [focusAgentId, frameVisibleNodes]);

  const handleResetPositions = useCallback(() => {
    clearGraphPositions(undefined, {
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: graphKeys.data() });
        resetLayout();
      },
    });
  }, [clearGraphPositions, queryClient, resetLayout]);

  return (
    <div className={className}>
      <div ref={containerRef} className="h-full w-full" />
      {tooltip && <GraphTooltip tooltip={tooltip} />}
      {showControls && (
        <GraphControls sigmaRef={sigmaRef} onFit={frameVisibleNodes} onResetPositions={handleResetPositions} />
      )}
      {showLegend && <GraphLegend />}
    </div>
  );
}
