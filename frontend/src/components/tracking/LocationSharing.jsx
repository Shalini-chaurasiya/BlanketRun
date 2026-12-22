import {
    Navigation,
    MapPin,
    ShieldCheck
} from "lucide-react";

import useLiveLocation from "../../hooks/useLiveLocation.js";


const LocationSharing = ({ row }) => {

    const {

        start,

        stop,

        sharing,

        message

    } = useLiveLocation(row.trackingId);


    return (

        <section className="space-y-5">

            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5">

                <div className="flex items-center gap-3 mb-3">

                    <ShieldCheck
                        size={24}
                        className="text-emerald-700"
                    />

                    <h3 className="font-bold text-lg text-primary">
                        Location Sharing
                    </h3>

                </div>


                <p className="text-gray-600 leading-relaxed">

                    Share your current location with{" "}

                    <strong>
                        {row.destination || "the assigned recipient"}
                    </strong>

                    {" "}for this journey only.

                </p>


                <p className="text-sm text-gray-500 mt-3">

                    Keep this screen open while travelling. Refreshing resumes sharing for the same journey.
                    Leaving this page or switching tabs stops updates.

                </p>

            </div>


            <div className="flex items-center gap-3">

                <span
                    className={
                        sharing

                            ? "h-3 w-3 rounded-full bg-green-500 animate-pulse"

                            : "h-3 w-3 rounded-full bg-gray-400"
                    }
                />


                <span className="font-semibold">

                    {sharing
                        ? "Location sharing enabled"
                        : "Location sharing disabled"
                    }

                </span>

            </div>


            {sharing ? (

                <button
                    type="button"
                    onClick={stop}
                    className="w-full bg-red-700 hover:bg-red-800 text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-2 transition"
                >

                    <MapPin size={20} />

                    Stop Sharing

                </button>

            ) : (

                <button
                    type="button"
                    onClick={start}
                    className="w-full bg-primary hover:bg-secondary text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-2 transition"
                >

                    <Navigation size={20} />

                    Start Sharing Location

                </button>

            )}


            {message && (

                <p
                    role="status"
                    className="text-sm text-gray-600"
                >

                    {message}

                </p>

            )}

        </section>
    );
};

export default LocationSharing;