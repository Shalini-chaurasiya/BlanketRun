// What needs the user now: one plain sentence and one link per item.
// items: [{ id, text, action: { label, onClick, disabled } }]
export default function NeedsAction({
    title = "Needs you now",
    items,
    footer,
    ...rest
}) {
    if (!items.length) return null;

    return (
        <section
            className="rounded-panel border border-l-4 border-rule border-l-brick bg-paper px-5 py-4"
            {...rest}
        >
            <h2 className="text-lg">{title}</h2>
            <ul className="mt-1 divide-y divide-rule">
                {items.map(({ id, text, action }) => (
                    <li
                        key={id}
                        className="flex flex-col items-start gap-x-6 py-1.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                        <p className="max-w-[70ch] py-1.5">{text}</p>
                        {action && (
                            <button
                                type="button"
                                disabled={action.disabled}
                                onClick={action.onClick}
                                className="min-h-11 shrink-0 text-left font-semibold text-brick underline underline-offset-4 disabled:opacity-50"
                            >
                                {action.label}
                            </button>
                        )}
                    </li>
                ))}
            </ul>
            {footer}
        </section>
    );
}
