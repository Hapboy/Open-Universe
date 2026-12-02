import type { GenerationHistoryState, NodeParams } from "@/types.ts";
import { ENTITY_GENERATION_NODE_TYPES, RICH_ENTITY_NODE_TYPES } from "@/data/nodes.ts";
import { useGraphContext } from "@/store/contexts/GraphContext.tsx";
import { useNarrativeContext } from "@/store/contexts/NarrativeContext.tsx";
import { collectConnectedEntities, composeRawPrompt, entityFromNode } from "@/core/scenePrompt.ts";
import { currentHistoryRef } from "@/core/generationHistory.ts";
import { entityJsonPayload } from "@/schemas/entities/schemas.ts";

// Read-only "inspect" content of a node card: the JSON preview of a rich
// entity and the composed generation prompt of an entity / output_scene.
export function useNodePromptPreview({ id, data }: { id: string; data: NodeParams }) {
    const { edges, resolved, activeSceneId } = useGraphContext();
    const { getSceneNarrativeSettings } = useNarrativeContext();

    // Rich entities show their own params, computed inline for instant
    // live-typing feedback.
    const jsonPreview = !data.showJsonPreview
        ? undefined
        : RICH_ENTITY_NODE_TYPES.has(data.nodeType)
          ? JSON.stringify(
                {
                    id,
                    nodeType: data.nodeType,
                    label: data.label,
                    ...entityJsonPayload(data.nodeType, data.params),
                },
                null,
                2,
            )
          : undefined;

    // output_scene's own prompt-panel content: read-only, showing whichever
    // of its two generation stages (Картинка/Видео) is currently selected
    // (data.outputSceneStage — see OutputParams). The "llm" path is a real
    // API call, so it can only show what got persisted at the last Generate
    // click (data.generation.image/.video — not params, see types.ts's
    // `generation` doc comment). The "raw" path is pure/synchronous
    // (composeRawPrompt, core/scenePrompt.ts) — recomputed live from
    // whatever's currently wired, same "pure derivation" spirit as the JSON
    // preview above, so it doesn't wait for a Generate click either.
    // An entity node that can generate its own photo (character today) shows
    // the prompt that generation uses, same two modes as output_scene below:
    // "raw" is pure and recomputed live from current params, while "llm" can
    // only show what the last Generate click actually sent — captured in that
    // variant's own params snapshot (see CharacterParams' appendMany), so
    // scrubbing the variant slider also scrubs the prompt.
    const generatesOwnPhoto = ENTITY_GENERATION_NODE_TYPES.has(data.nodeType);
    const entityGeneration = generatesOwnPhoto
        ? (data.generation as GenerationHistoryState | undefined)
        : undefined;
    const entityPrompt = !generatesOwnPhoto
        ? undefined
        : data.params.promptComposition === "raw"
          ? composeRawPrompt(
                [entityFromNode(data)],
                undefined,
                data.params.additionalDescription as string | undefined,
            )
          : (entityGeneration?.paramsHistory?.[currentHistoryRef(entityGeneration) ?? ""]
                ?.lastComposedPrompt as string | undefined);

    const outputSceneStage = data.outputSceneStage ?? "image";
    const outputScenePrompt =
        data.nodeType === "output_scene"
            ? data.params.promptComposition === "raw"
                ? composeRawPrompt(
                      collectConnectedEntities(data, edges, resolved),
                      activeSceneId ? getSceneNarrativeSettings(activeSceneId) : undefined,
                      data.params.additionalDescription as string | undefined,
                  )
                : (
                      data.generation as
                          | Partial<Record<"image" | "video", { lastComposedPrompt: string }>>
                          | undefined
                  )?.[outputSceneStage]?.lastComposedPrompt
            : undefined;

    return { jsonPreview, entityPrompt, outputSceneStage, outputScenePrompt };
}
