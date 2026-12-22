import {
    MapPin,
    RefreshCw,
    User,
    Package,
    Clock,
    Navigation
} from "lucide-react";

import useTracking from "../../hooks/useTracking.js";

import PickupProfile from "../dashboard/PickupProfile.jsx";
import LiveMap from "./LiveMap.jsx";

import TrackingTimeline from "./TrackingTimeline.jsx";

import LocationSharing from "./LocationSharing.jsx";


const TrackingCard = ({ volunteer = false }) => {

    const {

        rows,

        row,

        location,

        error,

        loading,

        choose,

        refresh

    } = useTracking(!volunteer);


    return (

        <section className="space-y-6">


            {/* ================= HEADER ================= */}

            <div className="flex flex-wrap items-center justify-between gap-4">

                <div>

                    <h2 className="text-2xl font-bold text-primary">

                        {volunteer
                            ? "Share Location"
                            : "Live Tracking"
                        }

                    </h2>


                    <p className="text-gray-500 mt-1">

                        {volunteer

                            ? "Manage location sharing for your active journeys."

                            : "Track your assigned volunteer during an active journey."
                        }

                    </p>

                </div>


                <button
                    type="button"
                    onClick={refresh}
                    disabled={loading}
                    className="flex items-center gap-2 bg-white border border-stone-200 rounded-xl px-4 py-3 text-primary font-semibold hover:bg-emerald-50"
                >

                    <RefreshCw
                        size={18}
                        className={loading ? "animate-spin" : ""}
                    />

                    Refresh

                </button>

            </div>


            {/* ================= LOADING ================= */}

            {loading && !row && (

                <div className="flex justify-center py-16">

                    <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />

                </div>

            )}


            {/* ================= ERROR ================= */}

            {error && (

                <div
                    role="alert"
                    className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700"
                >

                    {error}

                </div>

            )}


            {/* ================= EMPTY STATE ================= */}

            {!loading && !error && rows.length === 0 && (

                <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center">

                    <MapPin
                        size={60}
                        className="mx-auto text-primary mb-5"
                    />


                    <h3 className="text-xl font-bold text-primary">
                        No Active Journeys
                    </h3>


                    <p className="text-gray-500 mt-3">

                        Tracking will become available after a home pickup
                        is claimed or a shelter shipment is collected.

                    </p>

                </div>

            )}


            {/* ================= ACTIVE JOURNEY ================= */}

            {row && (

                <>

                    <div className="bg-white border border-stone-200 rounded-2xl shadow-sm p-6">

                        <label className="block font-semibold text-primary mb-3">

                            Select Journey

                        </label>


                        <select
                            value={row.trackingId}
                            onChange={(event) =>
                                choose(event.target.value)
                            }
                            className="w-full border border-gray-300 rounded-xl p-3 outline-none focus:border-primary"
                        >

                            {rows.map((item) => (

                                <option
                                    key={item.trackingId}
                                    value={item.trackingId}
                                >

                                    {item.type} — {item.destination}
                                    {" "}— {item.quantity} {item.item}

                                </option>

                            ))}

                        </select>


                        {volunteer && (

                            <p className="text-sm text-gray-500 mt-3">

                                Refreshing keeps this journey selected. Changing journeys stops
                                your current location sharing.

                            </p>

                        )}

                    </div>


                    {/* ================= JOURNEY DETAILS ================= */}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">


                        <div className="bg-[#e0f1d1] rounded-2xl p-5">

                            <User
                                size={26}
                                className="text-primary mb-3"
                            />

                            <p className="text-sm text-gray-600">
                                {volunteer && row.type === "Home pickup" ? "Donor" : "Volunteer"}
                            </p>

                            <h3 className="text-lg font-bold text-primary mt-1">
                                {(volunteer && row.type === "Home pickup" ? row.destination : row.volunteerName) || "Assigned"}
                            </h3>
                            {row.type === "Home pickup" && row.donationId && (
                                <PickupProfile key={row.trackingId} donationId={row.donationId} showDonor={volunteer} />
                            )}

                        </div>


                        <div className="bg-[#ffedbe] rounded-2xl p-5">

                            <Package
                                size={26}
                                className="text-primary mb-3"
                            />

                            <p className="text-sm text-gray-600">
                                Items
                            </p>

                            <h3 className="text-lg capitalize font-bold text-primary mt-1">

                                {row.quantity} {row.item}

                            </h3>

                        </div>


                        <div className="bg-white border border-stone-200 rounded-2xl p-5">

                            <Navigation
                                size={26}
                                className="text-primary mb-3"
                            />

                            <p className="text-sm text-gray-600">
                                Current Status
                            </p>

                            <h3 className="text-lg font-bold text-primary mt-1">

                                {row.status}

                            </h3>

                        </div>

                    </div>


                    {/* ================= TRACKING CONTENT ================= */}

                    {(!error || volunteer) && (

                        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">


                            <div className="xl:col-span-2 bg-white rounded-2xl border border-stone-200 p-5">


                                {volunteer ? (

                                    <LocationSharing
                                        key={row.trackingId}
                                        row={row}
                                    />

                                ) : location ? (

                                    <>

                                        <div className="flex items-center gap-3 mb-4">

                                            <span className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />

                                            <h3 className="font-bold text-primary">

                                                Live Volunteer Location

                                            </h3>

                                        </div>


                                        <LiveMap
                                            location={location}
                                        />


                                        <div className="flex flex-wrap items-center justify-between gap-3 mt-4 text-sm text-gray-500">

                                            <div className="flex items-center gap-2">

                                                <Clock size={16} />

                                                Last updated:{" "}

                                                <span className="tabular-nums font-medium text-stone-700">
                                                    {new Date(
                                                        location.updatedAt
                                                    ).toLocaleTimeString()}
                                                </span>

                                            </div>


                                            <span className="tabular-nums">

                                                GPS accuracy: ±
                                                {Math.round(
                                                    location.accuracy
                                                )} m

                                            </span>

                                        </div>

                                    </>

                                ) : (

                                    <div className="text-center py-16">

                                        <MapPin
                                            size={50}
                                            className="mx-auto text-gray-400 mb-4"
                                        />

                                        <h3 className="font-bold text-lg text-primary">

                                            Waiting for Location

                                        </h3>

                                        <p className="text-gray-500 mt-2">

                                            The volunteer has not started sharing
                                            or the latest location has expired.

                                        </p>

                                    </div>

                                )}

                            </div>


                            {/* ================= TIMELINE ================= */}

                            <div className="bg-white border border-stone-200 rounded-2xl p-5">

                                <TrackingTimeline
                                    row={row}
                                />

                            </div>

                        </div>

                    )}

                </>

            )}

        </section>
    );
};

export default TrackingCard;