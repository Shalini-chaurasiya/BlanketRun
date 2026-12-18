import { Link } from "react-router-dom";

const variants = {
    primary: "bg-night text-paper hover:bg-night-line",
    // For claiming a pickup, and for the main action on a night surface
    claim: "bg-marigold text-ink hover:brightness-95",
    secondary: "border border-night bg-paper text-night hover:bg-night-tint",
    quiet: "text-night underline-offset-4 hover:underline",
    danger: "text-brick underline-offset-4 hover:underline",
    // For night surfaces
    paper: "bg-paper text-night hover:bg-fog",
    quietOnNight: "text-paper underline-offset-4 hover:underline",
    night: "border border-mist/60 bg-night/40 text-paper hover:bg-night-line",
};

const padding = {
    quiet: "px-2",
    danger: "px-2",
    quietOnNight: "px-2",
};

// Renders a button, a router link (`to`) or a plain link (`href`).
// While loading, the label keeps its space so the width does not jump.
export default function Button({
    variant = "primary",
    icon: Icon,
    loading = false,
    loadingLabel = "Working…",
    disabled,
    to,
    href,
    className = "",
    children,
    ...rest
}) {
    const classes =
        "relative inline-flex min-h-11 items-center justify-center gap-2 rounded-control py-2.5 " +
        "text-center text-base font-semibold transition-colors duration-150 " +
        "disabled:opacity-50 disabled:no-underline " +
        `${padding[variant] || "px-5"} ${variants[variant]} ${className}`;

    const label = (
        <>
            {Icon && <Icon size={18} aria-hidden="true" className="shrink-0" />}
            {children}
        </>
    );

    if (to) {
        return (
            <Link to={to} className={classes} {...rest}>
                {label}
            </Link>
        );
    }

    if (href) {
        return (
            <a href={href} className={classes} {...rest}>
                {label}
            </a>
        );
    }

    return (
        <button
            className={classes}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            {...rest}
        >
            {loading ? (
                <>
                    <span className="invisible inline-flex items-center gap-2">
                        {label}
                    </span>
                    <span className="absolute inset-0 flex items-center justify-center">
                        <span
                            aria-hidden="true"
                            className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                        />
                        <span className="sr-only">{loadingLabel}</span>
                    </span>
                </>
            ) : (
                label
            )}
        </button>
    );
}
