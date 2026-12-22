import { ContactPhone } from "../../components/dashboard/PickupProfile.jsx";
import { labels } from "../../hooks/useInventory.js";
import { action, badge, panel } from "../../components/dashboard/dashboardStyles.js";
export default function IncomingDeliveries({ deliveries, busy, save, go }) {
    async function confirm(e, d) {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const ok = await save(
            "post",
            "/" + d.requestId + "/deliveries/" + encodeURIComponent(d.deliveryId) + "/confirm",
            {
                version: d.version,
                actualQuantity: Number(form.get("actual")),
                notes: form.get("notes"),
            },
        );
        if (ok) go("Delivery History");
    }
    if (!deliveries.length)
        return (
            <p className={panel}>No incoming deliveries. Claimed shipments will appear here.</p>
        );
    return deliveries.map((d) => (
        <article key={d.requestId + d.deliveryId} className={panel + " space-y-4"}>
            <span className={badge}>{d.status}</span>
            <h2 className="text-xl font-bold">
                {d.quantity} {labels[d.itemType]} · {d.deliveryId}
            </h2>
            <p>
                From {d.centreName} · Volunteer {d.volunteerName}
            </p>
            {!d.requestCancelled && d.volunteerId && d.quantity > 0 &&
                ["Claimed", "In Transit", "Delivered"].includes(d.status) && (
                    <ContactPhone
                        key={d.volunteerId + ":" + d.status}
                        role="volunteer"
                        path={"/requests/" + encodeURIComponent(d.requestId) + "/deliveries/" +
                            encodeURIComponent(d.deliveryId) + "/phone"}
                    />
                )}
            <details>
                <summary className="cursor-pointer text-emerald-900 font-semibold">
                    Track delivery
                </summary>
                <p>ETA · {d.eta || "Pending"}</p>
                {["createdAt", "pickedUpAt", "deliveredAt"].map(
                    (key, i) =>
                        d[key] && (
                            <p key={key}>
                                {["Created", "Picked up", "Delivered"][i]} ·{" "}
                                {new Date(d[key]).toLocaleString("en-IN")}
                            </p>
                        ),
                )}
            </details>
            {d.status === "Delivered" && (
                <form className="grid gap-4" onSubmit={(e) => confirm(e, d)}>
                    <label>
                        Actual quantity received{" "}
                        <input
                            className="border rounded-lg p-2"
                            name="actual"
                            type="number"
                            required
                            min={0}
                            max={d.quantity}
                        />
                    </label>
                    <textarea
                        name="notes"
                        aria-label="Discrepancy notes"
                        className="border rounded-xl p-3"
                        placeholder="Explain any missing items"
                        maxLength={500}
                    />
                    <button disabled={busy} className={action}>
                        Confirm receipt
                    </button>
                </form>
            )}
        </article>
    ));
}
