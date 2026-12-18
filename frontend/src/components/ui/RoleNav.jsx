import { useRef } from "react";
import { Ellipsis, House, LogOut, User, X } from "lucide-react";
import { Link } from "react-router-dom";

const row =
    "flex min-h-11 w-full items-center gap-3 border-l-[3px] px-4 py-2 text-left font-medium text-pine " +
    "transition-colors hover:bg-paper disabled:opacity-60 ";

const tab =
    "flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-xs disabled:opacity-60 ";

function SectionButton({ item, active, busy, onPick }) {
    return (
        <button
            type="button"
            disabled={busy}
            aria-pressed={active}
            onClick={() => onPick(item.page)}
            className={
                row +
                (active ? "border-pine bg-paper font-semibold" : "border-transparent")
            }
        >
            <item.icon size={20} aria-hidden="true" className="shrink-0" />
            {item.label}
        </button>
    );
}

// Section navigation for one role.
// groups: [[{ page, label, icon, short }]]; `page` is the value the hooks use.
// tabs: the pages in the phone tab bar. The rest go in the More sheet.
export default function RoleNav({
    label,
    groups,
    tabs,
    page,
    go,
    busy,
    logout,
    logoutDisabled,
    home = false,
}) {
    const sheet = useRef(null);
    const items = groups.flat();
    const rest = items.filter((item) => !tabs.includes(item.page));
    const inRest = rest.some((item) => item.page === page);

    function pickFromSheet(target) {
        sheet.current?.close();
        go(target);
    }

    const account = (
        <>
            {home && (
                <Link to="/" className={row + "border-transparent"}>
                    <House size={20} aria-hidden="true" />
                    Home
                </Link>
            )}
            <Link to="/profile" className={row + "border-transparent"}>
                <User size={20} aria-hidden="true" />
                My profile
            </Link>
            <button
                type="button"
                disabled={logoutDisabled}
                onClick={logout}
                className={row + "border-transparent"}
            >
                <LogOut size={20} aria-hidden="true" />
                Log out
            </button>
        </>
    );

    return (
        <>
            {/* Desktop sidebar */}
            <nav
                aria-label={label}
                className="hidden w-60 shrink-0 flex-col overflow-y-auto border-r border-rule py-5 lg:flex"
            >
                {groups.map((group, index) => (
                    <div
                        key={group[0].page}
                        className={index ? "mt-3 border-t border-rule pt-3" : undefined}
                    >
                        {group.map((item) => (
                            <SectionButton
                                key={item.page}
                                item={item}
                                active={page === item.page}
                                busy={busy}
                                onPick={go}
                            />
                        ))}
                    </div>
                ))}
                <div className="mt-auto pt-6">{account}</div>
            </nav>

            {/* Phone tab bar */}
            <nav
                aria-label={label}
                className="fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden"
            >
                <div className="flex h-14">
                    {tabs.map((target) => {
                        const item = items.find((entry) => entry.page === target);
                        const active = page === target;

                        return (
                            <button
                                key={target}
                                type="button"
                                disabled={busy}
                                aria-pressed={active}
                                onClick={() => go(target)}
                                className={
                                    tab +
                                    (active ? "font-semibold text-pine" : "text-slate")
                                }
                            >
                                <item.icon
                                    size={22}
                                    strokeWidth={active ? 2.5 : 2}
                                    aria-hidden="true"
                                />
                                {item.short || item.label}
                            </button>
                        );
                    })}
                    <button
                        type="button"
                        aria-haspopup="dialog"
                        onClick={() => sheet.current?.showModal()}
                        className={
                            tab + (inRest ? "font-semibold text-pine" : "text-slate")
                        }
                    >
                        <Ellipsis
                            size={22}
                            strokeWidth={inRest ? 2.5 : 2}
                            aria-hidden="true"
                        />
                        More
                    </button>
                </div>
            </nav>

            <dialog
                ref={sheet}
                aria-label="More sections"
                // A click on the dialog element itself is a click on the backdrop
                onClick={(event) => {
                    if (event.target === event.currentTarget) sheet.current?.close();
                }}
                className="mx-0 mb-0 mt-auto w-full max-w-none rounded-t-docket border-t border-rule bg-frost p-0 text-ink backdrop:bg-ink/50 lg:hidden"
            >
                <div className="pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
                    <div className="flex items-center justify-between py-2 pl-5 pr-2">
                        <h2 className="text-lg">More</h2>
                        <button
                            type="button"
                            aria-label="Close"
                            onClick={() => sheet.current?.close()}
                            className="flex size-11 items-center justify-center rounded-control"
                        >
                            <X size={22} aria-hidden="true" />
                        </button>
                    </div>
                    {rest.map((item) => (
                        <SectionButton
                            key={item.page}
                            item={item}
                            active={page === item.page}
                            busy={busy}
                            onPick={pickFromSheet}
                        />
                    ))}
                    <div className="mt-2 border-t border-rule pt-2">{account}</div>
                </div>
            </dialog>
        </>
    );
}
