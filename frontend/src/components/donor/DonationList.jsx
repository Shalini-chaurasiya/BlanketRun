import VolunteerProfile from "./VolunteerProfile.jsx";
import { getStatusBadge, panel, linkButton } from "../dashboard/dashboardStyles.js";

const pickupStatusLabels = {
    Available: "Waiting for a volunteer",
    Claimed: "Volunteer assigned",
    Collected: "Collected from donor",
    Delivered: "Delivered to collection centre",
    Verified: "Verified by collection centre",
};

export default function DonationList({ rows, cancel, busy }) {
    if (!rows.length) return <p className={panel}>No donations here yet.</p>;
    return (
        <ul className={panel + " divide-y divide-stone-200"}>
            {rows.map(r => (
                <li key={r.id} className="py-4 flex flex-wrap items-center gap-3">
                    <div className="grow">
                        <h3 className="font-semibold">
                            {r.mode} · {r.itemType} × {r.quantity}
                        </h3>
                        <p className="text-sm text-stone-600">
                            {r.centre} · {r.date} · {r.time} IST
                        </p>
                        {r.status === "Completed" &&
                            Number.isSafeInteger(r.receivedQuantity) && (
                                <p className="text-sm text-stone-600">
                                    Received {r.receivedQuantity} item(s)
                                    {r.receivedCondition
                                        ? ` · ${r.receivedCondition}`
                                        : ""}
                                </p>
                            )}
                        {r.mode === "Home pickup" && r.pickupStatus && (
                            <p className="text-sm text-stone-600">
                                Pickup: {pickupStatusLabels[r.pickupStatus] || r.pickupStatus}
                            </p>
                        )}
                        {r.mode === "Home pickup" && r.status === "Scheduled" && r.pickupStatus === "Claimed" && (
                            <VolunteerProfile name={r.assignedVolunteerName} contact={r.pickupContact} />
                        )}
                    </div>
                    <span className={getStatusBadge(r.status)}>{r.status}</span>
                    {cancel &&
                        r.status === "Scheduled" &&
                        (r.mode !== "Home pickup" ||
                            !r.pickupStatus ||
                            ["Available", "Claimed"].includes(r.pickupStatus)) &&
                        <button className={linkButton} onClick={() => {
                            if (window.confirm("Cancel this scheduled donation?")) cancel(r.id);
                        }} disabled={busy}>Cancel</button>}
                </li>
            ))}
        </ul>
    );
}
