import React, { useCallback, useMemo } from "react";
import type { Node } from "@xyflow/react";
import { useGraphContext } from "@/store/contexts/GraphContext.tsx";
import type { NodeParams } from "@/types.ts";

// Graph state shaped for <ReactFlow>: nodes/edges with selection and colors
// applied, plus change, connect and selection handlers.
export function useCanvasGraph() {
    const {
        nodes,
        edges,
        onNodesChange,
        onEdgesChange,
        onConnect,
        isValidConnection,
        selectNode,
        selectedNodeId,
        showMiniMap,
    } = useGraphContext();

    const onNodeClick = useCallback(
        (_: React.MouseEvent, node: Node) => {
            selectNode(node.id);
        },
        [selectNode],
    );

    const onPaneClick = useCallback(() => {
        selectNode(null);
    }, [selectNode]);

    const onEdgeClick = useCallback(() => {
        selectNode(null);
    }, [selectNode]);

    // output_scene is a singleton per scene, auto-created by the app —
    // `deletable: false` blocks React Flow's own Delete-key removal path for
    // it (deleteKeyCode in NodeEditor); deleting a scene is now only reachable
    // from the Timeline's scene card (see SceneTrackView.tsx's deleteScene call).
    const styledNodes = useMemo(
        () =>
            nodes.map((n) => ({
                ...n,
                selected: n.id === selectedNodeId,
                deletable: n.data.nodeType !== "output_scene",
            })),
        [nodes, selectedNodeId],
    );

    // Edges take on their source node's own color (the same value driving
    // that node's left-border accent, see NodeCard.module.css's --nc) —
    // answers "what kind of thing is this wire carrying" at a glance,
    // entity-colored wires included, without needing per-port color logic
    // here. Inline `style` wins over xyflow's own stylesheet regardless of
    // specificity, so selection is signaled via stroke width instead of the
    // library's default color swap.
    const nodeColorById = useMemo(() => {
        const map = new Map<string, string>();
        nodes.forEach((n) => map.set(n.id, (n.data as NodeParams).color));
        return map;
    }, [nodes]);
    const styledEdges = useMemo(
        () =>
            edges.map((e) => ({
                ...e,
                style: {
                    stroke: nodeColorById.get(e.source) ?? "var(--color-border-hover)",
                    strokeWidth: e.selected ? 2.5 : 1.5,
                },
            })),
        [edges, nodeColorById],
    );

    return {
        nodes: styledNodes,
        edges: styledEdges,
        onNodesChange,
        onEdgesChange,
        onConnect,
        isValidConnection,
        onNodeClick,
        onPaneClick,
        onEdgeClick,
        showMiniMap,
    };
}
