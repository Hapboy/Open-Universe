import { Controller, useController } from "react-hook-form";
import { InFrameToggle } from "@/ui/NodeCard/params/common/InFrameToggle.tsx";
import { usePresetDatabase } from "@/ui/NodeCard/params/common/usePresetDatabase.ts";
import { useCategoryTags } from "@/ui/NodeCard/params/common/useCategoryTags.ts";
import type { EP } from "@/ui/NodeCard/params/common/types.ts";
import { useNodeParamsForm } from "@/ui/NodeCard/params/common/useNodeParamsForm.ts";
import {
    characterParamsSchema,
    type CharacterNodeParams,
} from "@/schemas/entities/character.schema.ts";
import { PresetsField } from "@/ui/NodeCard/params/entity/PresetsField/PresetsField.tsx";
import { PhotoPreview } from "@/ui/components/PhotoPreview/PhotoPreview.tsx";
import type { useEntityPhotoGeneration } from "@/ui/NodeCard/hooks/useEntityPhotoGeneration.ts";
import { MAX_ENTITY_PHOTOS, type EntityPhoto } from "@/schemas/entities/schemaHelpers.ts";
import { NanoBananaModelFields } from "@/ui/NodeCard/params/gemini/NanoBananaModelFields.tsx";
import { Switch } from "@/ui/components/Switch/Switch.tsx";
import { MediaSlider } from "@/ui/NodeCard/MediaSlider/MediaSlider.tsx";
import { SelectField } from "@/ui/components/SelectField/SelectField.tsx";
import { NumberField } from "@/ui/components/NumberField/NumberField.tsx";
import { CoordinateField } from "@/ui/components/CoordinateField/CoordinateField.tsx";
import { DateRangeField } from "@/ui/components/DateRangeField/DateRangeField.tsx";
import { TextField } from "@/ui/components/TextField/TextField.tsx";
import { TextAreaField } from "@/ui/components/TextAreaField/TextAreaField.tsx";
import { CategoryTagGroup } from "@/ui/components/CategoryTagGroup/CategoryTagGroup.tsx";
import { SearchField } from "@/ui/components/SearchField/SearchField.tsx";
import { DropdownWithPreviews } from "@/ui/components/DropdownWithPreviews/DropdownWithPreviews.tsx";
import { ColorField } from "@/ui/components/ColorField/ColorField.tsx";
import {
    haircutOptions,
    tattooOptions,
    accessoryOptions,
    clothingOptions,
} from "@/ui/NodeCard/params/entity/CharacterStyling.tsx";
import { CHARACTER_EMOTIONS, CHARACTER_STYLISTS } from "@hayverse/shared";
import styles from "@/ui/NodeCard/params/entity/EntityParams.module.css";

type EntityPhotoGeneration = ReturnType<typeof useEntityPhotoGeneration>;

const CHARACTER_CATEGORIES = [
    { key: "general", label: "Общие" },
    { key: "birth", label: "Рождение" },
    { key: "arc", label: "Арка" },
    { key: "styling", label: "Стиль" },
    { key: "generation", label: "Генерация" },
];

