import { useEffect } from "react";

import {
    MapContainer,
    TileLayer,
    CircleMarker,
    Circle,
    useMap
} from "react-leaflet";


// ================= FOLLOW VOLUNTEER =================

const FollowVolunteer = ({ lat, lng }) => {

    const map = useMap();

    useEffect(() => {

        map.panTo(
            [lat, lng]
        );

    }, [map, lat, lng]);

    return null;
};


// ================= LIVE MAP =================

const LiveMap = ({ location }) => {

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

        <div className="isolate overflow-hidden rounded-2xl border border-stone-200">

            <MapContainer
                center={center}
                zoom={15}
                scrollWheelZoom={true}
                style={{
                    height: "400px",
                    width: "100%"
                }}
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
                        color: "#08785a",
                        fillColor: "#22c55e",
                        fillOpacity: 0.15,
                        weight: 1
                    }}
                />


                {/* Volunteer Location Marker */}

                <CircleMarker
                    center={center}
                    radius={10}
                    pathOptions={{
                        color: "#ffffff",
                        fillColor: "#08785a",
                        fillOpacity: 1,
                        weight: 3
                    }}
                />


                <FollowVolunteer
                    lat={latitude}
                    lng={longitude}
                />

            </MapContainer>

        </div>
    );
};

export default LiveMap;