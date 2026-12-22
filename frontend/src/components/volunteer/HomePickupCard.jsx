import {
    action,
    getStatusBadge,
    panel,
    secondaryAction,
} from "../dashboard/dashboardStyles.js";
import PickupProfile from "../dashboard/PickupProfile.jsx";
import { MapPin } from "lucide-react";
import { getItemLabel } from "../../hooks/useInventory.js";

const statusLabels = {
    Available: "Available",
    Claimed: "Claimed by you",
    Collected: "Collected from donor",
    Delivered: "Delivered · awaiting centre verification",
    Verified: "Verified by centre",
};

const mapLink = (destination) =>
    `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;

export default function HomePickupCard({ row, advance, busy }) {
    const assigned = row.isAssigned;
    const centreDestination = row.centreAddress || row.centreName;

    return (
        <article className={panel + " flex flex-col gap-4 transition hover:border-emerald-300/80 hover:shadow-md"}>
            <div>
                <span className={getStatusBadge(row.pickupStatus)}>
                    {statusLabels[row.pickupStatus] || row.pickupStatus}
                </span>
            </div>
            <h3 className="text-xl font-bold text-primary tabular-nums">
                {getItemLabel(row.itemType)} · {row.quantity} items
            </h3>
            <dl className="grid gap-3 rounded-xl bg-cream/80 p-3.5 text-sm sm:grid-cols-2">
                <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">Collection centre</dt>
                    <dd className="mt-0.5 font-medium text-stone-900">{row.centreName || "Collection centre"}</dd>
                </div>
                <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">Pickup time</dt>
                    <dd className="mt-0.5 font-medium text-stone-900 tabular-nums">{row.date} · {row.time} IST</dd>
                </div>
                {assigned && row.donorName && (
                    <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">Donor</dt>
                        <dd className="mt-0.5 font-medium text-stone-900">{row.donorName}</dd>
                    </div>
                )}
                {assigned && row.pickupStatus === "Claimed" && (
                    <div className="sm:col-span-2">
                        <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">Donor contact</dt>
                        <dd>
                            <PickupProfile key={row.pickupVersion} donationId={row.donationId} showDonor showPhone />
                        </dd>
                    </div>
                )}
                {assigned && row.address && (
                    <div className="sm:col-span-2">
                        <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">Pickup address</dt>
                        <dd className="mt-0.5 font-medium text-stone-900">{row.address}</dd>
                    </div>
                )}
            </dl>

            {assigned && row.pickupStatus === "Claimed" && row.address && (
                <a
                    className={secondaryAction + " w-fit"}
                    href={mapLink(row.pickupLocation
                        ? [row.pickupLocation.latitude, row.pickupLocation.longitude].join(",")
                        : row.address)}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    <MapPin size={16} />
                    Google Maps directions {row.pickupLocation ? "to pickup pin" : "to pickup address"}
                </a>
            )}
            {assigned && ["Collected", "Delivered"].includes(row.pickupStatus) && (
                <a
                    className={secondaryAction + " w-fit"}
                    href={mapLink(centreDestination)}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    <MapPin size={16} />
                    Navigate to collection centre
                </a>
            )}

            {!assigned && row.pickupStatus === "Available" && (
                <p className="text-sm text-stone-600">
                    Claiming shares your name, phone number, city, vehicle type and availability with the donor until collection or cancellation.
                </p>
            )}
            {!assigned && row.pickupStatus === "Available" && (
                <button
                    className={action}
                    disabled={busy}
                    onClick={() => advance(row, "claim")}
                >
                    Claim home pickup
                </button>
            )}
            {assigned && row.pickupStatus === "Claimed" && (
                <div className="flex flex-wrap gap-3">
                    <button
                        className={action}
                        disabled={busy}
                        onClick={() => {
                            if (window.confirm("Confirm you collected this donation?")) {
                                advance(row, "collect");
                            }
                        }}
                    >
                        Confirm collection
                    </button>
                    <button
                        className={secondaryAction}
                        disabled={busy}
                        onClick={() => {
                            if (window.confirm("Release this pickup claim?")) {
                                advance(row, "cancel");
                            }
                        }}
                    >
                        Release claim
                    </button>
                </div>
            )}
            {assigned && row.pickupStatus === "Collected" && (
                <button
                    className={action}
                    disabled={busy}
                    onClick={() => {
                        if (
                            window.confirm(
                                "Confirm delivery to the collection centre?",
                            )
                        ) {
                            advance(row, "deliver");
                        }
                    }}
                >
                    Mark delivered to centre
                </button>
            )}
            {assigned && row.pickupStatus === "Delivered" && (
                <p role="status">
                    Waiting for the collection centre to verify quantity and condition.
                </p>
            )}
        </article>
    );
}
