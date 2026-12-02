import { useEffect, useState } from "react";
import { ApiError } from "@hayverse/api-client";
import { useUserContext } from "@/store/contexts/UserContext.tsx";
import { useToastContext } from "@/store/contexts/ToastContext.tsx";
import { hayverseApiClient } from "@/core/api/hayverse/client.ts";

// Connect/disconnect the user's Pinterest account. The OAuth flow runs in a
// popup (app/pinterest/callback/) that reports back via postMessage.
export function usePinterestIntegration() {
    const { showToast } = useToastContext();
    const { pinterestStatus, refreshPinterestStatus } = useUserContext();
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        function onMessage(event: MessageEvent) {
            if (event.origin !== window.location.origin) return;
            if ((event.data as { type?: string })?.type !== "pinterest-oauth") return;
            const { status: result } = event.data as { status: "success" | "error" };
            showToast(
                result === "success" ? "Pinterest подключён!" : "Не удалось подключить Pinterest.",
            );
            refreshPinterestStatus();
        }
        window.addEventListener("message", onMessage);
        return () => window.removeEventListener("message", onMessage);
    }, [refreshPinterestStatus, showToast]);

    const connect = async () => {
        setBusy(true);
        try {
            const { url } = await hayverseApiClient.pinterest.getAuthorizeUrl();
            window.open(url, "pinterest-oauth", "width=600,height=700");
        } catch (e) {
            showToast(
                e instanceof ApiError && e.status === 501
                    ? "Pinterest не настроен на сервере."
                    : "Не удалось начать подключение к Pinterest.",
            );
        } finally {
            setBusy(false);
        }
    };

    const disconnect = async () => {
        setBusy(true);
        try {
            await hayverseApiClient.pinterest.disconnect();
            showToast("Pinterest отключён.");
            refreshPinterestStatus();
        } catch {
            showToast("Не удалось отключить Pinterest.");
        } finally {
            setBusy(false);
        }
    };

    return { pinterestStatus, busy, connect, disconnect };
}
