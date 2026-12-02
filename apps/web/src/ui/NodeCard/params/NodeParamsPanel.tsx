import { useEffect, useRef } from "react";
import { useUserContext } from "@/store/contexts/UserContext.tsx";
import type { NodeParamsProps } from "@/ui/NodeCard/params/common/types.ts";
import { PinterestParams } from "@/ui/NodeCard/params/pinterest/PinterestParams.tsx";
import {
    SoulParams,
    CameraParams,
    SpeakParams,
} from "@/ui/NodeCard/params/higgsfield/HiggsfieldParams.tsx";
import { GeminiTextParams } from "@/ui/NodeCard/params/gemini/GeminiTextParams.tsx";
import { GeminiVisionParams } from "@/ui/NodeCard/params/gemini/GeminiVisionParams.tsx";
import { GeminiImagenParams } from "@/ui/NodeCard/params/gemini/GeminiImagenParams.tsx";
import { GeminiVeoParams } from "@/ui/NodeCard/params/gemini/GeminiVeoParams.tsx";
import { GeminiNanoBananaParams } from "@/ui/NodeCard/params/gemini/GeminiNanoBananaParams.tsx";
import { GeminiLyriaParams } from "@/ui/NodeCard/params/gemini/GeminiLyriaParams.tsx";
import { CharacterParams } from "@/ui/NodeCard/params/entity/CharacterParams.tsx";
import { LocationParams } from "@/ui/NodeCard/params/entity/LocationParams.tsx";
import { MiseEnSceneParams } from "@/ui/NodeCard/params/entity/MiseEnSceneParams.tsx";
import { BuildingParams } from "@/ui/NodeCard/params/entity/BuildingParams.tsx";
import { ClothingParams } from "@/ui/NodeCard/params/entity/ClothingParams.tsx";
import { ArtworkParams } from "@/ui/NodeCard/params/entity/ArtworkParams.tsx";
import { FurnitureParams } from "@/ui/NodeCard/params/entity/FurnitureParams.tsx";
import { MusicParams } from "@/ui/NodeCard/params/entity/MusicParams.tsx";
import { ScriptParams } from "@/ui/NodeCard/params/entity/ScriptParams.tsx";
import { StoryboardParams } from "@/ui/NodeCard/params/entity/StoryboardParams.tsx";
import { TransportParams } from "@/ui/NodeCard/params/entity/TransportParams.tsx";
import { OutputParams } from "@/ui/NodeCard/params/util/OutputParams.tsx";
import { TextParams } from "@/ui/NodeCard/params/util/TextParams.tsx";
import type { useOutputSceneGeneration } from "@/ui/NodeCard/hooks/useOutputSceneGeneration.ts";
import type { useEntityPhotoGeneration } from "@/ui/NodeCard/hooks/useEntityPhotoGeneration.ts";
import type { CharacterNodeParams } from "@/schemas/entities/character.schema.ts";
import type { LocationNodeParams } from "@/schemas/entities/location.schema.ts";
import type { MiseEnSceneNodeParams } from "@/schemas/entities/miseEnScene.schema.ts";
import type { BuildingNodeParams } from "@/schemas/entities/building.schema.ts";
import type { ClothingNodeParams } from "@/schemas/entities/clothing.schema.ts";
import type { ArtworkNodeParams } from "@/schemas/entities/artwork.schema.ts";
import type { FurnitureNodeParams } from "@/schemas/entities/furniture.schema.ts";
import type { MusicNodeParams } from "@/schemas/entities/music.schema.ts";
import type { ScriptNodeParams } from "@/schemas/entities/script.schema.ts";
import type { StoryboardNodeParams } from "@/schemas/entities/storyboard.schema.ts";
import type { TransportNodeParams } from "@/schemas/entities/transport.schema.ts";

