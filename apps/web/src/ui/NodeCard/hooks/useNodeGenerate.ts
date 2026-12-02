import type { NodeParams } from "@/types.ts";
import { AI_MODEL_NODE_TYPES, ENTITY_GENERATION_NODE_TYPES } from "@/data/nodes.ts";
import { useGraphContext } from "@/store/contexts/GraphContext.tsx";
import { useOutputSceneGeneration } from "@/ui/NodeCard/hooks/useOutputSceneGeneration.ts";
import { useEntityPhotoGeneration } from "@/ui/NodeCard/hooks/useEntityPhotoGeneration.ts";
import { useRequireAuth } from "@/ui/hooks/useRequireAuth.ts";

// Everything behind a node header's Generate button: AI nodes run through
// useGraphExecution's runNode; output_scene and character generate through
// their own hooks, whose state is also handed down to their params forms.
export function useNodeGenerate({ id, data }: { id: string; data: NodeParams }) {
    const {
        edges,
        resolved,
        activeSceneId,
        updateNodeParams,
        setNodePhotos,
        setNodeField,
        runNode,
        runningNodeIds,
    } = useGraphContext();
    const requireAuth = useRequireAuth();

    const isAiModel = AI_MODEL_NODE_TYPES.includes(data.nodeType);
    const isRunning = runningNodeIds.has(id);
    const runAiNode = () => {
        if (!requireAuth()) return;
        void runNode(id);
    };

    // output_scene and character generate through their own code paths rather
    // than useGraphExecution's runNode, but their Generate button belongs in the
    // same header slot as every AI node's. Both hooks are called for every node
    // type (rules-of-hooks) and are inert for the rest, same as the
    // useGenerationHistory call in useNodeOutputHistory with an undefined
    // generation.
    const outputSceneGen = useOutputSceneGeneration({
        node: { id, data },
        edges,
        resolved,
        activeSceneId,
        updateNodeParams,
        setNodeField,
    });
    const entityPhotoGen = useEntityPhotoGeneration({
        node: { id, data },
        updateNodeParams,
        setNodePhotos,
        setNodeField,
    });
    const generatesOwnPhoto = ENTITY_GENERATION_NODE_TYPES.has(data.nodeType);
    const headerGenerate =
        data.nodeType === "output_scene"
            ? {
                  run: () =>
                      outputSceneGen.stage === "image"
                          ? void outputSceneGen.generateImage()
                          : void outputSceneGen.generateVideo(),
                  loading: outputSceneGen.isGenerating,
                  disabled: outputSceneGen.generateDisabled,
              }
            : generatesOwnPhoto
              ? {
                    run: () => void entityPhotoGen.generatePhoto(),
                    loading: entityPhotoGen.isGenerating,
                    disabled: false,
                }
              : undefined;

    return {
        isAiModel,
        isRunning,
        runAiNode,
        outputSceneGen,
        entityPhotoGen,
        generatesOwnPhoto,
        headerGenerate,
    };
}
