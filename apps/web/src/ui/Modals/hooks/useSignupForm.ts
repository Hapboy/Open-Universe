import { useState } from "react";
import { useUserContext } from "@/store/contexts/UserContext.tsx";
import { useToastContext } from "@/store/contexts/ToastContext.tsx";

export function useSignupForm(onSuccess: () => void) {
    const { signUp } = useUserContext();
    const { showToast } = useToastContext();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");

    const submit = async () => {
        const result = await signUp({
            username,
            password,
            firstName,
            lastName: lastName.trim() || undefined,
        });
        if (!result.ok) {
            showToast(result.error);
            return;
        }
        showToast(`Добро пожаловать, ${firstName.trim()}!`);
        onSuccess();
    };

    return {
        username,
        setUsername,
        password,
        setPassword,
        firstName,
        setFirstName,
        lastName,
        setLastName,
        submit,
    };
}
