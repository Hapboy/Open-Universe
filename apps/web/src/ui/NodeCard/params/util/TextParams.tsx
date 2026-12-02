import { WirableTextField } from "@/ui/NodeCard/params/common/WirableTextField.tsx";
import type { EEP } from "@/ui/NodeCard/params/common/types.ts";
import { edgeInput } from "@/core/graph.ts";
import { Button } from "@/ui/components/Button/Button.tsx";
import { MAX_TEXT_INPUTS } from "@/data/nodes.ts";

// mirrors GraphContext's own dynamic-field cap

export function TextParams({
    node,
    params,
    edges,
    resolved,
    updateNodeParam,
    addTextInput,
}: EEP & { addTextInput: (id: string) => void }) {
    // Pin 0 is the node's own fixed, non-removable "Text" pin (see nodes.ts)
    // backing this field — legacy graphs saved before that pin existed have
    // none yet, so fall back to a plain unwired field in that case.
    const basePin = node.data.inputs[0];
    const baseInput = basePin
        ? edgeInput(node.data, edges, resolved, 0)
        : { wired: false, value: undefined };
    const extraPins = node.data.inputs.slice(1);
    const atLimit = extraPins.length >= MAX_TEXT_INPUTS;
    return (
        <>
            <WirableTextField
                label={basePin?.name ?? "Text 1"}
                node={node}
                paramKey="text"
                params={params}
                wired={baseInput.wired}
                liveValue={baseInput.value}
                updateNodeParam={updateNodeParam}
            />
            {extraPins.map((port, idx) => {
                const input = edgeInput(node.data, edges, resolved, idx + 1);
                return (
                    <WirableTextField
                        key={port.id}
                        label={port.name}
                        node={node}
                        paramKey={port.id}
                        params={params}
                        wired={input.wired}
                        liveValue={input.value}
                        updateNodeParam={updateNodeParam}
                    />
                );
            })}
            <Button
                icon="plus"
                disabled={atLimit}
                onClick={() => addTextInput(node.id)}
                title={
                    atLimit
                        ? `Достигнут лимит — ${MAX_TEXT_INPUTS} полей`
                        : "Добавить текстовое поле"
                }>
                Добавить текстовое поле
            </Button>
        </>
    );
}
