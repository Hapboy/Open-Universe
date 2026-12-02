import type { GenerationHistoryState } from "@/types.ts";
import type { GeminiModel } from "@/core/api/gemini/dto.ts";

// Shared by every Gemini component with a wirable prompt/query-style field:
// when that pin is wired, prefer the currently-selected history entry's
// captured resolved value (see useGraphExecution.ts's WIRABLE_FIELD /
// persistGeneratedOutputs) over the live edge value, so scrubbing the
// history nav back to an older generation shows the text that actually
// produced it rather than whatever the upstream node currently says. At the
// latest generation (or before any generation), there's no "history" to
// prefer — live value is correct. `fieldKey` is "prompt" everywhere except
// GeminiVisionParams, whose wirable field is "query".
export function wiredFieldDisplayValue(
    generation: GenerationHistoryState | undefined,
    liveValue: unknown,
    fieldKey: string,
): unknown {
    const { history = [], idx, paramsHistory = {} } = generation ?? {};
    const isViewingHistory = idx !== undefined && idx < history.length - 1;
    if (!isViewingHistory) return liveValue;
    const historicalValue = paramsHistory[history[idx]]?.[fieldKey];
    return historicalValue !== undefined ? historicalValue : liveValue;
}

export function modelOptions(models: readonly GeminiModel[]) {
    return models.map((m) => ({ value: m.id, label: m.displayName ?? m.id }));
}

// Vertex AI "Enterprise" mode is required for these fields, and the SDK only
// supports Vertex auth (project/location/service-account) on Node runtimes —
// it's ignored in the browser. This app has no backend yet, so these stay
// disabled until one exists to proxy Vertex calls.
export const ENTERPRISE_ONLY_HINT =
    "Доступно только через backend с Vertex AI Enterprise — пока не поддерживается в этом браузерном приложении";
