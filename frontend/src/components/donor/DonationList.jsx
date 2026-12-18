import Button from "../ui/Button.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import ItemIcon from "../ui/ItemIcon.jsx";
import StatusChip from "../ui/StatusChip.jsx";
import { day, itemCount } from "../ui/format.js";
import { stubColour } from "../ui/styles.js";

const pickupStatusLabels = {
    Available: "Waiting for a volunteer",
    Claimed: "Volunteer assigned",
    Collected: "Collected from donor",
    Delivered: "Delivered to collection centre",
    Verified: "Verified by collection centre",
};

export default function DonationList({ rows, cancel, busy, go }) {
    if (!rows.length)
        return (
            <EmptyState
                action={
                    <Button type="button" onClick={() => go("Donate Items")}>
                        Donate items
                    </Button>
                }
            >
                No donations here yet. Start with whatever warm things you have spare.
            </EmptyState>
        );

    return (
        <ul className="divide-y divide-rule rounded-panel border border-rule bg-paper px-5 lg:px-7">
            {rows.map((r) => (
                <li
                    key={r.id}
                    className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 py-4"
                >
                    <span
                        className={`flex size-12 shrink-0 items-center justify-center rounded-panel ${stubColour(r.itemType)}`}
                    >
                        <ItemIcon type={r.itemType} size={26} />
                    </span>
                    <div className="min-w-0 flex-1 basis-52">
                        <h3 className="text-lg">
                            {itemCount(r.quantity, r.itemType, r.itemName)}
                        </h3>
                        <p className="mt-1">
                            {r.mode}, {r.centre}
                        </p>
                        <p className="text-sm text-slate first-letter:uppercase">
                            {day(r.date)} at {r.time} IST
                        </p>
                        {r.status === "Completed" &&
                            Number.isSafeInteger(r.receivedQuantity) && (
                                <p className="text-sm text-slate">
                                    Centre received {r.receivedQuantity}
                                    {r.receivedCondition
                                        ? `, condition: ${r.receivedCondition.toLowerCase()}`
                                        : ""}
                                </p>
                            )}
                        {r.mode === "Home pickup" && r.pickupStatus && (
                            <p className="text-sm text-slate">
                                Pickup: {pickupStatusLabels[r.pickupStatus] || r.pickupStatus}
                            </p>
                        )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 max-sm:pl-16">
                        <StatusChip status={r.status} />
                        {cancel &&
                            r.status === "Scheduled" &&
                            (r.mode !== "Home pickup" ||
                                !r.pickupStatus ||
                                ["Available", "Claimed"].includes(r.pickupStatus)) && (
                                <Button
                                    type="button"
                                    variant="danger"
                                    disabled={busy}
                                    onClick={() => {
                                        if (window.confirm("Cancel this scheduled donation?"))
                                            cancel(r.id);
                                    }}
                                >
                                    Cancel donation
                                </Button>
                            )}
                    </div>
                </li>
            ))}
        </ul>
    );
}
