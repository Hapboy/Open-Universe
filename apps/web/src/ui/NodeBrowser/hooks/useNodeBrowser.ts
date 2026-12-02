import { useEffect, useMemo, useRef, useState } from "react";
import { NODE_TEMPLATES, NODE_BROWSER_GROUPS } from "@/data/nodes.ts";
import type { NodeType } from "@hayverse/shared";
import { useClickOutside } from "@/ui/hooks/useClickOutside.ts";

const POPUP_WIDTH = 300;
const POPUP_MAX_HEIGHT = 420;

// Search + category filter over NODE_TEMPLATES, keyboard navigation
// (arrows / Enter / Escape), outside-click dismissal and on-screen placement
// of the node browser popup.
export function useNodeBrowser({
    screenPos,
    maxY,
    onSelect,
    onClose,
}: {
    screenPos: { x: number; y: number };
    maxY: number;
    onSelect: (type: NodeType) => void;
    onClose: () => void;
}) {
    const [query, setQuery] = useState("");
    const [activeCategories, setActiveCategories] = useState<Record<string, boolean>>({});
    const [highlight, setHighlight] = useState(0);
    const ref = useRef<HTMLDivElement>(null);

    const categoryOptions = useMemo(
        () => NODE_BROWSER_GROUPS.map((g) => ({ key: g.label, label: g.label })),
        [],
    );
    const isAnyCategoryActive = Object.values(activeCategories).some(Boolean);

    const items = useMemo(() => {
        const q = query.trim().toLowerCase();
        return NODE_BROWSER_GROUPS.flatMap((group) => {
            if (isAnyCategoryActive && !activeCategories[group.label]) return [];
            return group.types
                .map((type) => NODE_TEMPLATES[type])
                .filter((t): t is NonNullable<typeof t> => !!t)
                .filter(
                    (t) =>
                        !q || t.label.toLowerCase().includes(q) || t.type.toLowerCase().includes(q),
                );
        });
    }, [query, activeCategories, isAnyCategoryActive]);

    const onQueryChange = (v: string) => {
        setQuery(v);
        setHighlight(0);
    };

    const onCategoryToggle = (key: string) => {
        setActiveCategories((a) => ({ ...a, [key]: !a[key] }));
        setHighlight(0);
    };

    // Closes on click, React Flow canvas drag-pan, or wheel-zoom outside the
    // popup — same capture-phase dismissal as the shared Popover component
    // (see useClickOutside for why capture phase specifically).
    const outsideRefs = useMemo(() => [ref], [ref]);
    useClickOutside(outsideRefs, onClose);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                onClose();
            } else if (e.key === "ArrowDown") {
                e.preventDefault();
                setHighlight((h) => Math.min(h + 1, items.length - 1));
            } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setHighlight((h) => Math.max(h - 1, 0));
            } else if (e.key === "Enter") {
                const picked = items[highlight];
                if (picked) onSelect(picked.type);
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [items, highlight, onSelect, onClose]);

    const left = Math.min(screenPos.x, window.innerWidth - POPUP_WIDTH - 12);
    const top = Math.min(screenPos.y, maxY - POPUP_MAX_HEIGHT - 12);
    const position = { left: Math.max(12, left), top: Math.max(12, top) };

    return {
        ref,
        position,
        query,
        onQueryChange,
        categoryOptions,
        activeCategories,
        onCategoryToggle,
        items,
        highlight,
        setHighlight,
    };
}
