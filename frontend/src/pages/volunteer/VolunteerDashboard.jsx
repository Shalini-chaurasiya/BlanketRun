import { useAuth } from "../../context/AuthContext.jsx";
import usePickups from "../../hooks/usePickups.js";
import useHomePickups from "../../hooks/useHomePickups.js";
import useLiveRefresh from "../../hooks/useLiveRefresh.js";
import NotificationPanel from "../../components/notifications/NotificationPanel.jsx";
import VolunteerNavbar from "../../components/volunteer/VolunteerNavbar.jsx";
import VolunteerSidebar from "../../components/volunteer/VolunteerSidebar.jsx";
import PickupCard from "../../components/volunteer/PickupCard.jsx";
import HomePickupBoard from "../../components/volunteer/HomePickupBoard.jsx";
import { panel } from "../../components/dashboard/dashboardStyles.js";
import AppShell from "../../components/ui/AppShell.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";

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
        "reassigned",
    ],
};

// What each page is called and what it is for.
const headings = {
    Dashboard: {
        description: "Pick up from a centre, deliver to a shelter.",
    },
    "Available Pickups": {
        title: "Available pickups",
        description: "Shelter needs that a centre can fill right now.",
    },
    "Home Pickups": {
        title: "Home pickups",
        description: "Donations to collect from homes and bring to a centre.",
    },
    "My Pickups": {
        title: "My pickups",
        description: "Claimed by you and waiting at the centre.",
    },
    "Active Deliveries": {
        title: "Active deliveries",
        description: "In your vehicle, on the way to a shelter.",
    },
    "Delivery History": {
        title: "Delivery history",
        description: "Delivered, returned and cancelled pickups.",
    },
    Notifications: {
        title: "Notifications",
        description: "Changes to your pickups and deliveries.",
    },
};

// New shelter needs and home pickups are open to every volunteer, so nobody
// is notified about them. This board is the one screen that also polls.
const BOARD_POLL_MS = 60000;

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
        sync,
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
    useLiveRefresh(
        () => {
            sync();
            homePickups.sync();
        },
        { paused: pageBusy, pollMs: BOARD_POLL_MS },
    );
    const visible = dashboard
        ? rows.filter((row) => activeStatuses.includes(row.status))
        : rows.filter((row) => (sections[page] || []).includes(row.status));
    const requirementChanges = rows.filter((row) => row.needsReview);

    return (
        <AppShell
            bar={<VolunteerNavbar go={go} busy={busy} />}
            nav={
                <VolunteerSidebar
                    page={page}
                    go={go}
                    logout={logout}
                    busy={pageBusy}
                />
            }
        >
            <PageHeader
                title={dashboard ? `Welcome, ${user.name}` : headings[page].title}
                description={headings[page].description}
                source={isHomePickupPage ? homePickups.rows : rows}
                live={!pageLoading && !pageError}
                onRefresh={pageRefresh}
                refreshDisabled={pageLoading || pageBusy}
            />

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
                                <NotificationPanel go={go} />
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
        </AppShell>
    );
}
