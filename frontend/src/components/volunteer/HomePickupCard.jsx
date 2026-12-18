import { Navigation } from "lucide-react";
import Button from "../ui/Button.jsx";
import ClaimStamp from "../ui/ClaimStamp.jsx";
import Docket from "../ui/Docket.jsx";
import DocketHead from "../ui/DocketHead.jsx";
import { day } from "../ui/format.js";

// Only where the shared status label needs other words on a home pickup.
const statusLabels = {
    Collected: "Collected from donor",
    Delivered: "Delivered, awaiting centre",
};

const mapLink = (destination) =>
    `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;

export default function HomePickupCard({ row, advance, busy }) {
    const assigned = row.isAssigned;
    const centreDestination = row.centreAddress || row.centreName;

    return (
        <Docket
            quantity={row.quantity}
            itemType={row.itemType}
            stamp={assigned && row.pickupStatus === "Claimed" && <ClaimStamp />}
        >
            <DocketHead
                as="h3"
                title={row.centreName || "Collection centre"}
                status={row.pickupStatus}
                statusLabel={statusLabels[row.pickupStatus]}
            />
            <dl className="space-y-2">
                <div>
                    <dt className="text-sm text-slate">Pickup time</dt>
                    <dd className="first-letter:uppercase">
                        {day(row.date)} at {row.time} IST
                    </dd>
                </div>
                {assigned && row.donorName && (
                    <div>
                        <dt className="text-sm text-slate">Donor</dt>
                        <dd>{row.donorName}</dd>
                    </div>
                )}
                {assigned && row.address && (
                    <div>
                        <dt className="text-sm text-slate">Pickup address</dt>
                        <dd className="break-words">{row.address}</dd>
                    </div>
                )}
            </dl>

            {assigned && row.pickupStatus === "Claimed" && row.address && (
                <Button
                    variant="quiet"
                    icon={Navigation}
                    className="-ml-2"
                    href={mapLink(row.address)}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    Navigate to donor
                </Button>
            )}
            {assigned && ["Collected", "Delivered"].includes(row.pickupStatus) && (
                <Button
                    variant="quiet"
                    icon={Navigation}
                    className="-ml-2"
                    href={mapLink(centreDestination)}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    Navigate to collection centre
                </Button>
            )}

            {!assigned && row.pickupStatus === "Available" && (
                <Button
                    variant="claim"
                    disabled={busy}
                    onClick={() => advance(row, "claim")}
                >
                    Claim home pickup
                </Button>
            )}
            {assigned && row.pickupStatus === "Claimed" && (
                <div className="flex flex-wrap items-center gap-3">
                    <Button
                        disabled={busy}
                        onClick={() => {
                            if (window.confirm("Confirm you collected this donation?")) {
                                advance(row, "collect");
                            }
                        }}
                    >
                        Mark as collected
                    </Button>
                    <Button
                        variant="danger"
                        disabled={busy}
                        onClick={() => {
                            if (window.confirm("Release this pickup claim?")) {
                                advance(row, "cancel");
                            }
                        }}
                    >
                        Release claim
                    </Button>
                </div>
            )}
            {assigned && row.pickupStatus === "Collected" && (
                <Button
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
                    Mark as delivered to centre
                </Button>
            )}
            {assigned && row.pickupStatus === "Delivered" && (
                <p role="status">
                    The centre still has to check the quantity and condition.
                </p>
            )}
        </Docket>
    );
}
