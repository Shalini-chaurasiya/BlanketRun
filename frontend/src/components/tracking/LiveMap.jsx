import { useEffect, useState } from "react";
import { Crosshair } from "lucide-react";

import {
    MapContainer,
    TileLayer,
    CircleMarker,
    Circle,
    Popup,
    useMap,
    useMapEvents
} from "react-leaflet";


// ================= FOLLOW VOLUNTEER =================

const FollowVolunteer = ({ lat, lng, following, onUserDrag }) => {

    const map = useMap();

    useMapEvents({
        dragstart: () => {
            onUserDrag();
        }
    });

    useEffect(() => {
        if (following) {
            map.panTo([lat, lng]);
        }
    }, [map, lat, lng, following]);

    return null;
};


// ================= LIVE MAP =================

const LiveMap = ({ location }) => {

    const [following, setFollowing] = useState(true);

    const {
        latitude,
        longitude,
        accuracy
    } = location;

    const center = [
        latitude,
        longitude
    ];


    return (

        <div className="relative isolate overflow-hidden rounded-2xl border border-stone-200">

            <MapContainer
                center={center}
                zoom={15}
                scrollWheelZoom={true}
                className="h-[300px] w-full sm:h-[400px] lg:h-[440px]"
            >

                <TileLayer
                    url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />


                {/* GPS Accuracy Area */}

                <Circle
                    center={center}
                    radius={accuracy}
                    pathOptions={{
                        color: "#047857",
                        fillColor: "#22c55e",
                        fillOpacity: 0.14,
                        weight: 1
                    }}
                />


                {/* Volunteer Location Marker */}

                <CircleMarker
                    center={center}
                    radius={10}
                    pathOptions={{
                        color: "#ffffff",
                        fillColor: "#064e3b",
                        fillOpacity: 1,
                        weight: 3
                    }}
                >
                    <Popup>
                        <div className="text-sm">
                            <p className="font-semibold text-primary">Volunteer location</p>
                            <p className="text-stone-600 tabular-nums">
                                Accuracy: ±{Math.round(accuracy)} m
                            </p>
                        </div>
                    </Popup>
                </CircleMarker>


                <FollowVolunteer
                    lat={latitude}
                    lng={longitude}
                    following={following}
                    onUserDrag={() => setFollowing(false)}
                />

            </MapContainer>

            {!following && (
                <button
                    type="button"
                    onClick={() => setFollowing(true)}
                    className="absolute bottom-4 right-4 z-[500] inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-primary shadow-md ring-1 ring-black/10 transition hover:bg-sage"
                >
                    <Crosshair size={16} />
                    Recenter
                </button>
            )}

        </div>
    );
};

export default LiveMap;