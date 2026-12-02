import { useEffect } from "react";
import type { NodeRef } from "@/types.ts";
import { usePresetLibraryContext } from "@/store/contexts/PresetLibraryContext.tsx";
import { ENTITY_PARAM_DEFAULTS, ENTITY_PARAM_SCHEMAS } from "@/schemas/entities/schemas.ts";
import { paramReaches, type EntityPhoto } from "@/schemas/entities/schemaHelpers.ts";
import type { NodeParamsProps, PresetCardItem } from "@/ui/NodeCard/params/common/types.ts";

// What of a node's params a saved preset carries — everything except the keys
// PARAM_AUDIENCE marks `preset: false` (schemaHelpers.ts), i.e. `selectedItem`
// (which preset is loaded: circular inside the snapshot) and `presetId` (the
// snapshot is already stored under it). Unlike the JSON payload, generation
// config and `coverPhotoIndex` *do* belong here — a preset should reproduce
// how the entity was set up, cover photo included.
// (`_presets`/`photoIdx` used to be stripped here too, for rows saved before
// presets became a shared library / before FixPresetPhotoIdxKey — both cleaned
// up by a one-time DB migration 2026-08-08, see
// MoveGenerationBookkeepingToSiblingField/StripLegacyPresetKeys.)
function buildPresetSnapshot(params: Record<string, unknown>) {
    return Object.fromEntries(Object.entries(params).filter(([k]) => paramReaches(k, "preset")));
}

// Short noun labels for the "Нельзя сохранить: не заполнено — ..." join list
// in PresetsField.tsx — kept separate from each field's own inline zod
// message (e.g. "Укажите имя"), which reads fine next to the field itself
// but would be redundant/verbose joined into one sentence here.
const SAVE_FIELD_LABELS: Record<string, string> = {
    name: "имя",
    photos: "фото",
    age: "возраст",
};

// Fields required before a node's current params may be saved as a preset
// (new or overwrite) — now read straight off the entity type's own zod
// schema (see EntityParams/schemas.ts) instead of a hand-rolled check, so
// "well-formed" and "saveable as a preset" are the same rule (name/photos/
// age are `.min()`-required there for exactly this reason).
function missingSaveFields(entityType: string, params: Record<string, unknown>): string[] {
    const schema = ENTITY_PARAM_SCHEMAS[entityType as keyof typeof ENTITY_PARAM_SCHEMAS];
    if (!schema) return [];
    const result = schema.safeParse(params);
    if (result.success) return [];
    const keys = new Set(result.error.issues.map((issue) => String(issue.path[0])));
    return [...keys].map((key) => SAVE_FIELD_LABELS[key] ?? key);
}

export function usePresetDatabase(
    node: NodeRef,
    params: Record<string, unknown>,
    updateNodeParams: NodeParamsProps["updateNodeParams"],
) {
    const { library, isLoading, addPreset, removePreset } = usePresetLibraryContext();
    const entityType = node.data.nodeType;
    const rawPresets = library[entityType];
    const presets = rawPresets ?? {};
    const db: PresetCardItem[] = Object.entries(presets).map(([id, snap]) => {
        const photos = snap.photos as EntityPhoto[] | undefined;
        const coverPhotoIndex = (snap.coverPhotoIndex as number | undefined) ?? 0;
        return {
            value: id,
            label: (snap.name as string) || id,
            photo: photos?.[coverPhotoIndex]?.ref,
        };
    });
    const currentPresetId = params.presetId as string | undefined;
    const storedSnapshot = currentPresetId ? presets[currentPresetId] : undefined;
    const snapshot = buildPresetSnapshot(params);
    // Validated against the node's live params, not the snapshot: the snapshot
    // deliberately omits identity keys the schema still requires
    // (`presetId`/`selectedItem`, see PARAM_AUDIENCE), so parsing it would
    // report them as "not filled in" in the save tooltip.
    const missingSaveFieldsList = missingSaveFields(entityType, params);
    const hasUnsavedChanges =
        !storedSnapshot || JSON.stringify(snapshot) !== JSON.stringify(storedSnapshot);

    // Every entity node needs a stable `presetId`, whether it arrived via a
    // legacy graph (name only, no id yet) or was just spawned from a
    // NODE_TEMPLATES default (blank everything). Prefer a cataloged preset's
    // own id when the node's current name happens to match one, so two nodes
    // that "look like" the same preset don't end up as separate identities;
    // otherwise mint a fresh one. Guarded on `params.presetId` already being
    // set so this never re-fires once assigned.
    useEffect(() => {
        if (params.presetId) return;
        const selectedName = params.selectedItem as string | undefined;
        const matched = selectedName
            ? Object.entries(rawPresets ?? {}).find(([, s]) => s.name === selectedName)
            : undefined;
        updateNodeParams(
            node.id,
            { presetId: matched ? matched[0] : crypto.randomUUID() },
            { skipHistory: true },
        );
    }, [node.id, params.presetId, params.selectedItem, rawPresets, updateNodeParams]);

    const onSelect = (id: string) => {
        const preset = id ? presets[id] : undefined;
        const name = (preset?.name as string) ?? "";
        updateNodeParams(node.id, { presetId: id, selectedItem: name, name, ...(preset ?? {}) });
    };

    const onSave = () => {
        if (!currentPresetId || missingSaveFieldsList.length > 0) return;
        addPreset(entityType, currentPresetId, snapshot);
        updateNodeParams(node.id, { selectedItem: snapshot.name as string });
    };

    // The "Новый пресет" card in PresetsModal. A node's `presetId` is minted
    // once on mount and Save is an upsert keyed by it, so a node already
    // showing a preset could otherwise only ever overwrite that one — this is
    // the way to get a second preset out of it. Blanks the node back to its
    // entity type's defaults (same registry GraphContext's templateParams
    // seeds a freshly created node from, so "new preset" and "new node" mean
    // the same state) and mints a fresh id, since reusing the old one would
    // upsert straight back over the preset we just stepped away from.
    // Deliberately a plain history-recording write, no confirm dialog: Ctrl+Z
    // restores both the params and the previous id, and ConfirmDialog is
    // reserved for destructive actions with no undo (see its own comment).
    const onCreateNew = () => {
        const defaults = ENTITY_PARAM_DEFAULTS[entityType as keyof typeof ENTITY_PARAM_DEFAULTS];
        updateNodeParams(node.id, { ...defaults, presetId: crypto.randomUUID() });
    };

    const onDelete = (id: string) => removePreset(entityType, id);

    // Only meaningful while there's an actual saved id to confirm — a brand
    // new node with no `presetId` yet has nothing to resolve, so it should
    // never show a spinner just because the library hasn't loaded.
    const isResolving = isLoading && !!currentPresetId;

    return {
        db,
        onSelect,
        onSave,
        onCreateNew,
        onDelete,
        hasUnsavedChanges,
        missingSaveFields: missingSaveFieldsList,
        isResolving,
    };
}
