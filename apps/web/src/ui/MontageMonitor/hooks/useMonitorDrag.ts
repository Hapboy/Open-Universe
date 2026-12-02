import React, { useCallback, useEffect, useRef, useState } from "react";

// Drag the monitor window by its header, clamped to the viewport.
export function useMonitorDrag(isOpen: boolean) {
    const [position, setPosition] = useState(() => ({
        x: typeof window !== "undefined" ? window.innerWidth - 460 : 0,
        y: 80,
    }));
    const [size] = useState({ width: 420, height: 280 });
    const dragRef = useRef({ isDragging: false, startX: 0, startY: 0, startPos: { x: 0, y: 0 } });
    const dragAbortRef = useRef<AbortController | null>(null);

    const handleMouseMove = useCallback(
        (e: MouseEvent) => {
            if (!dragRef.current.isDragging) return;
            const dx = e.clientX - dragRef.current.startX;
            const dy = e.clientY - dragRef.current.startY;
            setPosition({
                x: Math.max(
                    0,
                    Math.min(window.innerWidth - size.width, dragRef.current.startPos.x + dx),
                ),
                y: Math.max(
                    0,
                    Math.min(window.innerHeight - size.height, dragRef.current.startPos.y + dy),
                ),
            });
        },
        [size.width, size.height],
    );

    // A single AbortController per drag removes both listeners together via
    // one .abort() call, instead of pairing addEventListener/removeEventListener
    // by function identity (which breaks easily once handlers are memoized).
    const stopDragging = useCallback(() => {
        dragRef.current.isDragging = false;
        dragAbortRef.current?.abort();
        dragAbortRef.current = null;
    }, []);

    // MontageMonitor is always mounted (App.tsx renders it unconditionally;
    // `showMontageMonitor` only toggles it between rendering its window and
    // returning null), so closing it mid-drag doesn't unmount it — but the
    // drag listeners still need to come off, otherwise they keep calling
    // setPosition on a component that's no longer showing anything. Also
    // clean up on a genuine unmount, in case rendering ever becomes
    // conditional (e.g. behind a portal) later.
    useEffect(() => {
        if (!isOpen) stopDragging();
    }, [isOpen, stopDragging]);

    useEffect(() => {
        return () => stopDragging();
    }, [stopDragging]);

    const onHeaderMouseDown = (e: React.MouseEvent) => {
        // Don't drag if clicking buttons
        if ((e.target as HTMLElement).closest("button")) return;
        dragRef.current = {
            isDragging: true,
            startX: e.clientX,
            startY: e.clientY,
            startPos: { ...position },
        };
        const controller = new AbortController();
        dragAbortRef.current = controller;
        window.addEventListener("mousemove", handleMouseMove, { signal: controller.signal });
        window.addEventListener("mouseup", stopDragging, { signal: controller.signal });
    };

    return { position, size, onHeaderMouseDown };
}
