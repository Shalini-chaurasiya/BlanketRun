// Paper surface with a hairline border. Optional header row.
export default function Panel({
    as: Tag = "section",
    title,
    action,
    className = "",
    children,
    ...rest
}) {
    return (
        <Tag
            className={`rounded-panel border border-rule bg-paper p-5 lg:p-7 ${className}`}
            {...rest}
        >
            {(title || action) && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    {title && <h2 className="text-xl">{title}</h2>}
                    {action}
                </div>
            )}
            {children}
        </Tag>
    );
}
