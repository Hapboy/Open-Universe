import cn from "classnames";
import type { NodeType } from "@hayverse/shared";
import { CategoryTagGroup } from "@/ui/components/CategoryTagGroup/CategoryTagGroup.tsx";
import { SearchField } from "@/ui/components/SearchField/SearchField.tsx";
import { useNodeBrowser } from "@/ui/NodeBrowser/hooks/useNodeBrowser.ts";
import styles from "@/ui/NodeBrowser/NodeBrowser.module.css";

export function NodeBrowser({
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
    const {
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
    } = useNodeBrowser({ screenPos, maxY, onSelect, onClose });

    return (
        <div ref={ref} className={styles.browser} style={position}>
            <div className={styles.searchWrap}>
                <SearchField
                    value={query}
                    onChange={onQueryChange}
                    placeholder="Поиск нод..."
                    autoFocus
                    variant="flush"
                />
            </div>
            <div className={styles.categories}>
                <CategoryTagGroup
                    options={categoryOptions}
                    active={activeCategories}
                    onToggle={onCategoryToggle}
                />
            </div>
            <div className={styles.list}>
                {items.length === 0 && <div className={styles.empty}>Ничего не найдено</div>}
                {items.map((t, i) => (
                    <div
                        key={t.type}
                        className={cn(styles.item, i === highlight && styles.itemActive)}
                        style={{ "--nc": t.color } as React.CSSProperties}
                        onMouseEnter={() => setHighlight(i)}
                        onClick={() => onSelect(t.type)}>
                        <i className={`ti ${t.icon}`} />
                        <span>{t.label}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
