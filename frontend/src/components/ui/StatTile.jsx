import Count from "./Count.jsx";

// A count with a plain label, for a tileStrip. With onClick it becomes a button.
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
                "flex min-w-0 flex-col gap-1.5 border-b-4 border-transparent bg-paper px-3 pb-2 pt-3 text-left -outline-offset-2 sm:px-5 sm:pb-3 sm:pt-4 " +
                (onClick ? "transition-colors hover:border-marigold " : "") +
                className
            }
            {...rest}
        >
            <strong className="numeral text-3xl sm:text-4xl">
                <Count value={value} />
            </strong>
            <span className="flex items-center gap-1.5 text-sm leading-tight text-slate">
                {Icon && (
                    <Icon
                        size={16}
                        aria-hidden="true"
                        className="hidden shrink-0 text-marigold-ink sm:block"
                    />
                )}
                {label}
            </span>
        </Tag>
    );
}
