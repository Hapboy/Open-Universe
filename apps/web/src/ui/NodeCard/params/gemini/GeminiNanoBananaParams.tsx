import { Controller } from "react-hook-form";
import { edgeInput } from "@/core/graph.ts";
import type { GenerationHistoryState } from "@/types.ts";
import { WirableTextField } from "@/ui/NodeCard/params/common/WirableTextField.tsx";
import type { EEP } from "@/ui/NodeCard/params/common/types.ts";
import { useNodeParamsForm } from "@/ui/NodeCard/params/common/useNodeParamsForm.ts";
import { geminiNanoBananaParamsSchema } from "@/schemas/gemini/geminiNanoBanana.schema.ts";
import { IconButton } from "@/ui/components/IconButton/IconButton.tsx";
import { wiredFieldDisplayValue } from "@/ui/NodeCard/params/gemini/geminiFieldHelpers.ts";
import { NanoBananaModelFields } from "@/ui/NodeCard/params/gemini/NanoBananaModelFields.tsx";

const MAX_NANO_BANANA_REFERENCE_IMAGES = 14;

export function GeminiNanoBananaParams({
    node,
    params,
    edges,
    resolved,
    updateNodeParam,
    addImageInput,
}: EEP & {
    addImageInput: (id: string) => void;
}) {
    const prompt = edgeInput(node.data, edges, resolved, 0);
    const imageCount = node.data.inputs.length - 1;
    const atLimit = imageCount >= MAX_NANO_BANANA_REFERENCE_IMAGES;
    const { control } = useNodeParamsForm(geminiNanoBananaParamsSchema, params);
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
            <NanoBananaModelFields
                paramsSlice={params}
                onFieldChange={(key, value) => updateNodeParam(node.id, key, value)}
                modelRowAction={
                    <IconButton
                        icon="plus"
                        disabled={atLimit}
                        onClick={() => addImageInput(node.id)}
                        title={
                            atLimit
                                ? "Достигнут лимит Nano Banana — 14 изображений"
                                : "Добавить референсное изображение"
                        }
                    />
                }
            />
        </>
    );
}
