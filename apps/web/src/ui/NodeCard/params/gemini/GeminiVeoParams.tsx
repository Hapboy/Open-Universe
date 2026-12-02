import { Controller } from "react-hook-form";
import { edgeInput } from "@/core/graph.ts";
import type { GenerationHistoryState } from "@/types.ts";
import { WirableTextField } from "@/ui/NodeCard/params/common/WirableTextField.tsx";
import type { EEP } from "@/ui/NodeCard/params/common/types.ts";
import { useNodeParamsForm } from "@/ui/NodeCard/params/common/useNodeParamsForm.ts";
import { geminiVeoParamsSchema } from "@/schemas/gemini/geminiVeo.schema.ts";
import { wiredFieldDisplayValue } from "@/ui/NodeCard/params/gemini/geminiFieldHelpers.ts";
import { VeoModelFields } from "@/ui/NodeCard/params/gemini/VeoModelFields.tsx";

export function GeminiVeoParams({ node, params, edges, resolved, updateNodeParam }: EEP) {
    const prompt = edgeInput(node.data, edges, resolved, 0);
    const { control } = useNodeParamsForm(geminiVeoParamsSchema, params);
    return (
        <>
            <Controller
                control={control}
                name="prompt"
                render={({ field }) => (
                    <WirableTextField
                        label="Промпт"
                        node={node}
                        paramKey="prompt"
                        params={params}
                        wired={prompt.wired}
                        liveValue={wiredFieldDisplayValue(
                            node.data.generation as GenerationHistoryState | undefined,
                            prompt.value,
                            "prompt",
                        )}
                        updateNodeParam={updateNodeParam}
                        value={field.value}
                        onChange={field.onChange}
                    />
                )}
            />
            <VeoModelFields
                paramsSlice={params}
                onFieldChange={(key, value) => updateNodeParam(node.id, key, value)}
            />
        </>
    );
}
