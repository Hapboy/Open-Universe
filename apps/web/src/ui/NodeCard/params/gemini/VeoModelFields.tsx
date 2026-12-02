import { Controller } from "react-hook-form";
import { useNodeParamsForm } from "@/ui/NodeCard/params/common/useNodeParamsForm.ts";
import { geminiVeoParamsSchema, VEO_MODELS } from "@/schemas/gemini/geminiVeo.schema.ts";
import { SelectField } from "@/ui/components/SelectField/SelectField.tsx";
import { TextField } from "@/ui/components/TextField/TextField.tsx";
import { SeedField } from "@/ui/components/SeedField/SeedField.tsx";
import { Switch } from "@/ui/components/Switch/Switch.tsx";
import sharedStyles from "@/styles/shared.module.css";
import {
    modelOptions,
    ENTERPRISE_ONLY_HINT,
} from "@/ui/NodeCard/params/gemini/geminiFieldHelpers.ts";

// Confirmed by hitting the live API: every veo-3.1-*-preview model currently
// available on this key rejects these fields outright ("currently not
// supported" / "not supported by this model"), regardless of value.
const VEO_PREVIEW_UNSUPPORTED_HINT = "Не поддерживается моделями Veo 3.1 preview на данный момент";

// Confirmed via Google's docs: 1080p/4k Veo generations must be exactly 8s.
const VEO_NON_720P_DURATION_HINT = "Для разрешения выше 720p длительность фиксирована на 8 секунд";

// Veo's personGeneration is a plain lowercase string, no 'allow_all' option (unlike Imagen).
const VEO_PERSON_GENERATION_OPTIONS = [
    { value: "dont_allow", label: "Запрещено" },
    { value: "allow_adult", label: "Только взрослые" },
];

// Fields shared by the standalone Veo node and output_scene's Видео tab —
// everything except the prompt (a WirableTextField sourced from an edge on
// the standalone node; composed internally from connected entities on
// output_scene, see core/scenePrompt.ts) and the reference image (an edge
// pin there, `currentHistoryRef(data.generation?.image)` — whatever
// Картинка's history slider is parked on — here). `paramsSlice`/
// `onFieldChange` rather than raw params/
// updateNodeParam so this doesn't care whether it's reading a node's flat
// params or output_scene's nested `params.video`.
const veoModelFieldsSchema = geminiVeoParamsSchema.omit({ prompt: true });

export function VeoModelFields({
    paramsSlice,
    onFieldChange,
}: {
    paramsSlice: Record<string, unknown>;
    onFieldChange: (key: string, value: unknown) => void;
}) {
    const RATIOS = ["16:9", "9:16"];
    const RESOLUTIONS = ["720p", "1080p"];
    const requiresFullDuration = paramsSlice.resolution !== "720p";
    const { control, isFieldValid } = useNodeParamsForm(veoModelFieldsSchema, paramsSlice);
    return (
        <>
            <Controller
                control={control}
                name="model"
                render={({ field }) => (
                    <SelectField
                        label="Модель"
                        value={field.value}
                        onChange={(v) => {
                            field.onChange(v);
                            if (isFieldValid("model", v)) onFieldChange("model", v);
                        }}
                        options={modelOptions(VEO_MODELS)}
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
                                if (isFieldValid("aspectRatio", v)) onFieldChange("aspectRatio", v);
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
                                if (isFieldValid("resolution", v)) onFieldChange("resolution", v);
                            }}
                            options={RESOLUTIONS}
                        />
                    )}
                />
            </div>
            <Controller
                control={control}
                name="durationSeconds"
                render={({ field }) => (
                    <TextField
                        label="Длительность (сек)"
                        disabled={requiresFullDuration}
                        title={requiresFullDuration ? VEO_NON_720P_DURATION_HINT : undefined}
                        value={requiresFullDuration ? "8" : String(field.value)}
                        onChange={(v) => field.onChange(Number(v))}
                        onBlur={(v) => {
                            field.onBlur();
                            if (isFieldValid("durationSeconds", Number(v)))
                                onFieldChange("durationSeconds", Number(v));
                        }}
                    />
                )}
            />
            <Controller
                control={control}
                name="negativePrompt"
                render={({ field }) => (
                    <TextField
                        label="Негативный промпт"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={(v) => {
                            field.onBlur();
                            if (isFieldValid("negativePrompt", v))
                                onFieldChange("negativePrompt", v);
                        }}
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
                name="personGeneration"
                render={({ field }) => (
                    <SelectField
                        label="Генерация людей"
                        disabled
                        value={field.value}
                        onChange={field.onChange}
                        options={VEO_PERSON_GENERATION_OPTIONS}
                        title={VEO_PREVIEW_UNSUPPORTED_HINT}
                    />
                )}
            />
            <div className={sharedStyles.row2}>
                <Controller
                    control={control}
                    name="enhancePrompt"
                    render={({ field }) => (
                        <Switch
                            label="Улучшить промпт"
                            value={!!field.value}
                            onChange={field.onChange}
                            disabled
                            title={VEO_PREVIEW_UNSUPPORTED_HINT}
                        />
                    )}
                />
                <Controller
                    control={control}
                    name="generateAudio"
                    render={({ field }) => (
                        <Switch
                            label="Звук"
                            value={!!field.value}
                            onChange={field.onChange}
                            disabled
                            title={ENTERPRISE_ONLY_HINT}
                        />
                    )}
                />
            </div>
        </>
    );
}
