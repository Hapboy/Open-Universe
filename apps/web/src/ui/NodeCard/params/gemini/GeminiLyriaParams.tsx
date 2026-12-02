import { Controller } from "react-hook-form";
import { edgeInput } from "@/core/graph.ts";
import type { GenerationHistoryState } from "@/types.ts";
import { WirableTextField } from "@/ui/NodeCard/params/common/WirableTextField.tsx";
import type { EEP } from "@/ui/NodeCard/params/common/types.ts";
import { useNodeParamsForm } from "@/ui/NodeCard/params/common/useNodeParamsForm.ts";
import { geminiLyriaParamsSchema, LYRIA_MODELS } from "@/schemas/gemini/geminiLyria.schema.ts";
import { SelectField } from "@/ui/components/SelectField/SelectField.tsx";
import { SeedField } from "@/ui/components/SeedField/SeedField.tsx";
import {
    wiredFieldDisplayValue,
    modelOptions,
} from "@/ui/NodeCard/params/gemini/geminiFieldHelpers.ts";

export function GeminiLyriaParams({ node, params, edges, resolved, updateNodeParam }: EEP) {
    const prompt = edgeInput(node.data, edges, resolved, 0);
    const { control, isFieldValid } = useNodeParamsForm(geminiLyriaParamsSchema, params);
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
                        options={modelOptions(LYRIA_MODELS)}
                    />
                )}
            />
            <Controller
                control={control}
                name="seed"
                render={({ field }) => (
                    <SeedField
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={(v) => {
                            field.onBlur();
                            if (isFieldValid("seed", v)) updateNodeParam(node.id, "seed", v);
                        }}
                        randomize={params.randomizeSeed !== false}
                        onRandomizeChange={(v) => updateNodeParam(node.id, "randomizeSeed", v)}
                    />
                )}
            />
        </>
    );
}
