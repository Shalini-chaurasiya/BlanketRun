import {
    LocateFixed,
    Navigation
} from "lucide-react";


// ================= AUTHENTICATION =================

import { useAuth } from "../../context/AuthContext.jsx";


// ================= CUSTOM HOOKS =================

import usePickups from "../../hooks/usePickups.js";
import useHomePickups from "../../hooks/useHomePickups.js";
import useLiveRefresh from "../../hooks/useLiveRefresh.js";


// ================= NOTIFICATIONS =================

import NotificationPanel from "../../components/notifications/NotificationPanel.jsx";


// ================= VOLUNTEER COMPONENTS =================

import VolunteerNavbar from "../../components/volunteer/VolunteerNavbar.jsx";
import VolunteerSidebar from "../../components/volunteer/VolunteerSidebar.jsx";
import PickupCard from "../../components/volunteer/PickupCard.jsx";
import HomePickupBoard from "../../components/volunteer/HomePickupBoard.jsx";


// ================= DASHBOARD STYLES =================

import {
    panel,
    action
} from "../../components/dashboard/dashboardStyles.js";


// ================= LIVE TRACKING =================

import ShareLocation from "./ShareLocation.jsx";


// ================= DASHBOARD SECTIONS =================

const sections = {

    "Available Pickups": [
        "available"
    ],

    "My Pickups": [
        "claimed"
    ],

    "Active Deliveries": [
        "collected"
    ],

    "Delivery History": [
        "delivered",
        "confirmed",
        "cancelled",
        "expired",
        "return_pending",
        "returned",
        "reassigned"
    ]
};


// ================= AUTOMATIC REFRESH INTERVAL =================

const BOARD_POLL_MS = 60000;


// ================= ACTIVE STATUSES =================

const activeStatuses = [
    "available",
    "claimed",
    "collected"
];


// ================= VOLUNTEER DASHBOARD =================

export default function VolunteerDashboard() {

    const { user, logout } = useAuth();

    return (

        <Workspace
            key={user.userId}
            user={user}
            logout={logout}
        />
    );
}


