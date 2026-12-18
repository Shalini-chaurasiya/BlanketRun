import { ClipboardList, House, Package, PackageCheck, Truck } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import usePickups from "../../hooks/usePickups.js";
import useHomePickups from "../../hooks/useHomePickups.js";
import useLiveRefresh from "../../hooks/useLiveRefresh.js";
import NotificationPanel from "../../components/notifications/NotificationPanel.jsx";
import VolunteerNavbar from "../../components/volunteer/VolunteerNavbar.jsx";
import VolunteerSidebar from "../../components/volunteer/VolunteerSidebar.jsx";
import PickupCard from "../../components/volunteer/PickupCard.jsx";
import HomePickupBoard from "../../components/volunteer/HomePickupBoard.jsx";
import AppShell from "../../components/ui/AppShell.jsx";
import Button from "../../components/ui/Button.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import ErrorNote from "../../components/ui/ErrorNote.jsx";
import NeedsAction from "../../components/ui/NeedsAction.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import RefusedDocket from "../../components/ui/RefusedDocket.jsx";
import {
    DocketSkeletons,
    LoadingBlocks,
    TileSkeletons,
} from "../../components/ui/Skeleton.jsx";
import StatTile from "../../components/ui/StatTile.jsx";
import { tileStrip } from "../../components/ui/styles.js";
import useClaimOutcome from "../../components/ui/claimOutcome.js";
import { itemCount } from "../../components/ui/format.js";
import useNow from "../../components/ui/useNow.js";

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

// Short tile labels for the sections above.
const tiles = {
    "Available Pickups": ["Available", ClipboardList],
    "My Pickups": ["My pickups", Package],
    "Active Deliveries": ["In transit", Truck],
    "Delivery History": ["Done", PackageCheck],
};

const tileRow = tileStrip + "grid-cols-4 lg:grid-cols-5";

const nothingAvailable = {
    text: "No pickups near you yet. New ones appear here as centres add stock.",
    target: "Home Pickups",
    action: "See home pickups",
};

// What an empty list says, and where to go from there.
const emptyStates = {
    Dashboard: nothingAvailable,
    "Available Pickups": nothingAvailable,
    "My Pickups": {
        text: "You have not claimed a pickup. Claim one and it waits here until you collect it.",
        target: "Available Pickups",
        action: "See available pickups",
    },
    "Active Deliveries": {
        text: "Nothing is in your vehicle. Collected pickups show up here.",
        target: "My Pickups",
        action: "See my pickups",
    },
    "Delivery History": {
        text: "No finished deliveries yet.",
        target: "Available Pickups",
        action: "See available pickups",
    },
};

const EXPIRING_MINUTES = 5;

// New shelter needs and home pickups are open to every volunteer, so nobody
// is notified about them. This board is the one screen that also polls.
const BOARD_POLL_MS = 60000;

const activeStatuses = ["available", "claimed", "collected"];

export default function VolunteerDashboard() {
    const { user, logout } = useAuth();
    return <Workspace key={user.userId} user={user} logout={logout} />;
}

