import React, { useCallback, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import type { NodeType } from "@hayverse/shared";
import { useGraphContext } from "@/store/contexts/GraphContext.tsx";
import { useToastContext } from "@/store/contexts/ToastContext.tsx";

type BrowserAt = {
    screen: { x: number; y: number };
    flow: { x: number; y: number };
    maxY: number;
};

// Double-click on empty canvas opens the node browser there; picking a type
// creates the node at that flow position. Must run inside ReactFlowProvider.
export function useCanvasNodeBrowser() {
    const { createNode, selectNode } = useGraphContext();
    const { showToast } = useToastContext();
    const { screenToFlowPosition } = useReactFlow();
    const [browserAt, setBrowserAt] = useState<BrowserAt | null>(null);

    const onCanvasDoubleClick = useCallback(
        (e: React.MouseEvent<HTMLDivElement>) => {
            if (!(e.target as HTMLElement).classList.contains("react-flow__pane")) return;

            const flow = screenToFlowPosition({ x: e.clientX, y: e.clientY });
            // Clamp the popup to the canvas's own bottom edge, not the full
            // window — the canvas visually ends where the Timeline panel
            // begins, but window.innerHeight includes that reserved space too.
            const canvasBottom = e.currentTarget.getBoundingClientRect().bottom;
            setBrowserAt({ screen: { x: e.clientX, y: e.clientY }, flow, maxY: canvasBottom });
        },
        [screenToFlowPosition],
    );

    const onBrowserSelect = useCallback(
        (type: NodeType) => {
            if (!browserAt) return;
            const node = createNode(type, browserAt.flow.x, browserAt.flow.y);
            if (node) {
                selectNode(node.id);
                if (type === "pinterest_board") {
                    showToast("Pinterest: добавляем доску...");
                }
            }
            setBrowserAt(null);
        },
        [browserAt, createNode, selectNode, showToast],
    );

    const closeBrowser = useCallback(() => setBrowserAt(null), []);

    return { browserAt, onCanvasDoubleClick, onBrowserSelect, closeBrowser };
}
