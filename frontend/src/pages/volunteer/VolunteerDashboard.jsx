import { useAuth } from "../../context/AuthContext.jsx";
import usePickups from "../../hooks/usePickups.js";
import VolunteerNavbar from "../../components/volunteer/VolunteerNavbar.jsx";
import VolunteerSidebar from "../../components/volunteer/VolunteerSidebar.jsx";
import PickupCard from "../../components/volunteer/PickupCard.jsx";
import { panel } from "../../components/dashboard/dashboardStyles.js";

const sections = {
    "Available Pickups": ["available"],
    "My Pickups": ["claimed"],
    "Active Deliveries": ["collected"],
    "Delivery History": ["delivered", "confirmed", "cancelled", "returned"],
};

const activeStatuses = ["available", "claimed", "collected"];

export default function VolunteerDashboard() {
    const { user, logout } = useAuth();
    return <Workspace key={user.userId} user={user} logout={logout} />;
}

function Workspace({ user, logout }) {
    const {
        page,
        go,
        rows,
        loading,
        error,
        busy,
        refresh,
        advance,
    } = usePickups();
    const dashboard = page === "Dashboard";
    const visible = dashboard
        ? rows.filter((row) => activeStatuses.includes(row.status))
        : rows.filter((row) => (sections[page] || []).includes(row.status));
    const updates = rows
        .filter((row) => row.updated)
        .sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated));

    return (
        <div className="flex h-dvh flex-col overflow-hidden bg-[#faf8f1] text-[#073e30]">
            <VolunteerNavbar go={go} busy={busy} />
            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
                <VolunteerSidebar
                    page={page}
                    go={go}
                    logout={logout}
                    busy={busy}
                />
                <main className="min-h-0 min-w-0 flex-1 space-y-6 overflow-y-auto overscroll-y-contain p-5 lg:p-9">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h1 className="text-3xl font-bold">
                            {dashboard ? `Welcome, ${user.name}` : page}
                        </h1>
                        <button
                            className="underline"
                            onClick={refresh}
                            disabled={loading || busy}
                        >
                            Refresh
                        </button>
                    </div>

                    {error ? (
                        <p role="alert" className={panel}>
                            {error}
                        </p>
                    ) : loading ? (
                        <p role="status">Loading pickups…</p>
                    ) : (
                        <>
                            {dashboard && (
                                <>
                                    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                                        {Object.entries(sections).map(
                                            ([title, statuses]) => (
                                                <button
                                                    key={title}
                                                    onClick={() => go(title)}
                                                    className={
                                                        panel +
                                                        " text-left hover:border-emerald-700"
                                                    }
                                                >
                                                    <strong className="mb-2 block text-3xl">
                                                        {
                                                            rows.filter((row) =>
                                                                statuses.includes(
                                                                    row.status,
                                                                ),
                                                            ).length
                                                        }
                                                    </strong>
                                                    {title}
                                                </button>
                                            ),
                                        )}
                                    </div>
                                    <h2 className="text-xl font-semibold">
                                        Pickups and deliveries
                                    </h2>
                                </>
                            )}

                            {page === "Notifications" ? (
                                <section className={panel}>
                                    <h2 className="mb-3 font-bold">
                                        Latest pickup updates
                                    </h2>
                                    {!updates.length && <p>No updates yet.</p>}
                                    {updates.map((row) => (
                                        <p
                                            className="border-t border-stone-200 py-3"
                                            key={row.id}
                                        >
                                            {row.item} · {row.status} · {row.updated}
                                        </p>
                                    ))}
                                </section>
                            ) : (
                                <section className="grid gap-5 xl:grid-cols-2">
                                    {visible.map((row) => (
                                        <PickupCard
                                            key={row.id}
                                            row={row}
                                            advance={advance}
                                            busy={busy}
                                        />
                                    ))}
                                    {!visible.length && (
                                        <p className={panel}>
                                            No pickups in this view yet.
                                        </p>
                                    )}
                                </section>
                            )}
                        </>
                    )}
                </main>
            </div>
        </div>
    );
}
