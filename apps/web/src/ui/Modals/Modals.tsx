import { useState } from "react";
import cn from "classnames";
import { useUserContext } from "@/store/contexts/UserContext.tsx";
import { useModalContext } from "@/store/contexts/ModalContext.tsx";
import { useSignupForm } from "@/ui/Modals/hooks/useSignupForm.ts";
import { useLoginForm } from "@/ui/Modals/hooks/useLoginForm.ts";
import { usePinterestIntegration } from "@/ui/Modals/hooks/usePinterestIntegration.ts";
import { TextField } from "@/ui/components/TextField/TextField.tsx";
import { Button } from "@/ui/components/Button/Button.tsx";
import styles from "@/ui/Modals/Modals.module.css";

function sideColor(side: string): string {
    if (side === "urvakan") return "var(--color-node-higgsfield)";
    if (side === "rambalkoshe") return "var(--color-node-util)";
    return "var(--color-node-scene)";
}

export function Modals() {
    const { modalType, closeModal, openModal } = useModalContext();

    return (
        <>
            {modalType === "signup" && (
                <SignupModal onClose={closeModal} onSwitchToLogin={() => openModal("login")} />
            )}
            {modalType === "login" && (
                <LoginModal onClose={closeModal} onSwitchToSignup={() => openModal("signup")} />
            )}
            {modalType === "profile" && <ProfileModal onClose={closeModal} />}
        </>
    );
}

// ── Signup / Login ──────────────────────────────────────────────────────────────

function SignupModal({
    onClose,
    onSwitchToLogin,
}: {
    onClose: () => void;
    onSwitchToLogin: () => void;
}) {
    const form = useSignupForm(onClose);

    return (
        <div className={styles.modal}>
            <div className={styles.sheet}>
                <div className={styles.sheetH}>
                    <h2>Регистрация</h2>
                </div>
                <div className={styles.sheetBody}>
                    <TextField
                        label="Имя пользователя"
                        value={form.username}
                        onChange={form.setUsername}
                        placeholder="Введите имя пользователя..."
                        autoFocus
                    />
                    <TextField
                        label="Пароль"
                        type="password"
                        value={form.password}
                        onChange={form.setPassword}
                        placeholder="Придумайте пароль..."
                    />
                    <TextField
                        label="Имя"
                        value={form.firstName}
                        onChange={form.setFirstName}
                        placeholder="Ваше имя..."
                    />
                    <TextField
                        label="Фамилия (необязательно)"
                        value={form.lastName}
                        onChange={form.setLastName}
                        placeholder="Ваша фамилия..."
                    />
                    <br />
                    <Button variant="primary" onClick={() => void form.submit()}>
                        Зарегистрироваться
                    </Button>
                    <button className={styles.switchLink} onClick={onSwitchToLogin}>
                        Уже есть аккаунт? Войти
                    </button>
                </div>
            </div>
        </div>
    );
}

function LoginModal({
    onClose,
    onSwitchToSignup,
}: {
    onClose: () => void;
    onSwitchToSignup: () => void;
}) {
    const form = useLoginForm(onClose);

    return (
        <div className={styles.modal}>
            <div className={styles.sheet}>
                <div className={styles.sheetH}>
                    <h2>Вход</h2>
                </div>
                <div className={styles.sheetBody}>
                    <TextField
                        label="Имя пользователя"
                        value={form.username}
                        onChange={form.setUsername}
                        placeholder="Введите имя пользователя..."
                        autoFocus
                    />
                    <TextField
                        label="Пароль"
                        type="password"
                        value={form.password}
                        onChange={form.setPassword}
                        placeholder="Введите пароль..."
                    />
                    <br />
                    <Button variant="primary" onClick={() => void form.submit()}>
                        Войти
                    </Button>
                    <button className={styles.switchLink} onClick={onSwitchToSignup}>
                        Нет аккаунта? Зарегистрироваться
                    </button>
                </div>
            </div>
        </div>
    );
}

