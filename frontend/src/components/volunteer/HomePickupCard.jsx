import { action, badge, linkButton, panel } from "../dashboard/dashboardStyles.js";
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
        <article className={panel + " space-y-4"}>
            <span className={badge}>
                {statusLabels[row.pickupStatus] || row.pickupStatus}
            </span>
            <h3 className="text-xl font-bold">
                {getItemLabel(row.itemType)} · {row.quantity} items
            </h3>
            <dl className="grid gap-2 sm:grid-cols-2">
                <div>
                    <dt className="font-semibold">Collection centre</dt>
                    <dd>{row.centreName || "Collection centre"}</dd>
                </div>
                <div>
                    <dt className="font-semibold">Pickup time</dt>
                    <dd>{row.date} · {row.time} IST</dd>
                </div>
                {assigned && row.donorName && (
                    <div>
                        <dt className="font-semibold">Donor</dt>
                        <dd>{row.donorName}</dd>
                    </div>
                )}
                {assigned && row.address && (
                    <div className="sm:col-span-2">
                        <dt className="font-semibold">Pickup address</dt>
                        <dd>{row.address}</dd>
                    </div>
                )}
            </dl>

            {assigned && row.pickupStatus === "Claimed" && row.address && (
                <a
                    className={linkButton}
                    href={mapLink(row.address)}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    Navigate to donor
                </a>
            )}
            {assigned && ["Collected", "Delivered"].includes(row.pickupStatus) && (
                <a
                    className={linkButton}
                    href={mapLink(centreDestination)}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    Navigate to collection centre
                </a>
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
                        className={linkButton}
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
