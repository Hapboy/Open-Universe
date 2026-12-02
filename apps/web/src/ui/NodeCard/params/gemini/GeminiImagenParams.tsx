import { Controller } from "react-hook-form";
import { edgeInput } from "@/core/graph.ts";
import type { GenerationHistoryState } from "@/types.ts";
import { WirableTextField } from "@/ui/NodeCard/params/common/WirableTextField.tsx";
import type { EEP } from "@/ui/NodeCard/params/common/types.ts";
import { useNodeParamsForm } from "@/ui/NodeCard/params/common/useNodeParamsForm.ts";
import { geminiImagenParamsSchema, IMAGEN_MODELS } from "@/schemas/gemini/geminiImagen.schema.ts";
import { SelectField } from "@/ui/components/SelectField/SelectField.tsx";
import { TextField } from "@/ui/components/TextField/TextField.tsx";
import { SeedField } from "@/ui/components/SeedField/SeedField.tsx";
import { Switch } from "@/ui/components/Switch/Switch.tsx";
import sharedStyles from "@/styles/shared.module.css";
import {
    wiredFieldDisplayValue,
    modelOptions,
    ENTERPRISE_ONLY_HINT,
} from "@/ui/NodeCard/params/gemini/geminiFieldHelpers.ts";

const PERSON_GENERATION_OPTIONS = [
    { value: "DONT_ALLOW", label: "Запрещено" },
    { value: "ALLOW_ADULT", label: "Только взрослые" },
    { value: "ALLOW_ALL", label: "Все" },
];

const SAFETY_FILTER_OPTIONS = [
    "BLOCK_LOW_AND_ABOVE",
    "BLOCK_MEDIUM_AND_ABOVE",
    "BLOCK_ONLY_HIGH",
    "BLOCK_NONE",
];

const OUTPUT_MIME_OPTIONS = [
    { value: "image/png", label: "PNG" },
    { value: "image/jpeg", label: "JPEG" },
];

const LANGUAGE_OPTIONS = ["auto", "en", "ja", "ko", "hi", "zh", "pt", "es"];

// Confirmed via Google's docs: Imagen 4 Fast has a fixed output size and
// rejects imageSize outright, unlike Standard/Ultra.
const IMAGEN_FAST_FIXED_SIZE_HINT = "Imagen 4 Fast использует фиксированный размер вывода";

export function GeminiImagenParams({ node, params, edges, resolved, updateNodeParam }: EEP) {
    const RATIOS = ["16:9", "1:1", "9:16", "4:3", "3:4"];
    const RESOLUTIONS = ["1K", "2K"];
    const prompt = edgeInput(node.data, edges, resolved, 0);
    const isJpeg = params.outputMimeType === "image/jpeg";
    const isFastModel = params.model === "imagen-4.0-fast-generate-001";
    const { control, isFieldValid } = useNodeParamsForm(geminiImagenParamsSchema, params);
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
                        options={modelOptions(IMAGEN_MODELS)}
                    />
                )}
            />
            <div className={sharedStyles.row2}>
                <Controller
                    control={control}
                    name="aspectRatio"
                    render={({ field }) => (
                        <SelectField
                            label="Соотношение сторон"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("aspectRatio", v))
                                    updateNodeParam(node.id, "aspectRatio", v);
                            }}
                            options={RATIOS}
                        />
                    )}
                />
                <Controller
                    control={control}
                    name="resolution"
                    render={({ field }) => (
                        <SelectField
                            label="Разрешение"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("resolution", v))
                                    updateNodeParam(node.id, "resolution", v);
                            }}
                            options={RESOLUTIONS}
                            disabled={isFastModel}
                            title={isFastModel ? IMAGEN_FAST_FIXED_SIZE_HINT : undefined}
                        />
                    )}
                />
            </div>
            <Controller
                control={control}
                name="negativePrompt"
                render={({ field }) => (
                    <TextField
                        label="Негативный промпт"
                        disabled
                        value={field.value}
                        onChange={field.onChange}
                        title={ENTERPRISE_ONLY_HINT}
                    />
                )}
            />
            <Controller
                control={control}
                name="numberOfImages"
                render={({ field }) => (
                    <SelectField
                        label="Количество изображений"
                        value={String(field.value ?? 1)}
                        onChange={(v) => {
                            const n = Number(v);
                            field.onChange(n);
                            if (isFieldValid("numberOfImages", n))
                                updateNodeParam(node.id, "numberOfImages", n);
                        }}
                        options={["1", "2", "3", "4"]}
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
                        disabled
                        title={ENTERPRISE_ONLY_HINT}
                    />
                )}
            />
            <Controller
                control={control}
                name="guidanceScale"
                render={({ field }) => (
                    <TextField
                        label="Guidance Scale"
                        placeholder="авто"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={(v) => {
                            field.onBlur();
                            if (isFieldValid("guidanceScale", v))
                                updateNodeParam(node.id, "guidanceScale", v);
                        }}
                    />
                )}
            />
            <Controller
                control={control}
                name="personGeneration"
                render={({ field }) => (
                    <SelectField
                        label="Генерация людей"
                        value={field.value}
                        onChange={(v) => {
                            field.onChange(v);
                            if (isFieldValid("personGeneration", v))
                                updateNodeParam(node.id, "personGeneration", v);
                        }}
                        options={PERSON_GENERATION_OPTIONS}
                    />
                )}
            />
            <Controller
                control={control}
                name="safetyFilterLevel"
                render={({ field }) => (
                    <SelectField
                        label="Уровень safety-фильтра"
                        value={field.value}
                        onChange={(v) => {
                            field.onChange(v);
                            if (isFieldValid("safetyFilterLevel", v))
                                updateNodeParam(node.id, "safetyFilterLevel", v);
                        }}
                        options={SAFETY_FILTER_OPTIONS}
                    />
                )}
            />
            <Controller
                control={control}
                name="outputMimeType"
                render={({ field }) => (
                    <SelectField
                        label="Формат вывода"
                        value={field.value}
                        onChange={(v) => {
                            field.onChange(v);
                            if (isFieldValid("outputMimeType", v))
                                updateNodeParam(node.id, "outputMimeType", v);
                        }}
                        options={OUTPUT_MIME_OPTIONS}
                    />
                )}
            />
            {isJpeg && (
                <Controller
                    control={control}
                    name="outputCompressionQuality"
                    render={({ field, fieldState }) => (
                        <TextField
                            label="Качество JPEG (0-100)"
                            value={String(field.value ?? "")}
                            onChange={(v) => field.onChange(Number(v))}
                            onBlur={(v) => {
                                field.onBlur();
                                if (isFieldValid("outputCompressionQuality", Number(v)))
                                    updateNodeParam(node.id, "outputCompressionQuality", Number(v));
                            }}
                            error={fieldState.error?.message}
                        />
                    )}
                />
            )}
            <Controller
                control={control}
                name="language"
                render={({ field }) => (
                    <SelectField
                        label="Язык промпта"
                        value={field.value}
                        onChange={field.onChange}
                        options={LANGUAGE_OPTIONS}
                        disabled
                        title={ENTERPRISE_ONLY_HINT}
                    />
                )}
            />
            <Controller
                control={control}
                name="enhancePrompt"
                render={({ field }) => (
                    <Switch
                        label="Улучшить промпт"
                        value={!!field.value}
                        onChange={field.onChange}
                        disabled
                        title={ENTERPRISE_ONLY_HINT}
                    />
                )}
            />
        </>
    );
}
