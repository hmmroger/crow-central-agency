import { useMemo, useState } from "react";
import { Bot, Network } from "lucide-react";
import { useAgentsContext } from "../../providers/agents-provider.js";
import { ContextMenuTypes, type ContextMenuAction } from "../../providers/context-menu-provider.types.js";
import type { HeaderBreadcrumb, HeaderDropdownConfig } from "../../providers/header-provider.types.js";
import { HeaderPortal } from "../layout/header-portal.js";
import { GraphCanvas } from "./graph-canvas.js";

const VIEW_TITLE = "Circles Map";
const HEADER_FOCUS_DROPDOWN_ID = "header-graph-focus-selector";

/**
 * Full-screen graph view — accessible from the sidebar.
 * Wraps GraphCanvas with zoom controls and legend overlays, and owns the
 * header agent-focus picker that narrows the map to one agent's neighbourhood.
 */
export function GraphView() {
  const { agents, getAgent } = useAgentsContext();
  const [focusedAgentId, setFocusedAgentId] = useState<string | undefined>(undefined);
  const focusedAgent = getAgent(focusedAgentId);

  const headerDropdown = useMemo<HeaderDropdownConfig>(() => {
    const agentItems: ContextMenuAction[] = agents
      .map((agent) => ({
        type: ContextMenuTypes.action,
        label: agent.name,
        icon: Bot,
        onClick: () => setFocusedAgentId(agent.id),
        selected: agent.id === focusedAgent?.id,
      }))
      .sort((item1, item2) => item1.label.localeCompare(item2.label));

    const allAgentsItem: ContextMenuAction = {
      type: ContextMenuTypes.action,
      label: "All agents",
      icon: Network,
      onClick: () => setFocusedAgentId(undefined),
      selected: !focusedAgent,
    };

    return { menuId: HEADER_FOCUS_DROPDOWN_ID, items: [allAgentsItem].concat(agentItems) };
  }, [agents, focusedAgent]);

  const breadcrumbs = useMemo<HeaderBreadcrumb[] | undefined>(
    () => (focusedAgent ? [{ id: focusedAgent.id, label: focusedAgent.name }] : undefined),
    [focusedAgent]
  );

  return (
    <div className="flex flex-col h-full">
      <HeaderPortal title={VIEW_TITLE} dropdown={headerDropdown} breadcrumbs={breadcrumbs} />
      <GraphCanvas className="relative flex-1" focusAgentId={focusedAgent?.id} showControls showLegend />
    </div>
  );
}
