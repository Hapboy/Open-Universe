import { Controller } from "react-hook-form";
import { useNodeParamsForm } from "@/ui/NodeCard/params/common/useNodeParamsForm.ts";
import {
    nanoBananaSliceSchema,
    NANO_BANANA_MODELS,
} from "@/schemas/gemini/geminiNanoBanana.schema.ts";
import { SelectField } from "@/ui/components/SelectField/SelectField.tsx";
import { Select } from "@/ui/components/Select/Select.tsx";
import { SeedField } from "@/ui/components/SeedField/SeedField.tsx";
import sharedStyles from "@/styles/shared.module.css";
import {
    modelOptions,
    ENTERPRISE_ONLY_HINT,
} from "@/ui/NodeCard/params/gemini/geminiFieldHelpers.ts";

// Nano Banana's own personGeneration enum (ALLOW_ALL/ALLOW_ADULT/ALLOW_NONE, per the
// SDK's ImageConfig doc comment) — distinct from Imagen's DONT_ALLOW/ALLOW_ADULT/ALLOW_ALL
// and Veo's lowercase dont_allow/allow_adult pair. Confirmed live: this field is
// Vertex/Enterprise-only, same gating as Imagen/Veo's disabled fields above.
const NANO_BANANA_PERSON_OPTIONS = [
    { value: "ALLOW_ALL", label: "Все" },
    { value: "ALLOW_ADULT", label: "Только взрослые" },
    { value: "ALLOW_NONE", label: "Запрещено" },
];

// Nano Banana's own API limit

// Fields shared by the standalone Nano Banana node and output_scene's
// Картинка tab — everything except the prompt (a WirableTextField sourced
// from an edge on the standalone node; composed internally from connected
// entities on output_scene, see core/scenePrompt.ts) and reference images
// (manually wired "+" pins there; auto-collected from wired entities' own
// photos here). `paramsSlice`/`onFieldChange` rather than raw params/
// updateNodeParam so this doesn't care whether it's reading a node's flat
// params or output_scene's nested `params.image`. `modelRowAction` is an
// optional slot next to the model select — the standalone node uses it for
// its "add reference image pin" button; output_scene's tab leaves it empty.
export function NanoBananaModelFields({
    paramsSlice,
    onFieldChange,
    modelRowAction,
}: {
    paramsSlice: Record<string, unknown>;
    onFieldChange: (key: string, value: unknown) => void;
    modelRowAction?: React.ReactNode;
}) {
    const RATIOS = ["16:9", "1:1", "9:16", "3:2", "2:3", "4:3", "21:9"];
    const SIZES = ["1K", "2K", "4K"];
    const { control, isFieldValid } = useNodeParamsForm(nanoBananaSliceSchema, paramsSlice);
    return (
        <>
            <div className={sharedStyles.fld}>
                <span>Модель</span>
                <div className={sharedStyles.presetRow}>
                    <Controller
                        control={control}
                        name="model"
                        render={({ field }) => (
                            <Select
                                className={sharedStyles.presetSelect}
                                value={field.value}
                                onChange={(v) => {
                                    field.onChange(v);
                                    if (isFieldValid("model", v)) onFieldChange("model", v);
                                }}
                                options={modelOptions(NANO_BANANA_MODELS)}
                            />
                        )}
                    />
                    {modelRowAction}
                </div>
            </div>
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
                    name="imageSize"
                    render={({ field }) => (
                        <SelectField
                            label="Разрешение"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("imageSize", v)) onFieldChange("imageSize", v);
                            }}
                            options={SIZES}
                        />
                    )}
                />
            </div>
            <Controller
                control={control}
                name="seed"
                render={({ field }) => (
                    <SeedField
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={(v) => {
                            field.onBlur();
                            if (isFieldValid("seed", v)) onFieldChange("seed", v);
                        }}
                        randomize={paramsSlice.randomizeSeed !== false}
                        onRandomizeChange={(v) => onFieldChange("randomizeSeed", v)}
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
                        options={NANO_BANANA_PERSON_OPTIONS}
                        title={ENTERPRISE_ONLY_HINT}
                    />
                )}
            />
        </>
    );
}
