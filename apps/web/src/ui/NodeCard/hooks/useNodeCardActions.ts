import { useState } from "react";
import type { NodeType } from "@hayverse/shared";
import type { NodeParams } from "@/types.ts";
import { NODE_TEMPLATES, RICH_ENTITY_NODE_TYPES } from "@/data/nodes.ts";
import { useGraphContext } from "@/store/contexts/GraphContext.tsx";

// Node card chrome actions: rename, header toggles (pin labels, prompt
// panel, JSON preview), the ⋯ menu (duplicate/delete) and dynamic pins.
export function useNodeCardActions({ id, data }: { id: string; data: NodeParams }) {
    const {
        updateNodeParam,
        addEntityInput,
        removePinInput,
        duplicateNode,
        deleteNode,
        renameNode,
        setNodeField,
        selectNode,
    } = useGraphContext();

    const [editingLabel, setEditingLabel] = useState(false);
    const startRename = () => setEditingLabel(true);
    const commitRename = (label: string) => {
        renameNode(id, label);
        setEditingLabel(false);
    };
    const cancelRename = () => setEditingLabel(false);

    const togglePinLabels = () => setNodeField(id, { pinLabelsWide: !data.pinLabelsWide });
    const togglePromptPanel = () => setNodeField(id, { promptPanelOpen: !data.promptPanelOpen });

    // Which node types offer the "show JSON" menu toggle: rich entities show
    // their own params (see useNodePromptPreview). output_scene no longer has
    // one — its own "inspect internal state" affordance is the prompt
    // side-panel (promptPanelOpen).
    const jsonPreviewMenu = RICH_ENTITY_NODE_TYPES.has(data.nodeType)
        ? {
              jsonPreviewVisible: !!data.showJsonPreview,
              onToggleJsonPreview: () =>
                  setNodeField(id, { showJsonPreview: !data.showJsonPreview }),
          }
        : {};

    const duplicate = () => duplicateNode(id);
    const remove = () => {
        deleteNode(id);
        selectNode(null);
    };

    const removePin = (portId: string) => removePinInput(id, portId);
    const addEntityPin = (type: NodeType) => addEntityInput(id, type, NODE_TEMPLATES[type].label);

    const setAdditionalDescription = (v: string) => updateNodeParam(id, "additionalDescription", v);

    return {
        editingLabel,
        startRename,
        commitRename,
        cancelRename,
        togglePinLabels,
        togglePromptPanel,
        jsonPreviewMenu,
        duplicate,
        remove,
        removePin,
        addEntityPin,
        setAdditionalDescription,
    };
}
