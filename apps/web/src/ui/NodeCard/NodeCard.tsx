import { memo, useState } from "react";
import cn from "classnames";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import type { NodeType } from "@hayverse/shared";
import type { NodeParams, Port, PortType } from "@/types.ts";
import { ENTITY_KIND_OPTIONS, NODE_TEMPLATES, RICH_ENTITY_NODE_TYPES } from "@/data/nodes.ts";
import { useGraphContext } from "@/store/contexts/GraphContext.tsx";
import { useNodeGenerate } from "@/ui/NodeCard/hooks/useNodeGenerate.ts";
import { useNodeCardActions } from "@/ui/NodeCard/hooks/useNodeCardActions.ts";
import { useNodeOutputHistory } from "@/ui/NodeCard/hooks/useNodeOutputHistory.ts";
import { useNodePromptPreview } from "@/ui/NodeCard/hooks/useNodePromptPreview.ts";
import { useNodeInternalsSync } from "@/ui/NodeCard/hooks/useNodeInternalsSync.ts";
import { CircleLoader } from "@/ui/components/CircleLoader/CircleLoader.tsx";
import { TextAreaField } from "@/ui/components/TextAreaField/TextAreaField.tsx";
import { MediaSlider } from "@/ui/NodeCard/MediaSlider/MediaSlider.tsx";
import { HistoryNav } from "@/ui/NodeCard/HistoryNav/HistoryNav.tsx";
import { NodeParamsPanel } from "@/ui/NodeCard/params/NodeParamsPanel.tsx";
import { NodeMenu } from "@/ui/NodeCard/NodeMenu/NodeMenu.tsx";
import { Popover } from "@/ui/components/Popover/Popover.tsx";
import { PopoverList } from "@/ui/components/Popover/PopoverList.tsx";
import styles from "@/ui/NodeCard/NodeCard.module.css";

// entityKind takes priority over the plain-type colors below — it's set on
// output_scene's dynamic "Персонаж 1"/"Локация 2"/... input pins
// (addEntityInput, GraphContext.tsx) and on each entity type's own entity
// output port (data/nodes.ts; deliberately not "Description", which stays
// the generic Text color) since both are otherwise indistinguishable
// Text-typed ports. Everything else colors by its plain PortType.
function portColor(port: Port): string {
    if (port.entityKind) return NODE_TEMPLATES[port.entityKind].color;
    if (port.type === "Image") return "var(--color-node-scene)";
    if (port.type === "Video") return "var(--color-node-higgsfield)";
    if (port.type === "Audio") return "var(--color-node-audio)";
    if (port.type === "Text") return "var(--color-node-pinterest)";
    return "var(--color-text-tertiary)";
}

function portTypeLabel(type: PortType): string {
    return type;
}

