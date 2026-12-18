import Count from "./Count.jsx";

// A count with a plain label. With onClick it becomes a button.
export default function StatTile({
    label,
    value,
    icon: Icon,
    onClick,
    className = "",
    ...rest
}) {
    const Tag = onClick ? "button" : "div";

    return (
        <Tag
            type={onClick ? "button" : undefined}
            onClick={onClick}
            className={
                "flex min-w-0 flex-col gap-2 rounded-panel border border-rule bg-paper p-3 text-left sm:p-4 " +
                (onClick ? "transition-colors hover:border-pine " : "") +
                className
            }
            {...rest}
        >
            <strong className="numeral text-3xl">
                <Count value={value} />
            </strong>
            <span className="flex items-center gap-1.5 text-sm leading-tight text-slate">
                {Icon && (
                    <Icon
                        size={16}
                        aria-hidden="true"
                        className="hidden shrink-0 sm:block"
                    />
                )}
                {label}
            </span>
        </Tag>
    );
}
