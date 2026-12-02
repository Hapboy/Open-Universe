import { useEffect } from "react";
import { useUpdateNodeInternals } from "@xyflow/react";
import type { Port } from "@/types.ts";

// Pins are real flow rows now, so adding/removing one already resizes
// the node wrapper and React Flow's own ResizeObserver should pick up
// new/removed handles on its own. Kept as a cheap, redundant safety net
// in case that observer-driven path ever misses an update — without it,
// a missed update means React Flow can't route an edge to an
// unregistered handle (error #008).
export function useNodeInternalsSync(id: string, inputs: Port[], outputs: Port[]) {
    const updateNodeInternals = useUpdateNodeInternals();
    const inputPinIds = inputs.map((p) => p.id).join("|");
    const outputPinIds = outputs.map((p) => p.id).join("|");
    useEffect(() => {
        updateNodeInternals(id);
    }, [id, inputPinIds, outputPinIds, updateNodeInternals]);
}
