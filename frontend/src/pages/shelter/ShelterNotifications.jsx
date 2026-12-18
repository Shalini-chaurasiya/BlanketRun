import Panel from "../../components/ui/Panel.jsx";
import StatusChip from "../../components/ui/StatusChip.jsx";
import { itemCount, neededBy } from "../../components/ui/format.js";

export default function ShelterNotifications({ rows, incoming, go }) {
    const alerts = rows.filter(
        (r) => r.excessQuantity || (r.priority === "High" && r.remainingQuantity),
    );
    return (
        <Panel>
            {alerts.length > 0 || incoming.length > 0 ? (
                <ul className="-my-3 divide-y divide-rule">
                    {alerts.map((r) => (
                        <li key={r.requestId} className="py-3">
                            {r.excessQuantity
                                ? `${itemCount(r.excessQuantity, r.itemType)} too many on the way. They need another shelter.`
                                : `${itemCount(r.remainingQuantity, r.itemType)} still needed, high priority. ${neededBy(r.requiredBy)}.`}
                        </li>
                    ))}
                    {incoming.map((d) => (
                        <li
                            key={d.requestId + d.deliveryId}
                            className="flex flex-wrap items-center gap-x-4 gap-y-1 py-1.5"
                        >
                            <button
                                type="button"
                                className="min-h-11 text-left font-semibold text-night underline underline-offset-4"
                                onClick={() => go("Incoming Deliveries")}
                            >
                                Delivery {d.deliveryId}
                            </button>
                            <StatusChip status={d.status} />
                        </li>
                    ))}
                </ul>
            ) : (
                <p>Nothing needs you right now.</p>
            )}
        </Panel>
    );
}
