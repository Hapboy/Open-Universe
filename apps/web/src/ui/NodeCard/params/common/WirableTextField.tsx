import type { NodeRef } from "@/types.ts";
import { Textarea } from "@/ui/components/Textarea/Textarea.tsx";
import styles from "@/styles/shared.module.css";
import type { NodeParamsProps } from "@/ui/NodeCard/params/common/types.ts";

// Renders a "Промпт"-style field that shows a plain editable input when its
// source input pin is unwired, or a disabled input mirroring the live
// resolved value from the connected node when it's wired.
//
// The unwired branch defaults to the same defaultValue/onBlur pattern every
// other param field used to use — pass `value`/`onChange` (e.g. from an RHF
// `Controller`) to make it fully controlled instead, so it can't go stale
// after an out-of-band store update (see useNodeParamsForm.ts).
export function WirableTextField({
    label,
    node,
    paramKey,
    params,
    wired,
    liveValue,
    updateNodeParam,
    value,
    onChange,
}: {
    label: string;
    node: NodeRef;
    paramKey: string;
    params: Record<string, unknown>;
    wired: boolean;
    liveValue: unknown;
    updateNodeParam: NodeParamsProps["updateNodeParam"];
    value?: string;
    onChange?: (value: string) => void;
}) {
    return (
        <div className={styles.fld}>
            <span>{label}</span>
            <Textarea
                key={wired ? "wired" : "editable"}
                rows={6}
                disabled={wired}
                {...(wired
                    ? { value: (liveValue as string) ?? "" }
                    : value !== undefined
                      ? { value, onChange: (e) => onChange?.(e.target.value) }
                      : { defaultValue: params[paramKey] as string })}
                onBlur={(e) => {
                    if (!wired) updateNodeParam(node.id, paramKey, e.target.value);
                }}
            />
            {wired && (
                <p className={styles.hint}>
                    Подключено к входному пину — значение задаётся источником
                </p>
            )}
        </div>
    );
}
