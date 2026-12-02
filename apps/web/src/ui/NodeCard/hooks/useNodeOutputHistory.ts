import type { GenerationHistoryState, NodeParams } from "@/types.ts";
import { HISTORY_NODE_TYPES } from "@/data/nodes.ts";
import { useGraphContext } from "@/store/contexts/GraphContext.tsx";
import { useGenerationHistory } from "@/ui/NodeCard/hooks/useGenerationHistory.ts";
import { generateSeed } from "@/core/seed.ts";

// Imagen's guidanceScale has no documented range on the Gemini Developer API
// (a Google forum thread never got a straight answer, and testing showed no
// clear visual effect) — these are placeholder numbers, not a sourced
// default/step, picked only so the Imagen reroll button does something
// deterministic. Easy to retune in one place once real behavior is known.
const GUIDANCE_BASE = 7;
const GUIDANCE_NUDGE = 1;

export type NodeOutputKind = "image" | "video" | "audio" | "text";

// Generated-output history of a standalone HISTORY_NODE_TYPES node (Gemini
// image/video/audio/text): which values to show, the current slot, delete,
// and reroll of the current slot.
export function useNodeOutputHistory({ id, data }: { id: string; data: NodeParams }) {
    const { resolved, updateNodeParams, setNodeField, runNode } = useGraphContext();
    const outputId = data.outputs[0]?.id;

    // Which of the 6 HISTORY_NODE_TYPES this is, for choosing how to render
    // its history — image/video reuse MediaSlider's overlay chrome,
    // audio/text use the plain-flow HistoryNav bar instead (see
    // HistoryNav.tsx for why).
    const outputKind: NodeOutputKind | undefined =
        data.nodeType === "gemini_imagen" || data.nodeType === "gemini_nanobanana"
            ? "image"
            : data.nodeType === "gemini_veo"
              ? "video"
              : data.nodeType === "gemini_lyria"
                ? "audio"
                : data.nodeType === "gemini_text" || data.nodeType === "gemini_vision"
                  ? "text"
                  : undefined;
    const hasHistory = HISTORY_NODE_TYPES.has(data.nodeType);
    const liveOutput =
        hasHistory && outputId ? (resolved[outputId] as string | undefined) : undefined;
    // Flat GenerationHistoryState — only standalone HISTORY_NODE_TYPES nodes
    // reach this cast (output_scene stores its own {image,video} shape
    // instead, read separately by OutputParams.tsx).
    const generation = hasHistory
        ? (data.generation as GenerationHistoryState | undefined)
        : undefined;
    // Every past generation cached (R2-backed for image/video/audio kinds,
    // inline for text — see GraphContext's persistGeneratedOutputs/
    // appendGeneratedRef), browsable via the nav. A scrubbed-to snapshot
    // restores straight into `params` (the sibling field it was captured
    // from) — no extra generation-side patch needed, unlike output_scene's
    // stages (see OutputParams.tsx).
    const {
        history: generatedHistory,
        idx,
        resolvedUrls: resolvedGeneratedHistory,
        onIndexChange,
        onDelete,
    } = useGenerationHistory(
        generation,
        (patch) =>
            setNodeField(id, {
                generation: { ...generation, ...patch } as GenerationHistoryState,
            }),
        (snapshot) => updateNodeParams(id, snapshot),
    );
    // The freshly-generated output (this session, not yet round-tripped
    // through persistence) is shown in place of the newest slot immediately,
    // rather than waiting on the async blob write (or, for text, the store
    // update) to land.
    const values = generatedHistory.length
        ? generatedHistory.map((_, i) =>
              liveOutput && i === generatedHistory.length - 1
                  ? liveOutput
                  : resolvedGeneratedHistory[i],
          )
        : liveOutput
          ? [liveOutput]
          : [];
    // Regenerate a close variant of whichever slide the slider is currently
    // parked on — seed+10000 for Nano Banana/Lyria (the only two providers
    // that actually forward seed, see core/seed.ts's SEED_CAPABLE_NODE_TYPES),
    // a guidanceScale nudge for Imagen (the only provider with a real,
    // documented-as-wired guidance param — see gemini.service.ts). No default
    // value is ever written for guidanceScale outside of this handler: a
    // plain run passes no overrides, so withNodeOverrides never touches it —
    // it only ever appears in a request because reroll was clicked.
    // Undefined (no button rendered) for gemini_veo/text/vision, which are
    // neither seed- nor guidance-capable.
    const onReroll =
        data.nodeType === "gemini_nanobanana" || data.nodeType === "gemini_lyria"
            ? () => {
                  const current = data.params.seed ? Number(data.params.seed) : undefined;
                  const next =
                      current !== undefined && !Number.isNaN(current)
                          ? current + 10000
                          : generateSeed();
                  void runNode(id, { seed: String(next) });
              }
            : data.nodeType === "gemini_imagen"
              ? () => {
                    const current = data.params.guidanceScale
                        ? Number(data.params.guidanceScale)
                        : undefined;
                    const next =
                        current !== undefined && !Number.isNaN(current)
                            ? current + GUIDANCE_NUDGE
                            : GUIDANCE_BASE;
                    void runNode(id, { guidanceScale: String(next) });
                }
              : undefined;

    return { outputKind, values, idx, onIndexChange, onDelete, onReroll };
}
