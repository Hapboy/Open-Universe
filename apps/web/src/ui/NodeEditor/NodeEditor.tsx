import {
    ReactFlow,
    ReactFlowProvider,
    Background,
    Controls,
    MiniMap,
    type NodeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { NodeCard } from "@/ui/NodeCard/NodeCard.tsx";
import { NodeBrowser } from "@/ui/NodeBrowser/NodeBrowser.tsx";
import { useCanvasGraph } from "@/ui/NodeEditor/hooks/useCanvasGraph.ts";
import { useCanvasNodeBrowser } from "@/ui/NodeEditor/hooks/useCanvasNodeBrowser.ts";
import { useCanvasShortcuts } from "@/ui/NodeEditor/hooks/useCanvasShortcuts.ts";
import type { NodeParams } from "@/types.ts";
import styles from "@/ui/NodeEditor/NodeEditor.module.css";

const nodeTypes: NodeTypes = { custom: NodeCard as unknown as NodeTypes["custom"] };

function NodeEditorCanvas() {
    const { showMiniMap, ...flowProps } = useCanvasGraph();
    const { browserAt, onCanvasDoubleClick, onBrowserSelect, closeBrowser } =
        useCanvasNodeBrowser();
    useCanvasShortcuts();

    return (
        <div
            className={styles.canvasWrap}
            id="canvasWrap"
            style={{ position: "relative", width: "100%", height: "100%" }}
            onDoubleClick={onCanvasDoubleClick}>
            <ReactFlow
                {...flowProps}
                nodeTypes={nodeTypes}
                fitView
                deleteKeyCode="Delete"
                zoomOnDoubleClick={false}
                minZoom={0.05}
                proOptions={{ hideAttribution: true }}>
                <Background gap={20} size={1} color="var(--color-border)" />
                <Controls />
                {showMiniMap && (
                    <MiniMap
                        nodeColor={(n) => (n.data as NodeParams).color || "#888"}
                        style={{
                            background: "var(--color-bg-card)",
                            border: "1px solid var(--color-border)",
                            borderRadius: 6,
                        }}
                    />
                )}
            </ReactFlow>
            {browserAt && (
                <NodeBrowser
                    screenPos={browserAt.screen}
                    maxY={browserAt.maxY}
                    onSelect={onBrowserSelect}
                    onClose={closeBrowser}
                />
            )}
        </div>
    );
}

export function NodeEditor() {
    return (
        <ReactFlowProvider>
            <NodeEditorCanvas />
        </ReactFlowProvider>
    );
}
