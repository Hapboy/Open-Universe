import { useState } from "react";
import { useUserContext } from "@/store/contexts/UserContext.tsx";
import { useToastContext } from "@/store/contexts/ToastContext.tsx";

export function useLoginForm(onSuccess: () => void) {
    const { logIn } = useUserContext();
    const { showToast } = useToastContext();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");

    const submit = async () => {
        const result = await logIn(username, password);
        if (!result.ok) {
            showToast(result.error);
            return;
        }
        onSuccess();
    };

    return { username, setUsername, password, setPassword, submit };
}
