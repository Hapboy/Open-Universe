import cn from "classnames";
import { Controller } from "react-hook-form";
import { usePresetDatabase } from "@/ui/NodeCard/params/common/usePresetDatabase.ts";
import type { EP } from "@/ui/NodeCard/params/common/types.ts";
import { useNodeParamsForm } from "@/ui/NodeCard/params/common/useNodeParamsForm.ts";
import {
    miseEnSceneParamsSchema,
    type MiseEnSceneNodeParams,
} from "@/schemas/entities/miseEnScene.schema.ts";
import { PresetsField } from "@/ui/NodeCard/params/entity/PresetsField/PresetsField.tsx";
import { newPhotoEntry, PhotoPreview } from "@/ui/components/PhotoPreview/PhotoPreview.tsx";
import type { EntityPhoto } from "@/schemas/entities/schemaHelpers.ts";
import { NumberField } from "@/ui/components/NumberField/NumberField.tsx";
import { TextField } from "@/ui/components/TextField/TextField.tsx";
import { getMiseEnSceneDiagrams } from "@/data/miseEnSceneDiagrams.ts";
import styles from "@/ui/NodeCard/params/entity/EntityParams.module.css";

export function MiseEnSceneParams({
    node,
    params,
    updateNodeParam,
    updateNodeParams,
    setNodePhotos,
}: EP<MiseEnSceneNodeParams> & {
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
    const { control, isFieldValid } = useNodeParamsForm(miseEnSceneParamsSchema, params);

    const diagrams = getMiseEnSceneDiagrams(params.peopleCount, params.cameraCount);
    const photos = params.photos || [];
    const activeDiagramSrc = photos[params.coverPhotoIndex ?? 0]?.ref;

    const selectDiagram = (src: string) => {
        const existingIdx = photos.findIndex((p) => p.ref === src);
        if (existingIdx !== -1) {
            updateNodeParam(node.id, "coverPhotoIndex", existingIdx);
            return;
        }
        setNodePhotos(node.id, [...photos, newPhotoEntry(src)], photos.length);
    };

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
                label="Мизансцена"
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
                name="peopleCount"
                render={({ field }) => (
                    <NumberField
                        label="Количество людей в кадре"
                        min={1}
                        max={20}
                        step={1}
                        value={field.value}
                        onChange={(v) => {
                            field.onChange(v);
                            if (isFieldValid("peopleCount", v))
                                updateNodeParam(node.id, "peopleCount", v);
                        }}
                    />
                )}
            />
            <Controller
                control={control}
                name="cameraCount"
                render={({ field }) => (
                    <NumberField
                        label="Количество камер"
                        min={1}
                        max={10}
                        step={1}
                        value={field.value}
                        onChange={(v) => {
                            field.onChange(v);
                            if (isFieldValid("cameraCount", v))
                                updateNodeParam(node.id, "cameraCount", v);
                        }}
                    />
                )}
            />
            {diagrams.length > 0 && (
                <div className={styles.fld}>
                    <span>Схемы расстановки</span>
                    <div className={styles.diagramGrid}>
                        {diagrams.map((d) => (
                            <div
                                key={d.src}
                                className={cn(
                                    styles.diagramCell,
                                    "nodrag",
                                    activeDiagramSrc === d.src && styles.diagramCellActive,
                                )}
                                style={{ backgroundImage: `url(${d.src})` }}
                                onClick={() => selectDiagram(d.src)}
                                title={d.label}
                            />
                        ))}
                    </div>
                </div>
            )}
        </>
    );
}
