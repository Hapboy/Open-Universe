import type { Edge } from "@xyflow/react";
import type { NodeParams, NodeRef, TimelineScene } from "@/types.ts";
import type { EntityPhoto } from "@/schemas/entities/schemaHelpers.ts";

export interface NodeParamsProps {
    node: NodeRef;
    edges: Edge[];
    resolved: Record<string, unknown>;
    scenes: TimelineScene[];
    updateNodeParam: (id: string, key: string, value: unknown) => void;
    updateNodeParams: (
        id: string,
        patch: Record<string, unknown>,
        opts?: { skipHistory?: boolean },
    ) => void;
    setNodePhotos: (id: string, photos: EntityPhoto[], coverPhotoIndex: number) => void;
    setNodeField: (id: string, patch: Partial<NodeParams>) => void;
    addImageInput: (id: string) => void;
    addTextInput: (id: string) => void;
    removePinInput: (id: string, portId: string) => void;
    loadPinterestBoards: (node: NodeRef) => Promise<void>;
    loadPinterestPins: (node: NodeRef, boardId: string) => Promise<void>;
    executeGraph: () => Promise<void>;
}

export type EP<P extends Record<string, unknown>> = {
    node: NodeRef;
    params: P;
    updateNodeParam: NodeParamsProps["updateNodeParam"];
    updateNodeParams: NodeParamsProps["updateNodeParams"];
};

export type EEP = {
    node: NodeRef;
    params: Record<string, unknown>;
    edges: Edge[];
    resolved: Record<string, unknown>;
    updateNodeParam: NodeParamsProps["updateNodeParam"];
    executeGraph: NodeParamsProps["executeGraph"];
};

// Manages an entity type's shared preset library (global, one per entity
// type — see PresetLibraryContext.tsx): its keys are each preset's stable
// `presetId`, its values are each entity's own saved params. Selecting an id
// loads its preset (if any) onto the node.
//
// Saving (`onSave`, wired to a small button next to the trigger) is a single
// upsert keyed by the node's own `presetId` — it's never linked yet (no
// library entry under that id) the first save creates one; saving again just
// overwrites it. It's explicit, not automatic: editing a node's params never
// silently rewrites the shared preset by itself — e.g. tweaking a character's
// age on one scene's node shouldn't quietly change what every other scene
// using that same preset sees the next time it's selected there. The user
// has to choose to push the save. `hasUnsavedChanges` reflects whether
// there's anything save-worthy — either the node isn't linked to a saved
// preset yet, or it is but has drifted from the stored snapshot — for that
// button's enabled state. As before, saving is write-only — it does not push
// to other nodes that already have this preset selected; they only pick up
// the change if the user re-selects it there. Live cross-node sync is out of
// scope until there's a real backend/multi-user story.

// A preset library entry as shown in a card in `PresetsModal`: an id/label
// pair (like `SelectOption`'s object form) plus the cover photo ref (if any)
// to resolve into a thumbnail.
export type PresetCardItem = { value: string; label: string; photo?: string };

export interface CategoryDef {
    key: string;
    label: string;
}