export function NodeParamsPanel({
    node,
    edges,
    resolved,
    scenes,
    updateNodeParam,
    updateNodeParams,
    setNodePhotos,
    setNodeField,
    addImageInput,
    addTextInput,
    loadPinterestBoards,
    loadPinterestPins,
    executeGraph,
    outputSceneGen,
    entityPhotoGen,
}: NodeParamsProps & {
    // Generation state for output_scene/character lives in NodeCard so the node
    // header's run button can drive it — see useOutputSceneGeneration.
    outputSceneGen: ReturnType<typeof useOutputSceneGeneration>;
    entityPhotoGen: ReturnType<typeof useEntityPhotoGeneration>;
}) {
    const { nodeType, params } = node.data;
    const loadedRef = useRef(false);
    const { currentUser, hydrated, pinterestStatus } = useUserContext();
    // Whether we know for sure whether Pinterest is connected (one way or the
    // other) - logged-out is immediately settled (definitely not connected),
    // logged-in waits for pinterestStatus to resolve so this doesn't fire the
    // real fetch's mock fallback before the real answer is in and get stuck
    // showing mock boards to an actually-connected user (loadedRef below only
    // ever fires once).
    const pinterestStatusReady = hydrated && (!currentUser || pinterestStatus !== null);

    useEffect(() => {
        if (nodeType === "pinterest_board" && !loadedRef.current && pinterestStatusReady) {
            loadedRef.current = true;
            void loadPinterestBoards(node);
        }
    }, [node, nodeType, loadPinterestBoards, pinterestStatusReady]);

    return (
        <>
            {nodeType === "pinterest_board" && (
                <PinterestParams
                    node={node}
                    params={params}
                    updateNodeParam={updateNodeParam}
                    loadPinterestPins={loadPinterestPins}
                />
            )}
            {nodeType === "higgsfield_soul" && (
                <SoulParams
                    node={node}
                    params={params}
                    edges={edges}
                    resolved={resolved}
                    updateNodeParam={updateNodeParam}
                    executeGraph={executeGraph}
                />
            )}
            {nodeType === "higgsfield_camera" && (
                <CameraParams
                    node={node}
                    params={params}
                    edges={edges}
                    resolved={resolved}
                    updateNodeParam={updateNodeParam}
                    executeGraph={executeGraph}
                />
            )}
            {nodeType === "higgsfield_speak" && (
                <SpeakParams
                    node={node}
                    params={params}
                    edges={edges}
                    resolved={resolved}
                    updateNodeParam={updateNodeParam}
                    executeGraph={executeGraph}
                />
            )}
            {nodeType === "output_scene" && (
                <OutputParams
                    node={node}
                    params={params}
                    scenes={scenes}
                    updateNodeParam={updateNodeParam}
                    executeGraph={executeGraph}
                    setNodeField={setNodeField}
                    gen={outputSceneGen}
                />
            )}
            {nodeType === "text_prompt" && (
                <TextParams
                    node={node}
                    params={params}
                    edges={edges}
                    resolved={resolved}
                    updateNodeParam={updateNodeParam}
                    executeGraph={executeGraph}
                    addTextInput={addTextInput}
                />
            )}
            {nodeType === "gemini_text" && (
                <GeminiTextParams
                    node={node}
                    params={params}
                    edges={edges}
                    resolved={resolved}
                    updateNodeParam={updateNodeParam}
                    executeGraph={executeGraph}
                />
            )}
            {nodeType === "gemini_vision" && (
                <GeminiVisionParams
                    node={node}
                    params={params}
                    edges={edges}
                    resolved={resolved}
                    updateNodeParam={updateNodeParam}
                    executeGraph={executeGraph}
                />
            )}
            {nodeType === "gemini_imagen" && (
                <GeminiImagenParams
                    node={node}
                    params={params}
                    edges={edges}
                    resolved={resolved}
                    updateNodeParam={updateNodeParam}
                    executeGraph={executeGraph}
                />
            )}
            {nodeType === "gemini_veo" && (
                <GeminiVeoParams
                    node={node}
                    params={params}
                    edges={edges}
                    resolved={resolved}
                    updateNodeParam={updateNodeParam}
                    executeGraph={executeGraph}
                />
            )}
            {nodeType === "gemini_nanobanana" && (
                <GeminiNanoBananaParams
                    node={node}
                    params={params}
                    edges={edges}
                    resolved={resolved}
                    updateNodeParam={updateNodeParam}
                    executeGraph={executeGraph}
                    addImageInput={addImageInput}
                />
            )}
            {nodeType === "gemini_lyria" && (
                <GeminiLyriaParams
                    node={node}
                    params={params}
                    edges={edges}
                    resolved={resolved}
                    updateNodeParam={updateNodeParam}
                    executeGraph={executeGraph}
                />
            )}
            {nodeType === "character" && (
                <CharacterParams
                    node={node}
                    params={params as CharacterNodeParams}
                    updateNodeParam={updateNodeParam}
                    updateNodeParams={updateNodeParams}
                    setNodePhotos={setNodePhotos}
                    gen={entityPhotoGen}
                />
            )}
            {nodeType === "location" && (
                <LocationParams
                    node={node}
                    params={params as LocationNodeParams}
                    updateNodeParam={updateNodeParam}
                    updateNodeParams={updateNodeParams}
                    setNodePhotos={setNodePhotos}
                />
            )}
            {nodeType === "mise_en_scene" && (
                <MiseEnSceneParams
                    node={node}
                    params={params as MiseEnSceneNodeParams}
                    updateNodeParam={updateNodeParam}
                    updateNodeParams={updateNodeParams}
                    setNodePhotos={setNodePhotos}
                />
            )}
            {nodeType === "building" && (
                <BuildingParams
                    node={node}
                    params={params as BuildingNodeParams}
                    updateNodeParam={updateNodeParam}
                    updateNodeParams={updateNodeParams}
                    setNodePhotos={setNodePhotos}
                />
            )}
            {nodeType === "clothing" && (
                <ClothingParams
                    node={node}
                    params={params as ClothingNodeParams}
                    updateNodeParam={updateNodeParam}
                    updateNodeParams={updateNodeParams}
                    setNodePhotos={setNodePhotos}
                />
            )}
            {nodeType === "artwork" && (
                <ArtworkParams
                    node={node}
                    params={params as ArtworkNodeParams}
                    updateNodeParam={updateNodeParam}
                    updateNodeParams={updateNodeParams}
                    setNodePhotos={setNodePhotos}
                />
            )}
            {nodeType === "furniture" && (
                <FurnitureParams
                    node={node}
                    params={params as FurnitureNodeParams}
                    updateNodeParam={updateNodeParam}
                    updateNodeParams={updateNodeParams}
                    setNodePhotos={setNodePhotos}
                />
            )}
            {nodeType === "music" && (
                <MusicParams
                    node={node}
                    params={params as MusicNodeParams}
                    updateNodeParam={updateNodeParam}
                    updateNodeParams={updateNodeParams}
                    setNodePhotos={setNodePhotos}
                />
            )}
            {nodeType === "script" && (
                <ScriptParams
                    node={node}
                    params={params as ScriptNodeParams}
                    updateNodeParam={updateNodeParam}
                    updateNodeParams={updateNodeParams}
                    setNodePhotos={setNodePhotos}
                />
            )}
            {nodeType === "storyboard" && (
                <StoryboardParams
                    node={node}
                    params={params as StoryboardNodeParams}
                    updateNodeParam={updateNodeParam}
                    updateNodeParams={updateNodeParams}
                />
            )}
            {nodeType === "transport" && (
                <TransportParams
                    node={node}
                    params={params as TransportNodeParams}
                    updateNodeParam={updateNodeParam}
                    updateNodeParams={updateNodeParams}
                    setNodePhotos={setNodePhotos}
                />
            )}
        </>
    );
}