// ================= DASHBOARD WORKSPACE =================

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

        loadAlternatives

    } = usePickups(user.userId);


    // ================= HOME PICKUPS =================

    const homePickups = useHomePickups();


    // ================= PAGE IDENTIFICATION =================

    const dashboard =
        page === "Dashboard";

    const isHomePickupPage =
        page === "Home Pickups";

    const isTrackingPage =
        page === "Share Location";

    const isNotificationPage =
        page === "Notifications";


    // ================= PAGE STATES =================

    const pageLoading = isHomePickupPage

        ? homePickups.loading

        : loading;


    const pageError = isHomePickupPage

        ? homePickups.error

        : error;


    const pageBusy =
        busy || homePickups.busy;


    const pageRefresh = isHomePickupPage

        ? homePickups.refresh

        : refresh;


    // ================= AUTOMATIC SYNCHRONIZATION =================

    useLiveRefresh(

        () => {

            sync();

            homePickups.sync();
        },

        {
            paused: pageBusy,

            pollMs: BOARD_POLL_MS
        }
    );


    // ================= FILTER VISIBLE PICKUPS =================

    const visible = dashboard

        ? rows.filter(

            (row) =>
                activeStatuses.includes(row.status)
        )

        : rows.filter(

            (row) =>
                (sections[page] || []).includes(
                    row.status
                )
        );


    // ================= REQUIREMENT CHANGE ALERTS =================

    const requirementChanges = rows.filter(

        (row) => row.needsReview
    );


    // ================= AVAILABLE HOME PICKUPS =================

    const availableHomePickups = homePickups.rows.filter(

        (row) => row.pickupStatus === "Available"
    );


    // ================= TRACKABLE HOME PICKUPS =================

    const trackableHomePickups = homePickups.rows.filter(

        (row) =>

            row.pickupStatus === "Claimed" &&

            row.isAssigned
    );


    // ================= TRACKABLE SHELTER DELIVERIES =================

    const trackableDeliveries = rows.filter(

        (row) => row.status === "collected"
    );


    // ================= TOTAL TRACKABLE JOURNEYS =================

    const totalTrackableJourneys =

        trackableHomePickups.length +

        trackableDeliveries.length;


    // ================= LOCATION SHARING BANNER =================

    function trackingBanner() {

        if (totalTrackableJourneys === 0) {

            return null;
        }


        return (

            <section className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5">

                <div className="flex flex-wrap items-center justify-between gap-5">


                    {/* Tracking Information */}

                    <div className="flex items-center gap-4">

                        <div className="bg-emerald-100 p-3 rounded-full">

                            <Navigation
                                size={28}
                                className="text-emerald-700"
                            />

                        </div>


                        <div>

                            <h3 className="font-bold text-lg text-primary">

                                Share Your Live Location

                            </h3>


                            <p className="text-sm text-gray-600 mt-1">

                                You have {totalTrackableJourneys} active
                                journey(s) eligible for location sharing.

                            </p>


                            <p className="text-sm text-gray-500 mt-1">

                                Help your assigned donor or shelter
                                track your journey.

                            </p>

                        </div>

                    </div>


                    {/* Share Location Button */}

                    <button
                        type="button"
                        disabled={pageBusy}
                        onClick={() => go("Share Location")}
                        className={action}
                    >

                        <LocateFixed size={20} />

                        Share Location

                    </button>

                </div>

            </section>
        );
    }


    // ================= DASHBOARD CONTENT =================

    function content() {


        // ================= SHARE LOCATION PAGE =================

        // Tracking handles its own loading and error states.

        if (isTrackingPage) {

            return <ShareLocation />;
        }


        // ================= NOTIFICATIONS PAGE =================

        if (isNotificationPage) {

            return (

                <NotificationPanel
                    go={go}
                />
            );
        }


        // ================= ERROR STATE =================

        if (pageError) {

            return (

                <div
                    role="alert"
                    className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-5"
                >

                    <p>{pageError}</p>

                    <button
                        type="button"
                        onClick={pageRefresh}
                        disabled={pageBusy}
                        className="mt-3 underline font-semibold"
                    >

                        Try Again

                    </button>

                </div>
            );
        }


        // ================= LOADING STATE =================

        if (pageLoading) {

            return (

                <div
                    role="status"
                    className="flex flex-col items-center justify-center py-16 gap-4"
                >

                    <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />

                    <p className="text-gray-500">

                        Loading pickups…

                    </p>

                </div>
            );
        }


        // ================= HOME PICKUP PAGE =================

        if (isHomePickupPage) {

            return (

                <>

                    {trackableHomePickups.length > 0 &&

                        trackingBanner()
                    }


                    <HomePickupBoard

                        rows={homePickups.rows}

                        loading={homePickups.loading}

                        error={homePickups.error}

                        busy={homePickups.busy}

                        refresh={homePickups.refresh}

                        advance={homePickups.advance}
                    />

                </>
            );
        }


        // ================= MAIN DASHBOARD =================

        return (

            <>

                {dashboard && (

                    <>

                        {/* ================= REQUIREMENT CHANGE ALERT ================= */}

                        {requirementChanges.length > 0 && (

                            <section
                                role="alert"
                                className={
                                    panel +
                                    " border-amber-400 bg-amber-50 text-amber-950"
                                }
                            >

                                <h2 className="font-bold text-lg">

                                    Shelter requirements changed

                                </h2>


                                {requirementChanges.map((row) => (

                                    <p
                                        key={row.id}
                                        className="mt-2"
                                    >

                                        {row.shelter} now needs{" "}

                                        {row.currentNeed}{" "}

                                        {row.item}.{" "}

                                        {row.excessQuantity} excess items
                                        need reassignment or a centre return.

                                    </p>

                                ))}


                                <button
                                    type="button"
                                    className="mt-3 underline font-semibold"
                                    disabled={pageBusy}
                                    onClick={() =>
                                        go("Active Deliveries")
                                    }
                                >

                                    Review in-transit deliveries →

                                </button>

                            </section>

                        )}


                        {/* ================= STATISTICS CARDS ================= */}

                        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">

                            {Object.entries(sections).map(

                                ([title, statuses]) => (

                                    <button
                                        key={title}
                                        type="button"
                                        disabled={pageBusy}
                                        onClick={() => go(title)}
                                        className={
                                            panel +
                                            " text-left hover:border-emerald-700 hover:shadow-md transition duration-200"
                                        }
                                    >

                                        <strong className="mb-2 block text-3xl tabular-nums text-primary">

                                            {
                                                rows.filter(

                                                    (row) =>

                                                        statuses.includes(
                                                            row.status
                                                        )

                                                ).length
                                            }

                                        </strong>

                                        {title}

                                    </button>
                                )
                            )}

                        </div>


                        {/* ================= HOME PICKUPS AND TRACKING ================= */}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">


                            {/* Available Home Pickups */}

                            <button
                                type="button"
                                disabled={pageBusy}
                                onClick={() => go("Home Pickups")}
                                className="bg-[#e0f1d1] rounded-2xl p-6 text-left hover:shadow-md transition duration-200"
                            >

                                <strong className="mb-2 block text-3xl tabular-nums text-primary">

                                    {homePickups.loading
                                        ? "…"
                                        : availableHomePickups.length
                                    }

                                </strong>

                                Available home pickups

                            </button>


                            {/* Active Tracking Journeys */}

                            <button
                                type="button"
                                disabled={pageBusy}
                                onClick={() => go("Share Location")}
                                className="bg-[#ffedbe] rounded-2xl p-6 text-left hover:shadow-md transition duration-200"
                            >

                                <div className="flex items-center justify-between">

                                    <div>

                                        <strong className="mb-2 block text-3xl tabular-nums text-primary">

                                            {homePickups.loading
                                                ? "…"
                                                : totalTrackableJourneys
                                            }

                                        </strong>

                                        Trackable journeys

                                    </div>


                                    <LocateFixed
                                        size={34}
                                        className="text-primary"
                                    />

                                </div>

                            </button>

                        </div>


                        {/* ================= HOME PICKUP ERROR ================= */}

                        {homePickups.error && (

                            <div
                                role="alert"
                                className="bg-red-50 text-red-700 p-4 rounded-xl"
                            >

                                <p>{homePickups.error}</p>

                                <button
                                    type="button"
                                    className="underline mt-2"
                                    onClick={homePickups.refresh}
                                    disabled={pageBusy}
                                >

                                    Retry home pickups

                                </button>

                            </div>

                        )}


                        {/* ================= TRACKING BANNER ================= */}

                        {trackingBanner()}


                        {/* ================= PICKUP HEADING ================= */}

                        <h2 className="text-xl font-semibold">

                            Pickups and Deliveries

                        </h2>

                    </>

                )}


                {/* ================= ACTIVE DELIVERY TRACKING ================= */}

                {page === "Active Deliveries" &&

                    trackableDeliveries.length > 0 &&

                    trackingBanner()
                }


                {/* ================= PICKUP CARDS ================= */}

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


                    {/* Empty State */}

                    {!visible.length && (

                        <p className={panel}>

                            No pickups in this view yet.

                        </p>

                    )}

                </section>

            </>
        );
    }


    // ================= MAIN DASHBOARD LAYOUT =================

    return (

        <div className="flex h-dvh flex-col overflow-hidden bg-cream text-primary">


            {/* ================= NAVBAR ================= */}

            <VolunteerNavbar
                go={go}
                busy={pageBusy}
            />


            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">


                {/* ================= SIDEBAR ================= */}

                <VolunteerSidebar

                    page={page}

                    go={go}

                    logout={logout}

                    busy={pageBusy}
                />


                {/* ================= MAIN CONTENT ================= */}

                <main className="min-h-0 min-w-0 flex-1 space-y-6 overflow-y-auto overscroll-y-contain p-5 lg:p-9">


                    {/* ================= PAGE HEADER ================= */}

                    <div className="flex flex-wrap items-center justify-between gap-3">


                        <h1 className="text-3xl font-bold">

                            {dashboard

                                ? `Welcome, ${user.name}`

                                : page
                            }

                        </h1>


                        {/* Tracking page has its own refresh button */}

                        {!isTrackingPage &&
                            !isNotificationPage && (

                                <button
                                    type="button"
                                    className="underline font-medium disabled:opacity-50"
                                    onClick={pageRefresh}
                                    disabled={
                                        pageLoading ||
                                        pageBusy
                                    }
                                >

                                    Refresh

                                </button>

                            )
                        }

                    </div>


                    {/* ================= RENDER PAGE ================= */}

                    {content()}

                </main>

            </div>

        </div>
    );
}