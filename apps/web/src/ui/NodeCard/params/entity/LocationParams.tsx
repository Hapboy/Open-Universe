import cn from "classnames";
import { Controller } from "react-hook-form";
import { usePresetDatabase } from "@/ui/NodeCard/params/common/usePresetDatabase.ts";
import { useCategoryTags } from "@/ui/NodeCard/params/common/useCategoryTags.ts";
import type { EP } from "@/ui/NodeCard/params/common/types.ts";
import { useNodeParamsForm } from "@/ui/NodeCard/params/common/useNodeParamsForm.ts";
import {
    locationParamsSchema,
    type LocationNodeParams,
} from "@/schemas/entities/location.schema.ts";
import { PresetsField } from "@/ui/NodeCard/params/entity/PresetsField/PresetsField.tsx";
import { PhotoPreview } from "@/ui/components/PhotoPreview/PhotoPreview.tsx";
import type { EntityPhoto } from "@/schemas/entities/schemaHelpers.ts";
import { SelectField } from "@/ui/components/SelectField/SelectField.tsx";
import { RangeField } from "@/ui/components/RangeField/RangeField.tsx";
import { NumberField } from "@/ui/components/NumberField/NumberField.tsx";
import { CoordinateField } from "@/ui/components/CoordinateField/CoordinateField.tsx";
import { TextField } from "@/ui/components/TextField/TextField.tsx";
import { CategoryTagGroup } from "@/ui/components/CategoryTagGroup/CategoryTagGroup.tsx";
import { SearchField } from "@/ui/components/SearchField/SearchField.tsx";
import { BareButton } from "@/ui/components/BareButton/BareButton.tsx";
import { LOCATION_WEATHERS, LOCATION_TIMES_OF_DAY, INTERIOR_EXTERIOR } from "@hayverse/shared";
import styles from "@/ui/NodeCard/params/entity/EntityParams.module.css";

const LOCATION_CATEGORIES = [
    { key: "general", label: "Общие" },
    { key: "atmosphere", label: "Атмосфера" },
];

export function LocationParams({
    node,
    params,
    updateNodeParam,
    updateNodeParams,
    setNodePhotos,
}: EP<LocationNodeParams> & {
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
    const { control, isFieldValid } = useNodeParamsForm(locationParamsSchema, params);

    const {
        activeTags,
        searchQuery,
        setSearchQuery,
        isAllActive,
        toggleTag,
        toggleAll,
        shouldShow,
    } = useCategoryTags(LOCATION_CATEGORIES);

    return (
        <>
            {/* Photo preview pinned to the top, above the search field */}
            <PhotoPreview
                node={node}
                photos={params.photos || []}
                coverPhotoIndex={params.coverPhotoIndex ?? 0}
                updateNodeParam={updateNodeParam}
                setNodePhotos={setNodePhotos}
            />

            <div className={styles.searchContainer}>
                <SearchField value={searchQuery} onChange={setSearchQuery} />
                <CategoryTagGroup
                    options={LOCATION_CATEGORIES}
                    active={activeTags}
                    onToggle={toggleTag}
                    onToggleAll={toggleAll}
                    isAllActive={isAllActive}
                />
            </div>

            {/* 1. GENERAL CATEGORY */}
            {shouldShow("general", "Локация Preset") && (
                <PresetsField
                    label="Локация"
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
            )}

            {shouldShow("general", "Имя") && (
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
            )}

            {shouldShow("general", "Координаты") && (
                <Controller
                    control={control}
                    name="coordinates"
                    render={({ field }) => (
                        <CoordinateField
                            label="Координаты"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("coordinates", v))
                                    updateNodeParam(node.id, "coordinates", v);
                            }}
                        />
                    )}
                />
            )}

            {shouldShow("general", "Радиус зоны") && (
                <Controller
                    control={control}
                    name="radiusKm"
                    render={({ field }) => (
                        <NumberField
                            label={`Радиус зоны (${field.value ?? 0} км)`}
                            min={0.1}
                            max={500}
                            step={0.5}
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("radiusKm", v))
                                    updateNodeParam(node.id, "radiusKm", v);
                            }}
                        />
                    )}
                />
            )}

            {/* 2. ATMOSPHERE CATEGORY */}
            {shouldShow("atmosphere", "Погода") && (
                <Controller
                    control={control}
                    name="weather"
                    render={({ field }) => (
                        <SelectField
                            label="Погода"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("weather", v))
                                    updateNodeParam(node.id, "weather", v);
                            }}
                            options={LOCATION_WEATHERS}
                        />
                    )}
                />
            )}

            {shouldShow("atmosphere", "Время суток") && (
                <Controller
                    control={control}
                    name="timeOfDay"
                    render={({ field }) => (
                        <SelectField
                            label="Время суток"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("timeOfDay", v))
                                    updateNodeParam(node.id, "timeOfDay", v);
                            }}
                            options={LOCATION_TIMES_OF_DAY}
                        />
                    )}
                />
            )}

            {shouldShow("atmosphere", "Интерьер / Экстерьер") && (
                <Controller
                    control={control}
                    name="interiorExterior"
                    render={({ field }) => (
                        <div className={styles.fld}>
                            <span>Интерьер / Экстерьер</span>
                            <div className={styles.segBtn}>
                                {INTERIOR_EXTERIOR.map((v) => (
                                    <BareButton
                                        key={v}
                                        className={cn(field.value === v && styles.isOn)}
                                        onClick={() => {
                                            field.onChange(v);
                                            if (isFieldValid("interiorExterior", v))
                                                updateNodeParam(node.id, "interiorExterior", v);
                                        }}>
                                        {v}
                                    </BareButton>
                                ))}
                            </div>
                        </div>
                    )}
                />
            )}

            {shouldShow("atmosphere", "Уровень повреждения дома") && (
                <Controller
                    control={control}
                    name="damageLevel"
                    render={({ field }) => (
                        <RangeField
                            label={`Уровень повреждения дома (${field.value ?? 0}%)`}
                            min={0}
                            max={100}
                            step={5}
                            value={field.value ?? 0}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("damageLevel", v))
                                    updateNodeParam(node.id, "damageLevel", v);
                            }}
                        />
                    )}
                />
            )}
        </>
    );
}