export function CharacterParams({
    node,
    params,
    updateNodeParam,
    updateNodeParams,
    setNodePhotos,
    gen,
}: EP<CharacterNodeParams> & {
    setNodePhotos: (id: string, photos: EntityPhoto[], coverPhotoIndex: number) => void;
    // The photo-generation stream lives in NodeCard so the node header's run
    // button can drive it — see useEntityPhotoGeneration.
    gen: EntityPhotoGeneration;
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
    const { control, isFieldValid } = useNodeParamsForm(characterParamsSchema, params);
    const lifetimeFrom = useController({ control, name: "lifetimeFrom" });
    const lifetimeTo = useController({ control, name: "lifetimeTo" });

    const {
        photoGen,
        updatePhotoGen,
        photoHist,
        rerollPhoto,
        acceptGeneratedPhoto,
        acceptedAlready,
        galleryFull,
    } = gen;

    const {
        activeTags,
        searchQuery,
        setSearchQuery,
        isAllActive,
        toggleTag,
        toggleAll,
        shouldShow,
    } = useCategoryTags(CHARACTER_CATEGORIES);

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

            {/* Generated variants sit outside the "Генерация" tag (off by
                default) for the same reason the gallery above does: with the
                slider gated, generating from the node header produced media the
                user couldn't see. ✓ promotes the shown variant into the gallery
                above. */}
            {photoHist.resolvedUrls.length > 0 && (
                <div className={styles.fld}>
                    <span>Варианты генерации</span>
                    <MediaSlider
                        items={photoHist.resolvedUrls.map((url) => ({
                            url,
                            type: "image" as const,
                        }))}
                        index={photoHist.idx}
                        onIndexChange={photoHist.onIndexChange}
                        onDelete={photoHist.onDelete}
                        onReroll={rerollPhoto}
                        onPick={(ref) => photoHist.append(ref)}
                        onAccept={acceptGeneratedPhoto}
                        acceptDisabled={acceptedAlready || galleryFull}
                        acceptTitle={
                            acceptedAlready
                                ? "Уже в фото персонажа"
                                : galleryFull
                                  ? `Достигнут лимит — ${MAX_ENTITY_PHOTOS} фото`
                                  : "Принять в фото"
                        }
                    />
                </div>
            )}

            {/* Category selector tags and Search input */}
            <div className={styles.searchContainer}>
                <SearchField value={searchQuery} onChange={setSearchQuery} />
                <CategoryTagGroup
                    options={CHARACTER_CATEGORIES}
                    active={activeTags}
                    onToggle={toggleTag}
                    onToggleAll={toggleAll}
                    isAllActive={isAllActive}
                />
            </div>

            {/* 1. GENERAL CATEGORY */}
            {shouldShow("general", "Персонаж Preset") && (
                <PresetsField
                    label="Персонаж"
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

            {/* GENERATION CATEGORY — its own tag rather than living inside
                "Общие", mirroring output_scene's Генерация tab. Gated on the tag
                alone (not `shouldShow`) so the block stays whole: it's one
                feature, not a list of independently searchable fields. Results
                land in this node's own history and reach the gallery above only
                on «Принять в фото». */}
            {activeTags.generation && (
                <>
                    {/* Same switch, wording and default as output_scene's — this
                        is the same param, so it must not look like a different
                        control here (see OutputParams.tsx). */}
                    <Switch
                        label="Составлять промпт через LLM"
                        value={params.promptComposition === "llm"}
                        onChange={(v) =>
                            updateNodeParam(node.id, "promptComposition", v ? "llm" : "raw")
                        }
                    />

                    <hr className={styles.divider} />
                    <NanoBananaModelFields paramsSlice={photoGen} onFieldChange={updatePhotoGen} />
                </>
            )}

            {shouldShow("general", "Текущие координаты") && (
                <Controller
                    control={control}
                    name="currentPosition"
                    render={({ field }) => (
                        <CoordinateField
                            label="Текущие координаты"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("currentPosition", v))
                                    updateNodeParam(node.id, "currentPosition", v);
                            }}
                        />
                    )}
                />
            )}

            {/* 2. BIRTH CATEGORY */}
            {(shouldShow("birth", "Дата рождения") || shouldShow("birth", "Дата смерти")) && (
                <DateRangeField
                    fromLabel="Дата рождения"
                    toLabel="Дата смерти"
                    from={lifetimeFrom.field.value}
                    to={lifetimeTo.field.value}
                    onChangeFrom={(v) => {
                        lifetimeFrom.field.onChange(v);
                        if (isFieldValid("lifetimeFrom", v))
                            updateNodeParam(node.id, "lifetimeFrom", v);
                    }}
                    onChangeTo={(v) => {
                        lifetimeTo.field.onChange(v);
                        if (isFieldValid("lifetimeTo", v))
                            updateNodeParam(node.id, "lifetimeTo", v);
                    }}
                />
            )}

            {shouldShow("birth", "Место рождения") && (
                <Controller
                    control={control}
                    name="birthPlace"
                    render={({ field }) => (
                        <CoordinateField
                            label="Место рождения"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("birthPlace", v))
                                    updateNodeParam(node.id, "birthPlace", v);
                            }}
                        />
                    )}
                />
            )}

            {shouldShow("birth", "Место смерти") && (
                <Controller
                    control={control}
                    name="deathPlace"
                    render={({ field }) => (
                        <CoordinateField
                            label="Место смерти"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("deathPlace", v))
                                    updateNodeParam(node.id, "deathPlace", v);
                            }}
                        />
                    )}
                />
            )}

            {/* 3. ARC CATEGORY */}
            {shouldShow("arc", "Кто она?") && (
                <Controller
                    control={control}
                    name="arcWho"
                    render={({ field }) => (
                        <TextAreaField
                            label="Кто она?"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("arcWho", v))
                                    updateNodeParam(node.id, "arcWho", v);
                            }}
                        />
                    )}
                />
            )}

            {shouldShow("arc", "Чего она хочет внутри?") && (
                <Controller
                    control={control}
                    name="arcWants"
                    render={({ field }) => (
                        <TextAreaField
                            label="Чего она хочет внутри?"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("arcWants", v))
                                    updateNodeParam(node.id, "arcWants", v);
                            }}
                        />
                    )}
                />
            )}

            {shouldShow("arc", "Как она этого достигнет?") && (
                <Controller
                    control={control}
                    name="arcHow"
                    render={({ field }) => (
                        <TextAreaField
                            label="Как она этого достигнет?"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("arcHow", v))
                                    updateNodeParam(node.id, "arcHow", v);
                            }}
                        />
                    )}
                />
            )}

            {shouldShow("arc", "Что на кону?") && (
                <Controller
                    control={control}
                    name="arcStake"
                    render={({ field }) => (
                        <TextAreaField
                            label="Что на кону?"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("arcStake", v))
                                    updateNodeParam(node.id, "arcStake", v);
                            }}
                        />
                    )}
                />
            )}

            {/* 4. STYLING CATEGORY */}
            {shouldShow("styling", "Возраст") && (
                <Controller
                    control={control}
                    name="age"
                    render={({ field, fieldState }) => (
                        <NumberField
                            label="Возраст"
                            min={10}
                            max={90}
                            step={1}
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("age", v)) updateNodeParam(node.id, "age", v);
                            }}
                            onBlur={field.onBlur}
                            error={fieldState.error?.message}
                        />
                    )}
                />
            )}

            {shouldShow("styling", "Эмоция") && (
                <Controller
                    control={control}
                    name="emotion"
                    render={({ field }) => (
                        <SelectField
                            label="Эмоция"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("emotion", v))
                                    updateNodeParam(node.id, "emotion", v);
                            }}
                            options={CHARACTER_EMOTIONS}
                        />
                    )}
                />
            )}

            {shouldShow("styling", "Стилист") && (
                <Controller
                    control={control}
                    name="stylist"
                    render={({ field }) => (
                        <SelectField
                            label="Стилист"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("stylist", v))
                                    updateNodeParam(node.id, "stylist", v);
                            }}
                            options={CHARACTER_STYLISTS}
                        />
                    )}
                />
            )}

            {shouldShow("styling", "В кадре") && (
                <Controller
                    control={control}
                    name="inFrame"
                    render={({ field }) => (
                        <InFrameToggle
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("inFrame", v))
                                    updateNodeParam(node.id, "inFrame", v);
                            }}
                        />
                    )}
                />
            )}

            {shouldShow("styling", "Прическа") && (
                <Controller
                    control={control}
                    name="haircut"
                    render={({ field }) => (
                        <DropdownWithPreviews
                            label="Прическа"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("haircut", v))
                                    updateNodeParam(node.id, "haircut", v);
                            }}
                            options={haircutOptions}
                        />
                    )}
                />
            )}

            {shouldShow("styling", "Татуировки") && (
                <Controller
                    control={control}
                    name="tattoos"
                    render={({ field }) => (
                        <DropdownWithPreviews
                            label="Татуировки"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("tattoos", v))
                                    updateNodeParam(node.id, "tattoos", v);
                            }}
                            options={tattooOptions}
                        />
                    )}
                />
            )}

            {shouldShow("styling", "Аксессуары") && (
                <Controller
                    control={control}
                    name="accessories"
                    render={({ field }) => (
                        <DropdownWithPreviews
                            label="Аксессуары"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("accessories", v))
                                    updateNodeParam(node.id, "accessories", v);
                            }}
                            options={accessoryOptions}
                        />
                    )}
                />
            )}

            {shouldShow("styling", "Одежда") && (
                <Controller
                    control={control}
                    name="clothing"
                    render={({ field }) => (
                        <DropdownWithPreviews
                            label="Одежда"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("clothing", v))
                                    updateNodeParam(node.id, "clothing", v);
                            }}
                            options={clothingOptions}
                        />
                    )}
                />
            )}

            {shouldShow("styling", "Цвет") && (
                <Controller
                    control={control}
                    name="color"
                    render={({ field }) => (
                        <ColorField
                            label="Цвет"
                            value={field.value}
                            onChange={(v) => {
                                field.onChange(v);
                                if (isFieldValid("color", v)) updateNodeParam(node.id, "color", v);
                            }}
                        />
                    )}
                />
            )}
        </>
    );
}
