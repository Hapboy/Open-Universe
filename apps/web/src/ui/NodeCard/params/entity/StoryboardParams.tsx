import { Controller } from "react-hook-form";
import { usePresetDatabase } from "@/ui/NodeCard/params/common/usePresetDatabase.ts";
import type { EP } from "@/ui/NodeCard/params/common/types.ts";
import { useNodeParamsForm } from "@/ui/NodeCard/params/common/useNodeParamsForm.ts";
import {
    storyboardParamsSchema,
    type StoryboardNodeParams,
} from "@/schemas/entities/storyboard.schema.ts";
import { PresetsField } from "@/ui/NodeCard/params/entity/PresetsField/PresetsField.tsx";
import { NumberField } from "@/ui/components/NumberField/NumberField.tsx";
import { TextField } from "@/ui/components/TextField/TextField.tsx";

export function StoryboardParams({
    node,
    params,
    updateNodeParam,
    updateNodeParams,
}: EP<StoryboardNodeParams>) {
    const {
        db,
        onSelect,
        onSave,
        onCreateNew,
        onDelete,
        hasUnsavedChanges,
        missingSaveFields,
        isResolving,
    } = usePresetDatabase(node, params, updateNodeParams);
    const { control, isFieldValid } = useNodeParamsForm(storyboardParamsSchema, params);
    return (
        <>
            <PresetsField
                label="Версия"
                items={db}
                selected={params.presetId}
                onSelect={onSelect}
                onSave={onSave}
                onCreateNew={onCreateNew}
                onDelete={onDelete}
                hasUnsavedChanges={hasUnsavedChanges}
                missingSaveFields={missingSaveFields}
                isResolving={isResolving}
            />
            <Controller
                control={control}
                name="name"
                render={({ field, fieldState }) => (
                    <TextField
                        label="Имя"
                        value={field.value}
                        onChange={(v) => {
                            field.onChange(v);
                            if (isFieldValid("name", v)) updateNodeParam(node.id, "name", v);
                        }}
                        onBlur={field.onBlur}
                        error={fieldState.error?.message}
                    />
                )}
            />
            <Controller
                control={control}
                name="shots"
                render={({ field }) => (
                    <NumberField
                        label="Кадров"
                        min={1}
                        max={12}
                        step={1}
                        value={field.value}
                        onChange={(v) => {
                            field.onChange(v);
                            if (isFieldValid("shots", v)) updateNodeParam(node.id, "shots", v);
                        }}
                    />
                )}
            />
        </>
    );
}
