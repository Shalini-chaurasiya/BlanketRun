import { useAuth } from "../../context/AuthContext.jsx";
import usePickups from "../../hooks/usePickups.js";
import useHomePickups from "../../hooks/useHomePickups.js";
import VolunteerNavbar from "../../components/volunteer/VolunteerNavbar.jsx";
import VolunteerSidebar from "../../components/volunteer/VolunteerSidebar.jsx";
import PickupCard from "../../components/volunteer/PickupCard.jsx";
import HomePickupBoard from "../../components/volunteer/HomePickupBoard.jsx";
import { panel } from "../../components/dashboard/dashboardStyles.js";

const sections = {
    "Available Pickups": ["available"],
    "My Pickups": ["claimed"],
    "Active Deliveries": ["collected"],
    "Delivery History": [
        "delivered",
        "confirmed",
        "cancelled",
        "return_pending",
        "returned",
    ],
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
        loadAlternatives,
    } = usePickups();
    const homePickups = useHomePickups();
    const dashboard = page === "Dashboard";
    const isHomePickupPage = page === "Home Pickups";
    const pageLoading = isHomePickupPage ? homePickups.loading : loading;
    const pageError = isHomePickupPage ? homePickups.error : error;
    const pageBusy = busy || homePickups.busy;
    const pageRefresh = isHomePickupPage ? homePickups.refresh : refresh;
    const visible = dashboard
        ? rows.filter((row) => activeStatuses.includes(row.status))
        : rows.filter((row) => (sections[page] || []).includes(row.status));
    const updates = rows
        .filter((row) => row.updated)
        .sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated));
    const requirementChanges = rows.filter((row) => row.needsReview);

    return (
        <div className="flex h-dvh flex-col overflow-hidden bg-[#faf8f1] text-[#073e30]">
            <VolunteerNavbar go={go} busy={busy} />
            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
                <VolunteerSidebar
                    page={page}
                    go={go}
                    logout={logout}
                    busy={pageBusy}
                />
                <main className="min-h-0 min-w-0 flex-1 space-y-6 overflow-y-auto overscroll-y-contain p-5 lg:p-9">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h1 className="text-3xl font-bold">
                            {dashboard ? `Welcome, ${user.name}` : page}
                        </h1>
                        <button
                            className="underline"
                            onClick={pageRefresh}
                            disabled={pageLoading || pageBusy}
                        >
                            Refresh
                        </button>
                    </div>

                    {pageError ? (
                        <p role="alert" className={panel}>
                            {pageError}
                        </p>
                    ) : pageLoading ? (
                        <p role="status">Loading pickups…</p>
                    ) : (
                        <>
                            {dashboard && (
                                <>
                                    {requirementChanges.length > 0 && (
                                        <section
                                            role="alert"
                                            className={
                                                panel +
                                                " border-amber-400 bg-amber-50 text-amber-950"
                                            }
                                        >
                                            <h2 className="font-bold">
                                                Shelter requirements changed
                                            </h2>
                                            {requirementChanges.map((row) => (
                                                <p key={row.id} className="mt-2">
                                                    {row.shelter} needs {row.currentNeed}{" "}
                                                    {row.item} now; {row.excessQuantity}{" "}
                                                    excess items need reassignment or a
                                                    centre return.
                                                </p>
                                            ))}
                                            <button
                                                className="mt-3 underline"
                                                onClick={() =>
                                                    go("Active Deliveries")
                                                }
                                            >
                                                Review in-transit deliveries
                                            </button>
                                        </section>
                                    )}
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
                                    <button
                                        onClick={() => go("Home Pickups")}
                                        className={
                                            panel +
                                            " w-full text-left hover:border-emerald-700"
                                        }
                                    >
                                        <strong className="mb-2 block text-3xl">
                                            {
                                                homePickups.rows.filter(
                                                    (row) =>
                                                        row.pickupStatus === "Available",
                                                ).length
                                            }
                                        </strong>
                                        Available home pickups
                                    </button>
                                    <h2 className="text-xl font-semibold">
                                        Pickups and deliveries
                                    </h2>
                                </>
                            )}

                            {isHomePickupPage ? (
                                <HomePickupBoard
                                    rows={homePickups.rows}
                                    loading={homePickups.loading}
                                    error={homePickups.error}
                                    busy={homePickups.busy}
                                    refresh={homePickups.refresh}
                                    advance={homePickups.advance}
                                />
                            ) : page === "Notifications" ? (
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
                                            busy={pageBusy}
                                            loadAlternatives={loadAlternatives}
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