// ── Profile ───────────────────────────────────────────────────────────────────

const PROFILE_TABS = [
    { key: "personal", label: "Личные данные" },
    { key: "team", label: "Команда" },
    { key: "integrations", label: "Интеграции" },
] as const;
type ProfileTab = (typeof PROFILE_TABS)[number]["key"];

function ProfileModal({ onClose }: { onClose: () => void }) {
    const [tab, setTab] = useState<ProfileTab>("personal");

    return (
        <div className={styles.modal}>
            <div className={styles.sheet}>
                <div className={styles.sheetH}>
                    <h2>Профиль</h2>
                    <button className={styles.x} onClick={onClose}>
                        <i className="ti ti-x" />
                    </button>
                </div>
                <div className={styles.tabRow}>
                    {PROFILE_TABS.map((t) => (
                        <button
                            key={t.key}
                            className={cn(styles.tabBtn, tab === t.key && styles.tabBtnActive)}
                            onClick={() => setTab(t.key)}>
                            {t.label}
                        </button>
                    ))}
                </div>
                <div className={styles.sheetBody}>
                    {tab === "personal" && <PersonalDetailsTab />}
                    {tab === "team" && <TeamTab />}
                    {tab === "integrations" && <IntegrationsTab />}
                </div>
            </div>
        </div>
    );
}

function PersonalDetailsTab() {
    const { currentUser } = useUserContext();

    if (!currentUser) {
        return <p className={styles.sub}>Вы не авторизованы.</p>;
    }

    return (
        <div className={styles.devList}>
            <div className={styles.statRow}>
                <span>Имя пользователя</span>
                <strong>{currentUser.username}</strong>
            </div>
            <div className={styles.statRow}>
                <span>Имя</span>
                <strong>{currentUser.firstName}</strong>
            </div>
            {currentUser.lastName && (
                <div className={styles.statRow}>
                    <span>Фамилия</span>
                    <strong>{currentUser.lastName}</strong>
                </div>
            )}
            <div className={styles.statRow}>
                <span>Роль</span>
                <strong>{currentUser.role}</strong>
            </div>
        </div>
    );
}

function TeamTab() {
    const { team } = useUserContext();

    return (
        <div className={styles.devList}>
            {team.map((dev, i) => (
                <div key={i} className={styles.devItem}>
                    <div className={styles.devAvatar} style={{ background: sideColor(dev.side) }}>
                        {dev.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className={styles.devInfo}>
                        <div className={styles.devName}>{dev.name}</div>
                        <div className={styles.devChar}>
                            Персонаж: {dev.charName} · Роль: {dev.role}
                        </div>
                    </div>
                    <div className={cn(styles.devBadge, styles[dev.side])}>
                        {dev.side.toUpperCase()}
                    </div>
                </div>
            ))}
        </div>
    );
}

// ── Integrations ──────────────────────────────────────────────────────────────

function IntegrationsTab() {
    const { pinterestStatus, busy, connect, disconnect } = usePinterestIntegration();

    if (!pinterestStatus) {
        return <p className={styles.sub}>Загрузка...</p>;
    }

    return (
        <div className={styles.devList}>
            <p className={styles.sub}>
                Подключите свой аккаунт Pinterest, чтобы видеть свои доски и пины в узлах графа.
            </p>
            {pinterestStatus.connected ? (
                <>
                    <div className={styles.statRow}>
                        <span>Pinterest</span>
                        <strong>{pinterestStatus.pinterestUsername ?? "Подключено"}</strong>
                    </div>
                    <Button variant="primary" onClick={() => void disconnect()} loading={busy}>
                        Отключить
                    </Button>
                </>
            ) : (
                <Button variant="primary" onClick={() => void connect()} loading={busy}>
                    Подключить Pinterest
                </Button>
            )}
        </div>
    );
}
