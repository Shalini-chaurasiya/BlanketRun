import { useState } from "react";
import { action, badge, linkButton, panel } from "../dashboard/dashboardStyles.js";
import { getItemLabel } from "../../hooks/useInventory.js";

const statusLabels = {
    available: "Available",
    claimed: "Claimed",
    collected: "In transit",
    delivered: "Delivered · awaiting shelter confirmation",
    confirmed: "Confirmed by shelter",
    cancelled: "Cancelled",
    returned: "Returned to centre",
};

const formatDate = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-IN");
};

export default function PickupCard({ row, advance, busy }) {
    const [quantity, setQuantity] = useState(String(row.quantity));

    function claim(event) {
        event.preventDefault();
        advance(row, "claim", {
            centreId: row.centreId,
            quantity: Number(quantity),
        });
    }

    return (
        <article className={panel + " space-y-4"}>
            <span className={badge}>{statusLabels[row.status] || row.status}</span>
            <h2 className="text-xl font-bold">
                {getItemLabel(row.itemType, row.itemName)} · {row.quantity} items
            </h2>
            <dl className="grid gap-2 sm:grid-cols-2">
                <div>
                    <dt className="font-semibold">Shelter</dt>
                    <dd>{row.shelter || "Shelter"}</dd>
                </div>
                <div>
                    <dt className="font-semibold">Collection centre</dt>
                    <dd>{row.centre || "Collection centre"}</dd>
                </div>
                <div>
                    <dt className="font-semibold">Priority</dt>
                    <dd>{row.priority || "—"}</dd>
                </div>
                <div>
                    <dt className="font-semibold">Needed by</dt>
                    <dd>{row.requiredBy || "—"}</dd>
                </div>
            </dl>

            {row.needsReview && (
                <p role="alert" className="rounded-xl bg-amber-100 p-3 text-amber-900">
                    The shelter requirement changed. Review this pickup before proceeding.
                </p>
            )}

            {row.status === "available" && (
                <form className="flex flex-wrap items-end gap-3" onSubmit={claim}>
                    <label className="font-medium">
                        Quantity to collect
                        <input
                            className="mt-1 block w-36 rounded-lg border border-stone-300 p-2"
                            type="number"
                            min="1"
                            max={row.quantity}
                            value={quantity}
                            onChange={(event) => setQuantity(event.target.value)}
                            required
                        />
                    </label>
                    <button className={action} disabled={busy}>
                        Claim pickup
                    </button>
                </form>
            )}

            {row.status === "claimed" && (
                <div className="flex flex-wrap gap-3">
                    <button
                        className={action}
                        disabled={busy}
                        onClick={() => {
                            if (window.confirm("Confirm you collected these items?")) {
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
                            if (window.confirm("Cancel this pickup claim?")) {
                                advance(row, "cancel");
                            }
                        }}
                    >
                        Cancel claim
                    </button>
                </div>
            )}

            {row.status === "collected" && (
                <div className="flex flex-wrap gap-3">
                    <button
                        className={action}
                        disabled={busy}
                        onClick={() => {
                            if (window.confirm("Confirm delivery to the shelter?")) {
                                advance(row, "deliver");
                            }
                        }}
                    >
                        Confirm delivery
                    </button>
                    <button
                        className={linkButton}
                        disabled={busy}
                        onClick={() => {
                            if (
                                window.confirm(
                                    "Confirm these items were physically returned to the collection centre?",
                                )
                            ) {
                                advance(row, "return", {
                                    returnedToCentre: true,
                                });
                            }
                        }}
                    >
                        Return to centre
                    </button>
                </div>
            )}

            {row.updated && (
                <p className="text-sm text-stone-600">
                    Last updated · {formatDate(row.updated)}
                </p>
            )}
            {row.actualQuantity !== undefined && (
                <p className="text-sm text-stone-700">
                    Shelter received {row.actualQuantity} of {row.quantity} items.
                </p>
            )}
        </article>
    );
}
