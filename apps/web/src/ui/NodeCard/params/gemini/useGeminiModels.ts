import { useEffect, useState } from "react";
import { geminiApiClient } from "@/core/api/index.ts";
import type { GeminiModel } from "@/core/api/gemini/dto.ts";

// No fixed list at schema-definition time (see geminiText.schema.ts) — the
// real list is fetched below and the select stays empty/loading until it
// resolves, rather than showing a static fake one first.
export function useGeminiModels(currentModel: string): GeminiModel[] {
    const [models, setModels] = useState<GeminiModel[]>([]);

    useEffect(() => {
        let cancelled = false;
        void geminiApiClient.listModels().then((list) => {
            if (!cancelled) setModels(list);
        });
        return () => {
            cancelled = true;
        };
    }, []);

    if (currentModel && !models.some((m) => m.id === currentModel)) {
        return [{ id: currentModel, displayName: currentModel }, ...models];
    }
    return models;
}
