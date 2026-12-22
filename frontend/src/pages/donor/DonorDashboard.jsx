import {
    CalendarDays,
    CheckCircle2,
    ClipboardList,
    Layers,
    Plus,
    Truck,
    LocateFixed
} from "lucide-react";


// ================= AUTHENTICATION =================

import { useAuth } from "../../context/AuthContext.jsx";


// ================= CUSTOM HOOKS =================

import useDonations from "../../hooks/useDonations.js";
import useLiveRefresh from "../../hooks/useLiveRefresh.js";


// ================= NOTIFICATIONS =================

import NotificationPanel from "../../components/notifications/NotificationPanel.jsx";


// ================= DONOR COMPONENTS =================

import DonorNavbar from "../../components/donor/DonorNavbar.jsx";
import DonorSidebar from "../../components/donor/DonorSidebar.jsx";
import DonationList from "../../components/donor/DonationList.jsx";


// ================= DASHBOARD STYLES =================

import {
    action,
    panel
} from "../../components/dashboard/dashboardStyles.js";


// ================= DONOR PAGES =================

import CollectionCentres from "./CollectionCentres.jsx";
import DonateItems from "./DonateItems.jsx";
import ScheduleDonation from "./ScheduleDonation.jsx";
import DonorTracking from "./DonorTracking.jsx";


// ================= DONOR DASHBOARD =================

