import { labels } from "../../hooks/useInventory.js";
import { panel } from "../../components/dashboard/dashboardStyles.js";
export default function ShelterNotifications({ rows, incoming, go }) {
    const alerts = rows.filter(
        (r) => r.excessQuantity || (r.priority === "High" && r.remainingQuantity),
    );
    return (
        <section className={panel + " space-y-4"}>
            {alerts.map((r) => (
                <p key={r.requestId} className="rounded-xl bg-amber-100 p-4">
                    {labels[r.itemType]} ·{" "}
                    {r.excessQuantity
                        ? r.excessQuantity + " need reassignment"
                        : r.remainingQuantity + " urgently needed"}{" "}
                    · {r.requiredBy}
                </p>
            ))}
            {incoming.map((d) => (
                <button
                    className="block underline"
                    key={d.requestId + d.deliveryId}
                    onClick={() => go("Incoming Deliveries")}
                >
                    {d.deliveryId} · {d.status}
                </button>
            ))}
            {!alerts.length && !incoming.length && "No active alerts."}
        </section>
    );
}