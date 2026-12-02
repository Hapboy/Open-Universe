import { useCallback, useRef } from "react";
import { useGraphContext } from "@/store/contexts/GraphContext.tsx";
import { useFullscreenToggle } from "@/ui/hooks/useFullscreenToggle.ts";
import { useMonitorDrag } from "@/ui/MontageMonitor/hooks/useMonitorDrag.ts";
import { useMonitorPlayback } from "@/ui/MontageMonitor/hooks/useMonitorPlayback.ts";
import styles from "@/ui/MontageMonitor/MontageMonitor.module.css";

export function MontageMonitor() {
    const { showMontageMonitor, setShowMontageMonitor } = useGraphContext();
    const { position, size, onHeaderMouseDown } = useMonitorDrag(showMontageMonitor);
    const { activeScene, media, videoRef, isMuted, onVideoLoadedMetadata } = useMonitorPlayback();

    const monitorRef = useRef<HTMLDivElement>(null);
    const toggleFullscreen = useFullscreenToggle(useCallback(() => monitorRef.current, []));

    if (!showMontageMonitor) return null;

    return (
        <div
            className={styles.monitorWindow}
            ref={monitorRef}
            style={{
                left: position.x,
                top: position.y,
                width: size.width,
                height: size.height,
            }}>
            <div className={styles.header} onMouseDown={onHeaderMouseDown}>
                <div className={styles.headerTitle}>
                    <i className="ti ti-device-tv" />
                    <span>Монитор Монтажа{activeScene ? `: ${activeScene.title}` : ""}</span>
                </div>
                <div className={styles.headerActions}>
                    <button onClick={toggleFullscreen} title="На весь экран">
                        <i className="ti ti-arrows-maximize" />
                    </button>
                    <button onClick={() => setShowMontageMonitor(false)} title="Закрыть">
                        <i className="ti ti-x" />
                    </button>
                </div>
            </div>

            <div className={styles.screenArea}>
                {media?.url &&
                    (media.type === "video" ? (
                        <video
                            key={media.url}
                            ref={videoRef}
                            src={media.url}
                            className={styles.mediaOutput}
                            loop
                            muted={isMuted}
                            playsInline
                            onLoadedMetadata={onVideoLoadedMetadata}
                        />
                    ) : (
                        <img src={media.url} alt="Scene Frame" className={styles.mediaOutput} />
                    ))}

                {/* Tech Details Badge Overlay */}
                {activeScene && (
                    <div className={styles.techBadge}>
                        <span>
                            Scene {activeScene.num} ·{" "}
                            {media?.type === "video" ? "Motion (Veo)" : "Stills (Imagen)"}
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}