export const NodeCard = memo(function NodeCard({
    id,
    data,
    selected,
}: NodeProps<Node<NodeParams>>) {
    // Passed straight through to the per-type params form.
    const {
        edges,
        resolved,
        scenes,
        updateNodeParam,
        updateNodeParams,
        setNodePhotos,
        addImageInput,
        addTextInput,
        removePinInput,
        loadPinterestBoards,
        loadPinterestPins,
        executeGraph,
        setNodeField,
    } = useGraphContext();
    const node = { id, data };
    const {
        isAiModel,
        isRunning,
        runAiNode,
        outputSceneGen,
        entityPhotoGen,
        generatesOwnPhoto,
        headerGenerate,
    } = useNodeGenerate(node);
    const actions = useNodeCardActions(node);
    const { outputKind, ...history } = useNodeOutputHistory(node);
    const { jsonPreview, entityPrompt, outputSceneStage, outputScenePrompt } =
        useNodePromptPreview(node);
    useNodeInternalsSync(id, data.inputs, data.outputs);

    // Hover-only view state: which removable pin shows its × button.
    const [hoveredInputId, setHoveredInputId] = useState<string | null>(null);
    const templateInputCount = NODE_TEMPLATES[data.nodeType]?.inputs.length ?? data.inputs.length;

    return (
        <div
            className={cn(
                styles.card,
                selected && styles.isSelected,
                data.pinLabelsWide && styles.cardWide,
                data.promptPanelOpen && styles.promptOpen,
            )}
            style={{ "--nc": data.color } as React.CSSProperties}>
            <div className={styles.header}>
                <i className={`ti ${data.icon}`} />
                {actions.editingLabel ? (
                    <input
                        type="text"
                        autoFocus
                        defaultValue={data.label}
                        onBlur={(e) => actions.commitRename(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") e.currentTarget.blur();
                            if (e.key === "Escape") actions.cancelRename();
                        }}
                        className={cn(styles.labelInput, "nodrag")}
                    />
                ) : (
                    <span onDoubleClick={actions.startRename} title="Двойной клик — переименовать">
                        {data.label}
                    </span>
                )}
                {isAiModel && (
                    <button
                        className={styles.runBtn}
                        onMouseDown={(e) => e.stopPropagation()}
                        disabled={isRunning}
                        title="Запустить генерацию"
                        onClick={(e) => {
                            e.stopPropagation();
                            runAiNode();
                        }}>
                        {isRunning ? (
                            <CircleLoader className={styles.runBtnLoader} />
                        ) : (
                            <i className="ti ti-player-play" />
                        )}
                    </button>
                )}
                {headerGenerate && (
                    <button
                        className={styles.runBtn}
                        onMouseDown={(e) => e.stopPropagation()}
                        disabled={headerGenerate.loading || headerGenerate.disabled}
                        title="Запустить генерацию"
                        onClick={(e) => {
                            e.stopPropagation();
                            headerGenerate.run();
                        }}>
                        {headerGenerate.loading ? (
                            <CircleLoader className={styles.runBtnLoader} />
                        ) : (
                            <i className="ti ti-player-play" />
                        )}
                    </button>
                )}
                <button
                    className={cn(styles.wideBtn, data.pinLabelsWide && styles.wideBtnActive)}
                    aria-pressed={!!data.pinLabelsWide}
                    onMouseDown={(e) => e.stopPropagation()}
                    title="Показать подписи пинов"
                    onClick={(e) => {
                        e.stopPropagation();
                        actions.togglePinLabels();
                    }}>
                    <i className="ti ti-arrows-horizontal" />
                </button>
                {(RICH_ENTITY_NODE_TYPES.has(data.nodeType) ||
                    data.nodeType === "output_scene") && (
                    <button
                        className={cn(
                            styles.promptBtn,
                            data.promptPanelOpen && styles.promptBtnActive,
                        )}
                        aria-pressed={!!data.promptPanelOpen}
                        onMouseDown={(e) => e.stopPropagation()}
                        title={
                            data.nodeType === "output_scene"
                                ? "Показать составленный промпт"
                                : "Показать доп. описание"
                        }
                        onClick={(e) => {
                            e.stopPropagation();
                            actions.togglePromptPanel();
                        }}>
                        <i className="ti ti-notes" />
                    </button>
                )}
                {data.nodeType !== "output_scene" && (
                    <NodeMenu
                        onDuplicate={actions.duplicate}
                        onDelete={actions.remove}
                        {...actions.jsonPreviewMenu}
                    />
                )}
            </div>

            <div className={styles.middleRow}>
                <div className={styles.pinColLeft}>
                    {data.inputs.map((port, i) => {
                        const text = `${port.name} (${portTypeLabel(port.type)})`;
                        const removable = i >= templateInputCount;
                        return (
                            <div
                                key={port.id}
                                className={styles.pinRow}
                                onMouseEnter={() => removable && setHoveredInputId(port.id)}
                                onMouseLeave={() =>
                                    setHoveredInputId((cur) => (cur === port.id ? null : cur))
                                }>
                                <Handle
                                    type="target"
                                    position={Position.Left}
                                    id={port.id}
                                    className={cn(styles.handle, styles.handleLeft)}
                                    style={{ background: portColor(port) }}
                                    title={text}
                                />
                                {data.pinLabelsWide && (
                                    <span
                                        className={cn(styles.pinLabel, styles.pinLabelLeft)}
                                        title={text}>
                                        {port.name}
                                    </span>
                                )}
                                {removable && (
                                    <button
                                        className={cn(
                                            styles.pinRemoveBtn,
                                            hoveredInputId === port.id &&
                                                styles.pinRemoveBtnVisible,
                                        )}
                                        onMouseDown={(e) => e.stopPropagation()}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            actions.removePin(port.id);
                                        }}
                                        title="Удалить пин">
                                        <i className="ti ti-x" />
                                    </button>
                                )}
                            </div>
                        );
                    })}
                    {data.nodeType === "output_scene" && (
                        <div className={styles.pinRow}>
                            <Popover
                                side="left"
                                align="center"
                                gap={20}
                                arrow
                                trigger={({ toggle }) => (
                                    <button
                                        className={cn(
                                            "react-flow__handle react-flow__handle-left nodrag",
                                            styles.handle,
                                            styles.handleLeft,
                                            styles.addEntityPin,
                                        )}
                                        onMouseDown={(e) => e.stopPropagation()}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            toggle();
                                        }}
                                        title="Добавить сущность"
                                    />
                                )}>
                                {(close) => (
                                    <PopoverList
                                        items={ENTITY_KIND_OPTIONS.map((opt) => ({
                                            id: opt.type,
                                            label: opt.label,
                                            icon: opt.icon.replace(/^ti-/, ""),
                                        }))}
                                        value={null}
                                        onChange={(type) => actions.addEntityPin(type as NodeType)}
                                        onRequestClose={close}
                                    />
                                )}
                            </Popover>
                        </div>
                    )}
                </div>

                <div className={styles.paramsCol}>
                    {(outputKind === "image" || outputKind === "video") &&
                        history.values.length > 0 && (
                            <MediaSlider
                                items={history.values.map((url) => ({
                                    url,
                                    type: outputKind,
                                }))}
                                index={history.idx}
                                onIndexChange={history.onIndexChange}
                                onDelete={history.onDelete}
                                onReroll={history.onReroll}
                            />
                        )}

                    {outputKind === "audio" && history.values.length > 0 && (
                        <>
                            <HistoryNav
                                index={history.idx}
                                count={history.values.length}
                                onIndexChange={history.onIndexChange}
                                onDelete={() => history.onDelete(history.idx)}
                                onReroll={history.onReroll}
                            />
                            <audio
                                src={history.values[history.idx]}
                                controls
                                className={cn(styles.audioPlayer, "nodrag", "nowheel")}
                            />
                        </>
                    )}

                    {outputKind === "text" && history.values.length > 0 && (
                        <>
                            <HistoryNav
                                index={history.idx}
                                count={history.values.length}
                                onIndexChange={history.onIndexChange}
                                onDelete={() => history.onDelete(history.idx)}
                            />
                            <div className={styles.body}>
                                <div
                                    className={cn(
                                        styles.titleVal,
                                        styles.titleValFull,
                                        "nodrag",
                                        "nowheel",
                                    )}>
                                    {history.values[history.idx]}
                                </div>
                            </div>
                        </>
                    )}

                    <div className={styles.paramsWrap}>
                        <div className={styles.paramsMain}>
                            <NodeParamsPanel
                                node={{ id, data }}
                                edges={edges}
                                resolved={resolved}
                                scenes={scenes}
                                updateNodeParam={updateNodeParam}
                                updateNodeParams={updateNodeParams}
                                setNodePhotos={setNodePhotos}
                                setNodeField={setNodeField}
                                addImageInput={addImageInput}
                                addTextInput={addTextInput}
                                removePinInput={removePinInput}
                                loadPinterestBoards={loadPinterestBoards}
                                loadPinterestPins={loadPinterestPins}
                                executeGraph={executeGraph}
                                outputSceneGen={outputSceneGen}
                                entityPhotoGen={entityPhotoGen}
                            />
                        </div>
                        {RICH_ENTITY_NODE_TYPES.has(data.nodeType) && data.promptPanelOpen && (
                            <div className={styles.promptCol}>
                                <TextAreaField
                                    label="Дополнительное описание"
                                    rows={generatesOwnPhoto ? 4 : 12}
                                    value={(data.params.additionalDescription as string) ?? ""}
                                    onChange={actions.setAdditionalDescription}
                                />
                                {generatesOwnPhoto && (
                                    <TextAreaField
                                        label="Промпт генерации фото"
                                        rows={12}
                                        readOnly
                                        value={
                                            entityPrompt || "Промпт появится здесь после генерации"
                                        }
                                    />
                                )}
                            </div>
                        )}
                        {data.nodeType === "output_scene" && data.promptPanelOpen && (
                            <div className={styles.promptCol}>
                                <TextAreaField
                                    label="Дополнительное описание"
                                    rows={4}
                                    value={(data.params.additionalDescription as string) ?? ""}
                                    onChange={actions.setAdditionalDescription}
                                />
                                <TextAreaField
                                    label={
                                        outputSceneStage === "video"
                                            ? "Составленный промпт (Видео)"
                                            : "Составленный промпт (Картинка)"
                                    }
                                    rows={12}
                                    readOnly
                                    value={
                                        outputScenePrompt ||
                                        "Промпт появится здесь после нажатия «Сгенерировать»"
                                    }
                                />
                            </div>
                        )}
                    </div>

                    {jsonPreview && (
                        <div className={styles.body}>
                            <pre
                                className={cn(
                                    styles.titleVal,
                                    styles.titleValFull,
                                    "nodrag",
                                    "nowheel",
                                )}
                                style={{ whiteSpace: "pre-wrap" }}>
                                {jsonPreview}
                            </pre>
                        </div>
                    )}
                </div>

                <div className={styles.pinColRight}>
                    {data.outputs.map((port) => {
                        const text = `${port.name} (${portTypeLabel(port.type)})`;
                        return (
                            <div key={port.id} className={styles.pinRow}>
                                {data.pinLabelsWide && (
                                    <span
                                        className={cn(styles.pinLabel, styles.pinLabelRight)}
                                        title={text}>
                                        {port.name}
                                    </span>
                                )}
                                <Handle
                                    type="source"
                                    position={Position.Right}
                                    id={port.id}
                                    className={cn(styles.handle, styles.handleRight)}
                                    style={{ background: portColor(port) }}
                                    title={text}
                                />
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
});
