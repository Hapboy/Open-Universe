import { Controller } from "react-hook-form";
import { edgeInput } from "@/core/graph.ts";
import type { GenerationHistoryState } from "@/types.ts";
import { WirableTextField } from "@/ui/NodeCard/params/common/WirableTextField.tsx";
import type { EEP } from "@/ui/NodeCard/params/common/types.ts";
import { useNodeParamsForm } from "@/ui/NodeCard/params/common/useNodeParamsForm.ts";
import { geminiVisionParamsSchema } from "@/schemas/gemini/geminiVision.schema.ts";
import { SelectField } from "@/ui/components/SelectField/SelectField.tsx";
import {
    wiredFieldDisplayValue,
    modelOptions,
} from "@/ui/NodeCard/params/gemini/geminiFieldHelpers.ts";
import { useGeminiModels } from "@/ui/NodeCard/params/gemini/useGeminiModels.ts";

export function GeminiVisionParams({ node, params, edges, resolved, updateNodeParam }: EEP) {
    const MODELS = useGeminiModels(params.model as string);
    const query = edgeInput(node.data, edges, resolved, 1);
    const { control, isFieldValid } = useNodeParamsForm(geminiVisionParamsSchema, params);
    return (
        <>
            <Controller
                control={control}
                name="query"
                render={({ field }) => (
                    <WirableTextField
                        label="Запрос к изображению"
                        node={node}
                        paramKey="query"
                        params={params}
                        wired={query.wired}
                        liveValue={wiredFieldDisplayValue(
                            node.data.generation as GenerationHistoryState | undefined,
                            query.value,
                            "query",
                        )}
                        updateNodeParam={updateNodeParam}
                        value={field.value}
                        onChange={field.onChange}
                    />
                )}
            />
            <Controller
                control={control}
                name="model"
                render={({ field }) => (
                    <SelectField
                        label="Модель"
                        value={field.value}
                        onChange={(v) => {
                            field.onChange(v);
                            if (isFieldValid("model", v)) updateNodeParam(node.id, "model", v);
                        }}
                        options={modelOptions(MODELS)}
                    />
                )}
            />
        </>
    );
}