export default function DonorDashboard() {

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

        rows,

        stats,

        centres,

        page,

        go,

        add,

        cancel,

        choice,

        choose,

        loading,

        centresLoading,

        error,

        centresError,

        busy,

        refresh,

        sync

    } = useDonations(user.userId);


    // ================= AUTOMATIC REFRESH =================

    useLiveRefresh(sync, {

        paused: busy || page === "Live Tracking"
    });


    // ================= ACTIVE HOME PICKUPS =================

    const activePickups = rows.filter(

        (donation) =>

            donation.mode === "Home pickup" &&

            donation.status === "Scheduled" &&

            donation.pickupStatus === "Claimed"
    );


    // ================= PAGE TITLES =================

    const titles = {

        Dashboard: "Donor Dashboard",

        "Donate Items": "Choose a Donation Mode",

        "Collection Centres": "Collection Centres",

        "My Donations": "My Donations",

        "Live Tracking": "Live Tracking",

        "Donation History": "Donation History",

        Notifications: "Notifications",

        Schedule:

            choice?.mode === "Home pickup"

                ? "Request Home Pickup"

                : "Schedule Drop-off"
    };


    // ================= DASHBOARD STATISTICS =================

    const dashboardStats = [

        {
            label: "Total donations",

            value: stats.totalDonations,

            icon: ClipboardList,

            page: "Donation History",

            color: "bg-[#e0f1d1]"
        },

        {
            label: "Scheduled donations",

            value: stats.scheduledDonations,

            icon: CalendarDays,

            page: "My Donations",

            color: "bg-[#ffedbe]"
        },

        {
            label: "Completed donations",

            value: stats.completedDonations,

            icon: CheckCircle2,

            page: "Donation History",

            color: "bg-[#e0f1d1]"
        },

        {
            label: "Upcoming pickups",

            value: stats.upcomingPickups,

            icon: Truck,

            page: "My Donations",

            color: "bg-[#ffedbe]"
        },

        {
            label: "Items donated",

            value: stats.totalItemsDonated,

            icon: Layers,

            page: "Donation History",

            color: "bg-[#e0f1d1]"
        },

        {
            label: "Active home pickups",

            value: activePickups.length,

            icon: LocateFixed,

            page: "Live Tracking",

            color: "bg-[#ffedbe]"
        }
    ];


    // ================= PAGE CONTENT =================

    function content() {

        switch (page) {


            // ================= DONATE ITEMS =================

            case "Donate Items":

                return (

                    <DonateItems
                        go={go}
                        choose={choose}
                    />
                );


            // ================= COLLECTION CENTRES =================

            case "Collection Centres":

                return (

                    <CollectionCentres
                        centres={centres}
                        loading={centresLoading}
                        error={centresError}
                        retry={refresh}
                        choose={choose}
                    />
                );


            // ================= SCHEDULE DONATION =================

            case "Schedule":

                return (

                    <ScheduleDonation
                        choice={choice}
                        centres={centres}
                        centresLoading={centresLoading}
                        centresError={centresError}
                        refresh={refresh}
                        add={add}
                        busy={busy}
                        go={go}
                    />
                );


            // ================= MY DONATIONS =================

            case "My Donations":

                return (

                    <>

                        {/* Active Pickup Tracking */}

                        {activePickups.length > 0 && (

                            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">

                                <div className="flex items-center gap-4">

                                    <div className="bg-emerald-100 p-3 rounded-full">

                                        <LocateFixed
                                            size={26}
                                            className="text-emerald-700"
                                        />

                                    </div>


                                    <div>

                                        <h3 className="font-bold text-lg text-primary">

                                            Volunteer Assigned

                                        </h3>

                                        <p className="text-sm text-gray-600">

                                            You have {activePickups.length} active
                                            home pickup(s).

                                        </p>

                                    </div>

                                </div>


                                <button
                                    type="button"
                                    className={action}
                                    disabled={busy}
                                    onClick={() => go("Live Tracking")}
                                >

                                    <LocateFixed size={19} />

                                    Track Volunteer

                                </button>

                            </div>

                        )}


                        {/* Scheduled Donations */}

                        <DonationList

                            rows={rows.filter(
                                (row) =>
                                    row.status === "Scheduled"
                            )}

                            cancel={cancel}

                            busy={busy}
                        />

                    </>
                );


            // ================= LIVE TRACKING =================

            case "Live Tracking":

                return <DonorTracking />;


            // ================= DONATION HISTORY =================

            case "Donation History":

                return (

                    <DonationList

                        rows={rows.filter(
                            (row) =>
                                row.status !== "Scheduled"
                        )}
                    />
                );


            // ================= NOTIFICATIONS =================

            case "Notifications":

                return (

                    <NotificationPanel
                        go={go}
                    />
                );


            // ================= DASHBOARD HOME =================

            default:

                return (

                    <>

                        {/* Welcome Message */}

                        <p className="text-gray-600">

                            Welcome, {user.name}. Your upcoming donations
                            are listed below.

                        </p>


                        {/* ================= STATISTICS CARDS ================= */}

                        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">

                            {dashboardStats.map(({

                                label,

                                value,

                                icon: Icon,

                                page: targetPage,

                                color

                            }) => (

                                <button
                                    key={label}
                                    type="button"
                                    disabled={busy}
                                    onClick={() => go(targetPage)}
                                    className={`text-left flex items-center gap-5 rounded-2xl p-6 ${color} hover:shadow-md transition duration-200 disabled:opacity-50`}
                                >

                                    <Icon size={38} />


                                    <span>

                                        <strong className="block text-3xl tabular-nums text-primary">

                                            {value ?? 0}

                                        </strong>

                                        <span className="text-sm font-medium text-stone-700">
                                            {label}
                                        </span>

                                    </span>

                                </button>

                            ))}

                        </div>


                        {/* ================= QUICK ACTIONS ================= */}

                        <div className="grid sm:grid-cols-2 gap-4">

                            <button
                                type="button"
                                className={action}
                                disabled={busy}
                                onClick={() => go("Donate Items")}
                            >

                                <Plus size={22} />

                                Donate Items

                            </button>


                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => go("Live Tracking")}
                                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border-2 border-primary text-primary py-2.5 px-5 font-semibold hover:bg-emerald-50 transition duration-200 disabled:opacity-50"
                            >

                                <LocateFixed size={22} />

                                Track Volunteer

                            </button>

                        </div>


                        {/* ================= ACTIVE PICKUP ALERT ================= */}

                        {activePickups.length > 0 && (

                            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5">

                                <div className="flex flex-wrap items-center justify-between gap-4">

                                    <div className="flex items-center gap-4">

                                        <div className="bg-emerald-100 rounded-full p-3">

                                            <Truck
                                                size={28}
                                                className="text-emerald-700"
                                            />

                                        </div>


                                        <div>

                                            <h3 className="font-bold text-lg text-primary">

                                                Your volunteer is assigned

                                            </h3>


                                            <p className="text-sm text-gray-600">

                                                View the volunteer's location
                                                when sharing is active.

                                            </p>

                                        </div>

                                    </div>


                                    <button
                                        type="button"
                                        className={action}
                                        disabled={busy}
                                        onClick={() => go("Live Tracking")}
                                    >

                                        <LocateFixed size={18} />

                                        Track Now

                                    </button>

                                </div>

                            </div>

                        )}


                        {/* ================= RECENT DONATIONS ================= */}

                        <div className="flex items-center justify-between gap-3">

                            <h2 className="text-xl font-bold">

                                Recent Donations

                            </h2>


                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => go("Donation History")}
                                className="text-sm font-semibold text-primary hover:underline"
                            >

                                View History →

                            </button>

                        </div>


                        <DonationList
                            rows={rows.slice(0, 4)}
                        />

                    </>
                );
        }
    }


    // ================= MAIN LAYOUT =================

    return (

        <div className="flex h-dvh flex-col overflow-hidden bg-cream text-primary">


            {/* ================= NAVBAR ================= */}

            <DonorNavbar
                go={go}
                busy={busy}
            />


            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">


                {/* ================= SIDEBAR ================= */}

                <DonorSidebar
                    page={
                        page === "Schedule"
                            ? "Donate Items"
                            : page
                    }
                    go={go}
                    logout={logout}
                    busy={busy}
                />


                {/* ================= MAIN CONTENT ================= */}

                <main className="min-h-0 min-w-0 flex-1 space-y-5 overflow-y-auto overscroll-y-contain p-5 lg:p-9">


                    {/* ================= PAGE HEADER ================= */}

                    <div className="flex flex-wrap items-center justify-between gap-3">

                        <h1 className="text-3xl font-bold">

                            {titles[page] || page}

                        </h1>


                        {/* Tracking page has its own refresh button */}

                        {page !== "Live Tracking" && (

                            <button
                                type="button"
                                className="underline"
                                disabled={
                                    loading ||
                                    centresLoading ||
                                    busy
                                }
                                onClick={refresh}
                            >

                                Refresh

                            </button>

                        )}

                    </div>


                    {/* ================= ERROR MESSAGE ================= */}

                    {error &&
                        page !== "Live Tracking" &&
                        page !== "Notifications" && (

                            <p
                                role="alert"
                                className={panel}
                            >

                                {error}

                            </p>

                        )
                    }


                    {/* ================= LOADING STATE ================= */}

                    {page !== "Collection Centres" &&

                        page !== "Schedule" &&

                        page !== "Notifications" &&

                        page !== "Live Tracking" &&

                        loading

                        ? (

                            <div
                                role="status"
                                className="flex flex-col items-center justify-center gap-4 py-16"
                            >
                                <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                                <p className="text-sm font-medium text-stone-500">
                                    Loading your donations…
                                </p>
                            </div>

                        )

                        : (

                            content()

                        )
                    }

                </main>

            </div>

        </div>
    );
}