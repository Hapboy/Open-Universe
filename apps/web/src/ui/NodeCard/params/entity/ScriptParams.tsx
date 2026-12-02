import { Controller } from "react-hook-form";
import { usePresetDatabase } from "@/ui/NodeCard/params/common/usePresetDatabase.ts";
import type { EP } from "@/ui/NodeCard/params/common/types.ts";
import { useNodeParamsForm } from "@/ui/NodeCard/params/common/useNodeParamsForm.ts";
import { scriptParamsSchema, type ScriptNodeParams } from "@/schemas/entities/script.schema.ts";
import { PresetsField } from "@/ui/NodeCard/params/entity/PresetsField/PresetsField.tsx";
import { PhotoPreview } from "@/ui/components/PhotoPreview/PhotoPreview.tsx";
import type { EntityPhoto } from "@/schemas/entities/schemaHelpers.ts";
import { SelectField } from "@/ui/components/SelectField/SelectField.tsx";
import { TextField } from "@/ui/components/TextField/TextField.tsx";
import { SCRIPT_TONES } from "@hayverse/shared";

export function ScriptParams({
    node,
    params,
    updateNodeParam,
    updateNodeParams,
    setNodePhotos,
}: EP<ScriptNodeParams> & {
    setNodePhotos: (id: string, photos: EntityPhoto[], coverPhotoIndex: number) => void;
}) {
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
    const { control, isFieldValid } = useNodeParamsForm(scriptParamsSchema, params);
    return (
        <>
            <PhotoPreview
                node={node}
                photos={params.photos || []}
                coverPhotoIndex={params.coverPhotoIndex ?? 0}
                updateNodeParam={updateNodeParam}
                setNodePhotos={setNodePhotos}
            />
            <PresetsField
                label="Сцена"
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
                name="tone"
                render={({ field }) => (
                    <SelectField
                        label="Тон"
                        value={field.value}
                        onChange={(v) => {
                            field.onChange(v);
                            if (isFieldValid("tone", v)) updateNodeParam(node.id, "tone", v);
                        }}
                        options={SCRIPT_TONES}
                    />
                )}
            />
        </>
    );
}
