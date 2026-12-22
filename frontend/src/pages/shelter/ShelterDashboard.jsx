import { useState } from "react";

import {
    Package,
    Truck,
    CheckCircle,
    LocateFixed
} from "lucide-react";


// ================= AUTHENTICATION =================

import { reloadJourney } from "../../hooks/trackingReload.js";
import { useAuth } from "../../context/AuthContext.jsx";


// ================= CUSTOM HOOKS =================

import useRequirements from "../../hooks/useRequirements.js";
import useLiveRefresh from "../../hooks/useLiveRefresh.js";


// ================= NOTIFICATIONS =================

import NotificationPanel from "../../components/notifications/NotificationPanel.jsx";


// ================= SHELTER COMPONENTS =================

import ShelterNavbar from "../../components/shelter/ShelterNavbar.jsx";
import ShelterSidebar from "../../components/shelter/ShelterSidebar.jsx";
import RequirementCard from "../../components/shelter/RequirementCard.jsx";


// ================= SHELTER PAGES =================

import MyRequirements from "./MyRequirements.jsx";
import RequirementForm from "./RequirementForm.jsx";
import IncomingDeliveries from "./IncomingDeliveries.jsx";
import DeliveryHistory from "./DeliveryHistory.jsx";
import ShelterNotifications from "./ShelterNotifications.jsx";
import ShelterTracking from "./ShelterTracking.jsx";


// ================= SHELTER DASHBOARD =================

