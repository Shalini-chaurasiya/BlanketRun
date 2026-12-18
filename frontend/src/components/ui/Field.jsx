import { CircleAlert } from "lucide-react";

// Label above, control, then a hint, then a message that appears once the
// browser marks the control as invalid. With `htmlFor` the label stays a
// separate element; without it the label wraps the control.
export default function Field({
    label,
    htmlFor,
    hint,
    error,
    className = "",
    children,
}) {
    const Wrapper = htmlFor ? "div" : "label";
    const text = "block text-sm font-semibold text-ink";

    return (
        <Wrapper className={`field block min-w-0 ${className}`}>
            {htmlFor ? (
                <label htmlFor={htmlFor} className={text}>
                    {label}
                </label>
            ) : (
                <span className={text}>{label}</span>
            )}
            {children}
            {hint && (
                <span className="mt-1.5 block text-sm font-normal text-slate">
                    {hint}
                </span>
            )}
            {error && (
                <span className="field-error mt-1.5 items-start gap-1.5 text-sm font-medium text-brick">
                    <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                    {error}
                </span>
            )}
        </Wrapper>
    );
}