// Claims that are about to run out, and requirements that changed.
function VolunteerAlerts({ rows, changes, go }) {
    const now = useNow(15000);
    const openMyPickups = {
        label: "Open my pickups",
        onClick: () => go("My Pickups"),
    };

    // Claims without an expiry time give NaN here and are left out.
    const expiring = rows
        .filter((row) => row.status === "claimed")
        .map((row) => ({
            row,
            minutes: Math.ceil((Date.parse(row.claimExpiresAt) - now) / 60000),
        }))
        .filter(({ minutes }) => minutes < EXPIRING_MINUTES);

    const items = [
        ...expiring.map(({ row, minutes }) => {
            const load = `${itemCount(row.quantity, row.itemType, row.itemName)} for ${row.shelter}`;
            return {
                id: `expiring-${row.id}`,
                text:
                    minutes > 0
                        ? `Collect ${load} within ${minutes} min or it goes back to stock.`
                        : `Time is up for ${load}. Mark it as collected now, or it goes back to stock.`,
                action: openMyPickups,
            };
        }),
        ...changes.map((row) => ({
            id: `changed-${row.id}`,
            text:
                `${row.shelter} changed its requirement. It now needs ${itemCount(row.currentNeed, row.itemType, row.itemName)}, so you have ${row.excessQuantity} too many. ` +
                (row.status === "claimed"
                    ? "Cancel the claim, then claim the new quantity."
                    : "Send the extra to another shelter or back to the centre."),
            action: row.status === "claimed" ? openMyPickups : undefined,
        })),
    ];

    return (
        <NeedsAction
            role="alert"
            items={items}
            footer={
                changes.length > 0 && (
                    <button
                        type="button"
                        className="min-h-11 font-semibold text-brick underline underline-offset-4"
                        onClick={() => go("Active Deliveries")}
                    >
                        Review in-transit deliveries
                    </button>
                )
            }
        />
    );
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
    const claim = useClaimOutcome(advance);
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
    const availableHome = homePickups.rows.filter(
        (row) => row.pickupStatus === "Available",
    ).length;
    const empty = emptyStates[page] || emptyStates.Dashboard;

    // After a refused claim the list reloads, and the pickup may be gone from
    // it. Then a copy of it carries the reason.
    const refusedIsListed = visible.some(
        (row) => row.id === claim.refusal?.row.id,
    );
    const refusedDocket = claim.refusal &&
        (dashboard || page === "Available Pickups") && (
            <RefusedDocket
                row={claim.refusal.row}
                message={claim.refusal.message}
                onDismiss={claim.clearRefusal}
            />
        );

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
            header={
                <PageHeader
                    scene="volunteer"
                    title={dashboard ? `Welcome, ${user.name}` : headings[page].title}
                    description={headings[page].description}
                    source={isHomePickupPage ? homePickups.rows : rows}
                    live={!pageLoading && !pageError}
                    onRefresh={pageRefresh}
                    refreshDisabled={pageLoading || pageBusy}
                />
            }
        >
            {pageError ? (
                <ErrorNote>{pageError}</ErrorNote>
            ) : pageLoading ? (
                <LoadingBlocks label="Loading pickups…" className="space-y-6">
                    {dashboard && <TileSkeletons count={4} className={tileRow} />}
                    <DocketSkeletons />
                </LoadingBlocks>
            ) : (
                <>
                    {dashboard && (
                        <>
                            <VolunteerAlerts
                                rows={rows}
                                changes={requirementChanges}
                                go={go}
                            />
                            <div className="space-y-2">
                                <div className={tileRow}>
                                    {Object.entries(sections).map(
                                        ([title, statuses]) => (
                                            <StatTile
                                                key={title}
                                                label={tiles[title][0]}
                                                icon={tiles[title][1]}
                                                value={
                                                    rows.filter((row) =>
                                                        statuses.includes(row.status),
                                                    ).length
                                                }
                                                onClick={() => go(title)}
                                            />
                                        ),
                                    )}
                                    <StatTile
                                        className="max-lg:hidden"
                                        label="Home pickups"
                                        icon={House}
                                        value={availableHome}
                                        onClick={() => go("Home Pickups")}
                                    />
                                </div>
                                {/* The fifth tile, as a line on smaller screens */}
                                <Button
                                    type="button"
                                    variant="quiet"
                                    icon={House}
                                    className="-ml-2 lg:hidden"
                                    onClick={() => go("Home Pickups")}
                                >
                                    {availableHome === 1
                                        ? "1 home pickup available"
                                        : `${availableHome} home pickups available`}
                                </Button>
                            </div>
                            <h2 className="text-xl">Pickups and deliveries</h2>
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
                        <>
                            {!refusedIsListed && refusedDocket}
                            {visible.length ? (
                                <section className="grid items-start gap-5 xl:grid-cols-2">
                                    {visible.map((row) => (
                                        <PickupCard
                                            key={row.id}
                                            row={row}
                                            advance={claim.advance}
                                            busy={pageBusy}
                                            loadAlternatives={loadAlternatives}
                                            justClaimed={
                                                row.status === "claimed" &&
                                                row.requestId === claim.wonRequestId
                                            }
                                            onStamped={claim.clearWon}
                                            refusedMessage={
                                                claim.refusal?.row.id === row.id
                                                    ? claim.refusal.message
                                                    : undefined
                                            }
                                        />
                                    ))}
                                </section>
                            ) : (
                                <EmptyState
                                    action={
                                        <Button
                                            type="button"
                                            onClick={() => go(empty.target)}
                                        >
                                            {empty.action}
                                        </Button>
                                    }
                                >
                                    {empty.text}
                                </EmptyState>
                            )}
                        </>
                    )}
                </>
            )}
        </AppShell>
    );
}