export default function ShelterDashboard() {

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

    const [page, setPage] = useState(() => reloadJourney(user.userId) ? "Live Tracking" : "Dashboard");

    const [id, setId] = useState(null);


    const {

        requests,

        loading,

        error,

        busy,

        refresh,

        sync,

        save

    } = useRequirements();


    // ================= AUTOMATIC REFRESH =================

    // Avoid resetting an open edit form.
    // Live Tracking handles its own location refresh.

    useLiveRefresh(sync, {

        paused:

            busy ||

            page === "Live Tracking" ||

            (
                page === "Edit Remaining Need" &&
                Boolean(id)
            )
    });


    // ================= SIDEBAR NAVIGATION =================

    function go(next, key = null) {

        setPage(next);

        setId(key);
    }


    // ================= ACTIVE REQUIREMENTS =================

    const active = requests.filter(

        (request) => !request.cancelled
    );


    // ================= EDITABLE REQUIREMENTS =================

    const editable = active.filter(

        (request) => request.status !== "Fulfilled"
    );


    // ================= SELECTED REQUIREMENT =================

    const selected = editable.find(

        (request) => request.requestId === id
    );


    // ================= ALL DELIVERIES =================

    const deliveries = requests.flatMap(

        (request) =>

            (request.deliveries || []).map(

                (delivery) => ({

                    ...delivery,

                    requestId: request.requestId,

                    version: request.version,

                    itemType: request.itemType,

                    requestCancelled: request.cancelled
                })
            )
    );


    // ================= INCOMING DELIVERIES =================

    const incoming = deliveries.filter(

        (delivery) =>

            ![
                "Cancelled",
                "Confirmed"
            ].includes(delivery.status)
    );


    // ================= TRACKABLE DELIVERIES =================

    const trackableDeliveries = deliveries.filter(

        (delivery) =>

            delivery.status === "In Transit" &&

            delivery.volunteerId &&

            delivery.quantity > 0 &&

            !delivery.requestCancelled
    );


    // ================= COMPLETED DELIVERIES =================

    const completedDeliveries = deliveries.filter(

        (delivery) => delivery.status === "Confirmed"
    );


    // ================= EXCESS INVENTORY ALERT =================

    const hasExcessItems = requests.some(

        (request) => request.excessQuantity > 0
    );


    // ================= CALCULATE TOTAL QUANTITIES =================

    const sum = (key) =>

        active.reduce(

            (total, request) =>

                total + (request[key] ?? 0),

            0
        );


    // ================= SHARED COMPONENT PROPS =================

    const props = {

        go,

        busy,

        save
    };


    // ================= LIVE TRACKING BANNER =================

    function trackingBanner() {

        if (trackableDeliveries.length === 0) {

            return null;
        }


        return (

            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5">

                <div className="flex flex-wrap items-center justify-between gap-4">


                    {/* Delivery Information */}

                    <div className="flex items-center gap-4">

                        <div className="bg-emerald-100 p-3 rounded-full">

                            <Truck
                                size={28}
                                className="text-emerald-700"
                            />

                        </div>


                        <div>

                            <h3 className="font-bold text-lg text-primary">

                                Volunteers are on the way

                            </h3>


                            <p className="text-sm text-gray-600 mt-1">

                                {trackableDeliveries.length}

                                {" "}

                                {trackableDeliveries.length === 1
                                    ? "delivery is"
                                    : "deliveries are"
                                }

                                {" "}currently in transit.

                            </p>


                            <p className="text-sm text-gray-500 mt-1">

                                View volunteer locations when sharing is active.

                            </p>

                        </div>

                    </div>


                    {/* Track Now Button */}

                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => go("Live Tracking")}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 font-semibold text-white shadow-sm transition duration-200 hover:bg-secondary disabled:opacity-50"
                    >

                        <LocateFixed size={20} />

                        Track Now

                    </button>

                </div>

            </div>
        );
    }


    // ================= PAGE CONTENT =================

    function content() {


        // Tracking uses its own API, loading and error states.

        if (page === "Live Tracking") {

            return <ShelterTracking />;
        }


        // ================= ERROR STATE =================

        if (error) {

            return (

                <div
                    role="alert"
                    className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700"
                >

                    {error}

                </div>
            );
        }


        // ================= LOADING STATE =================

        if (loading) {

            return (

                <div
                    role="status"
                    className="flex flex-col items-center justify-center py-16 gap-4"
                >

                    <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />

                    <p className="text-gray-500">

                        Loading requirements…

                    </p>

                </div>
            );
        }


        switch (page) {


            // ================= DASHBOARD HOME =================

            case "Dashboard":

                return (

                    <>

                        {/* Statistics Cards */}

                        <section className="grid grid-cols-2 xl:grid-cols-4 gap-2 sm:gap-4 bg-white border border-stone-200 p-3 sm:p-4 rounded-2xl">

                            <RequirementCard
                                title="Requested"
                                icon={Package}
                                value={sum("requiredQuantity")}
                            />


                            <RequirementCard
                                title="Incoming"
                                icon={Truck}
                                value={sum("reservedQuantity")}
                            />


                            <RequirementCard
                                title="Received"
                                icon={CheckCircle}
                                value={sum("receivedQuantity")}
                            />


                            <RequirementCard
                                title="In Transit"
                                icon={LocateFixed}
                                value={trackableDeliveries.length}
                            />

                        </section>


                        {/* Live Tracking Alert */}

                        {trackingBanner()}


                        {/* Quick Actions */}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => go("Create Requirement")}
                                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary py-2.5 px-5 font-semibold text-white shadow-sm hover:bg-secondary transition duration-200 disabled:opacity-50"
                            >

                                <Package size={20} />

                                Create Requirement

                            </button>


                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => go("Live Tracking")}
                                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border-2 border-primary text-primary py-2.5 px-5 font-semibold hover:bg-emerald-50 transition duration-200 disabled:opacity-50"
                            >

                                <LocateFixed size={20} />

                                Track Delivery

                            </button>

                        </div>


                        {/* Requirements Overview */}

                        <MyRequirements
                            rows={active}
                            overview
                            {...props}
                        />

                    </>
                );


            // ================= MY REQUIREMENTS =================

            case "My Requirements":

                return (

                    <MyRequirements
                        rows={requests}
                        {...props}
                    />
                );


            // ================= CREATE REQUIREMENT =================

            case "Create Requirement":

                return (

                    <RequirementForm
                        key="new"
                        {...props}
                    />
                );


            // ================= EDIT REMAINING NEED =================

            case "Edit Remaining Need":

                return selected ? (

                    <RequirementForm
                        key={`${selected.requestId}-${selected.version}`}
                        row={selected}
                        {...props}
                    />

                ) : (

                    <MyRequirements
                        rows={editable}
                        {...props}
                    />
                );


            // ================= INCOMING DELIVERIES =================

            case "Incoming Deliveries":

                return (

                    <>

                        {/* Live Tracking Shortcut */}

                        {trackingBanner()}


                        {/* Incoming Delivery Records */}

                        <IncomingDeliveries
                            deliveries={incoming}
                            {...props}
                        />

                    </>
                );


            // ================= DELIVERY HISTORY =================

            case "Delivery History":

                return (

                    <DeliveryHistory
                        deliveries={completedDeliveries}
                    />
                );


            // ================= NOTIFICATIONS =================

            case "Notifications":

                return (

                    <>

                        <NotificationPanel
                            go={go}
                        />


                        <h2 className="text-xl font-bold">

                            Needs attention

                        </h2>


                        <ShelterNotifications
                            rows={requests}
                            incoming={incoming}
                            go={go}
                        />

                    </>
                );


            // ================= FALLBACK =================

            default:

                return (

                    <MyRequirements
                        rows={active}
                        overview
                        {...props}
                    />
                );
        }
    }


    // ================= MAIN DASHBOARD LAYOUT =================

    return (

        <div className="flex h-dvh flex-col overflow-hidden bg-cream text-[#10241e]">


            {/* ================= NAVBAR ================= */}

            <ShelterNavbar
                go={go}
                busy={busy}
            />


            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">


                {/* ================= SIDEBAR ================= */}

                <ShelterSidebar
                    page={page}
                    logout={logout}
                    go={go}
                    busy={busy}
                />


                {/* ================= MAIN CONTENT ================= */}

                <main className="min-h-0 min-w-0 w-full max-w-6xl flex-1 space-y-6 overflow-y-auto overscroll-y-contain p-4 sm:p-8">


                    {/* ================= PAGE HEADER ================= */}

                    <div className="flex items-center justify-between gap-3">


                        <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">

                            {page === "Dashboard"

                                ? "Shelter Dashboard"

                                : page
                            }

                        </h1>


                        {/* Tracking page has its own refresh button */}

                        {page !== "Live Tracking" &&

                            (
                                (
                                    !page.includes("Requirement") &&
                                    !id
                                ) ||

                                error ||

                                page === "My Requirements"
                            ) && (

                                <button
                                    type="button"
                                    className="underline font-medium disabled:opacity-50"
                                    disabled={busy || loading}
                                    onClick={refresh}
                                >

                                    Refresh

                                </button>

                            )
                        }

                    </div>


                    {/* ================= SHELTER NAME ================= */}

                    <p className="font-medium">

                        {user.profile?.shelterName || user.name}

                        {" "}

                        {page === "Dashboard" &&

                            " · Needs overview (excluding cancellations)"
                        }

                    </p>


                    {/* ================= REASSIGNMENT ALERT ================= */}

                    {hasExcessItems && (

                        <button
                            type="button"
                            disabled={busy}
                            className="rounded-xl bg-amber-100 border border-amber-200 text-amber-900 p-4 font-medium hover:bg-amber-200 transition duration-200 text-left"
                            onClick={() => go("Notifications")}
                        >

                            Incoming items need reassignment.
                            View alerts →

                        </button>

                    )}


                    {/* ================= RENDER SELECTED PAGE ================= */}

                    {content()}

                </main>

            </div>

        </div>
    );
}