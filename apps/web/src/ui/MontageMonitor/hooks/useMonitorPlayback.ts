import { useEffect, useRef } from "react";
import { useGraphContext } from "@/store/contexts/GraphContext.tsx";
import { usePlayerContext } from "@/store/contexts/PlayerContext.tsx";
import { useResolvedMediaUrl } from "@/core/mediaRef.ts";

// What the monitor shows under the playhead, and the <video> kept in
// lockstep with the timeline (play/pause, volume, rate, scrubbing).
export function useMonitorPlayback() {
    const { scenes, sceneOutputs } = useGraphContext();
    const { playingSceneId, playingSceneRelativeTime, isPlaying, playSpeed, volume, isMuted } =
        usePlayerContext();
    const videoRef = useRef<HTMLVideoElement>(null);

    // The Monitor strictly reflects the playhead — no scene under it means a
    // black screen, not a fallback to whatever's loaded in the editor.
    const activeScene = scenes.find((s) => s.id === playingSceneId);
    const resolvedCoverUrl = useResolvedMediaUrl(activeScene?.coverUrl);
    const media = activeScene
        ? (sceneOutputs[activeScene.id] ?? { url: resolvedCoverUrl ?? "", type: "image" as const })
        : null;
    const sceneRelativeTime = activeScene ? playingSceneRelativeTime : null;

    // Play/pause the scene's video in lockstep with the timeline.
    useEffect(() => {
        const el = videoRef.current;
        if (!el) return;
        if (isPlaying) el.play().catch(() => {});
        else el.pause();
    }, [isPlaying]);

    // Volume and rate are element properties, not attributes, so they have to
    // be assigned imperatively. `media.url` is a dependency because the
    // <video> is keyed on it — a new scene means a fresh element back at the
    // defaults (volume 1, rate 1).
    useEffect(() => {
        const el = videoRef.current;
        if (!el) return;
        el.volume = volume / 100;
        el.playbackRate = playSpeed;
    }, [volume, playSpeed, media?.url]);

    // While paused, keep the video's frame in sync as the user scrubs (and
    // land on the right frame the instant a pause happens), so resuming
    // continues from here instead of restarting.
    useEffect(() => {
        const el = videoRef.current;
        if (!el || isPlaying || sceneRelativeTime == null) return;
        el.currentTime = sceneRelativeTime;
    }, [sceneRelativeTime, isPlaying]);

    const onVideoLoadedMetadata = () => {
        const el = videoRef.current;
        if (!el || sceneRelativeTime == null) return;
        el.currentTime = sceneRelativeTime;
        if (isPlaying) el.play().catch(() => {});
    };

    return { activeScene, media, videoRef, isMuted, onVideoLoadedMetadata };
}
