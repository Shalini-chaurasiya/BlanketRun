import { useState } from "react";
import API from "../../services/api.js";
import { action, panel, secondaryAction } from "../../components/dashboard/dashboardStyles.js";
import { getItemLabel } from "../../hooks/useInventory.js";

// The API only lets the volunteer update pickups they claimed themselves.
const VolunteerManaged = () => (
    <p className="text-sm text-stone-600">
        The volunteer updates this pickup from their own dashboard.
    </p>
);

export default function OutgoingPickups({ records, setForm, busy, save }) {
    const pickups = records.filter((d) => d.status === "Reserved");
    const inTransit = records.filter((d) => d.status === "Outgoing");
    const pendingReturns = records.filter(
        (d) => d.status === "Return Pending" && d.returnStatus === "Pending",
    );
    const [loadingRequirements, setLoadingRequirements] = useState(false);
    const [requirementsError, setRequirementsError] = useState("");

    async function reservePickup() {
        setLoadingRequirements(true);
        setRequirementsError("");
        try {
            const { data } = await API.get("/requests/open");
            setForm({
                kind: "reserve",
                requirements: data.requests || [],
            });
        } catch (error) {
            setRequirementsError(
                error.response?.data?.message ||
                    "Unable to load open shelter requirements.",
            );
        } finally {
            setLoadingRequirements(false);
        }
    }

    return (
        <>
            <button
                className={action}
                onClick={reservePickup}
                disabled={busy || loadingRequirements}
            >
                {loadingRequirements ? "Loading requirements…" : "Reserve pickup"}
            </button>
            {requirementsError && <p role="alert">{requirementsError}</p>}
            {pendingReturns.length > 0 && (
                <section className={panel + " border-amber-300"}>
                    <h2 className="mb-4 text-xl font-bold">
                        Returns awaiting centre confirmation
                    </h2>
                    <div className="space-y-4">
                        {pendingReturns.map((d) => (
                            <article
                                className="rounded-xl bg-amber-50 p-4"
                                key={d.id}
                            >
                                <p className="font-semibold">
                                    {getItemLabel(d.itemType, d.itemName)} ×{" "}
                                    {d.quantity}
                                </p>
                                <p className="my-2">
                                    Volunteer {d.volunteer} · return for delivery{" "}
                                    {d.deliveryId}
                                </p>
                                <button
                                    disabled={busy}
                                    className={action}
                                    onClick={() => {
                                        if (
                                            window.confirm(
                                                "Confirm these returned items are physically at the centre? They will be added to available inventory.",
                                            )
                                        ) {
                                            save(
                                                "/returns/" +
                                                    encodeURIComponent(d.id) +
                                                    "/confirm",
                                                {},
                                            );
                                        }
                                    }}
                                >
                                    Confirm return and restore stock
                                </button>
                            </article>
                        ))}
                    </div>
                </section>
            )}
            {!pickups.length && <p>No pickups are ready.</p>}
            {pickups.map((d) => (
                <section className={panel} key={d.id}>
                    <h2 className="text-xl font-bold rounded-xl bg-[#e6f1da] p-4">
                        Pickup {d.id.slice(0, 8)} · Ready
                    </h2>
                    <p className="my-5">
                        {d.volunteer} · {getItemLabel(d.itemType, d.itemName)} × {d.quantity}
                    </p>
                    <p className="mb-5">
                        Delivering to {d.shelterName || "Shelter"}
                        {d.shelterRequestId && ` · ${d.shelterRequestId}`}
                    </p>
                    {d.volunteerManaged ? <VolunteerManaged /> : (
                    <div className="flex gap-5 flex-wrap">
                        {["handover", "cancel"].map((op) => (
                            <button
                                key={op}
                                disabled={busy}
                                className={op === "handover" ? action : secondaryAction}
                                onClick={() => {
                                    if (
                                        window.confirm(
                                            op === "handover"
                                                ? "Confirm physical handover?"
                                                : "Release reserved items?",
                                        )
                                    )
                                        save("/pickups/" + d.id + "/" + op, {});
                                }}
                            >
                                {op === "handover" ? "Confirm Handover" : "Cancel pickup"}
                            </button>
                        ))}
                    </div>
                    )}
                </section>
            ))}
            {!inTransit.length && <p>No deliveries are in transit.</p>}
            {inTransit.map((d) => (
                <section className={panel} key={d.id}>
                    <h2 className="text-xl font-bold rounded-xl bg-[#e6f1da] p-4">
                        Delivery {d.id.slice(0, 8)} · In Transit
                    </h2>
                    <p className="my-5">
                        {getItemLabel(d.itemType, d.itemName)} × {d.quantity} ·{" "}
                        {d.shelterName || "Shelter"} · {d.volunteer}
                    </p>
                    {d.volunteerManaged ? <VolunteerManaged /> : (
                    <button
                        disabled={busy}
                        className={action}
                        onClick={() => {
                            if (
                                window.confirm(
                                    "Confirm this shipment was delivered to the shelter?",
                                )
                            ) {
                                save("/pickups/" + d.id + "/delivered", {});
                            }
                        }}
                    >
                        Mark Delivered
                    </button>
                    )}
                </section>
            ))}
        </>
    );
}
