import { Controller } from "react-hook-form";
import { InFrameToggle } from "@/ui/NodeCard/params/common/InFrameToggle.tsx";
import { usePresetDatabase } from "@/ui/NodeCard/params/common/usePresetDatabase.ts";
import type { EP } from "@/ui/NodeCard/params/common/types.ts";
import { useNodeParamsForm } from "@/ui/NodeCard/params/common/useNodeParamsForm.ts";
import {
    transportParamsSchema,
    type TransportNodeParams,
} from "@/schemas/entities/transport.schema.ts";
import { PresetsField } from "@/ui/NodeCard/params/entity/PresetsField/PresetsField.tsx";
import { PhotoPreview } from "@/ui/components/PhotoPreview/PhotoPreview.tsx";
import type { EntityPhoto } from "@/schemas/entities/schemaHelpers.ts";
import { TextField } from "@/ui/components/TextField/TextField.tsx";

export function TransportParams({
    node,
    params,
    updateNodeParam,
    updateNodeParams,
    setNodePhotos,
}: EP<TransportNodeParams> & {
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
    const { control, isFieldValid } = useNodeParamsForm(transportParamsSchema, params);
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
                label="Транспорт"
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
                name="inFrame"
                render={({ field }) => (
                    <InFrameToggle
                        value={field.value}
                        onChange={(v) => {
                            field.onChange(v);
                            if (isFieldValid("inFrame", v)) updateNodeParam(node.id, "inFrame", v);
                        }}
                    />
                )}
            />
        </>
    );
}
