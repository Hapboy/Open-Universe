import { Switch } from "@/ui/components/Switch/Switch.tsx";

export function InFrameToggle({
    value,
    onChange,
}: {
    value: boolean;
    onChange: (v: boolean) => void;
}) {
    return <Switch label="в кадре" value={value} onChange={onChange} />;
}
