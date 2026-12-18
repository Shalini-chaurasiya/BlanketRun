import { useState } from "react";
import { action, badge, linkButton, panel } from "../dashboard/dashboardStyles.js";
import { getItemLabel } from "../../hooks/useInventory.js";
import useDraft from "../../hooks/useDraft.js";
import ClaimCountdown from "./ClaimCountdown.jsx";

const statusLabels = {
    available: "Available",
    claimed: "Claimed",
    collected: "In transit",
    delivered: "Delivered · awaiting shelter confirmation",
    confirmed: "Confirmed by shelter",
    cancelled: "Cancelled",
    expired: "Claim expired · items back in stock",
    return_pending: "Return awaiting centre confirmation",
    returned: "Returned to centre",
    reassigned: "Reassigned to another shelter",
};

const formatDate = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-IN");
};

export default function PickupCard({
    row,
    advance,
    busy,
    loadAlternatives,
}) {
    const [quantity, setQuantity] = useDraft(String(row.quantity));
    const [returnQuantity, setReturnQuantity] = useDraft(
        String(row.excessQuantity || row.quantity),
    );
    // null until the volunteer has searched
    const [alternatives, setAlternatives] = useState(null);
    const [selectedRequestId, setSelectedRequestId] = useState("");
    const [reassignQuantity, setReassignQuantity] = useState("");
    const [alternativesLoading, setAlternativesLoading] = useState(false);
    const selectedAlternative = alternatives?.find(
        (item) => item.requestId === selectedRequestId,
    );

    function claim(event) {
        event.preventDefault();
        advance(row, "claim", {
            centreId: row.centreId,
            quantity: Number(quantity),
        });
    }

    async function findAlternatives() {
        setAlternativesLoading(true);
        const result = await loadAlternatives(row);
        if (result !== null) {
            setAlternatives(result);
            setSelectedRequestId(result[0]?.requestId || "");
            setReassignQuantity(
                result[0]
                    ? String(
                          Math.min(
                              row.excessQuantity,
                              result[0].remainingQuantity,
                          ),
                      )
                    : "",
            );
        }
        setAlternativesLoading(false);
    }

    function reassign(event) {
        event.preventDefault();
        if (!selectedAlternative) return;
        const quantityToMove = Number(reassignQuantity);
        if (
            window.confirm(
                `Reassign ${quantityToMove} items to ${selectedAlternative.shelterName}?`,
            )
        ) {
            advance(row, "reassign", {
                destinationRequestId: selectedAlternative.requestId,
                destinationVersion: selectedAlternative.version,
                quantity: quantityToMove,
            });
        }
    }

    function requestReturn(event) {
        event.preventDefault();
        const count = Number(returnQuantity);
        const returnAll = !row.needsReview;
        if (
            window.confirm(
                `Request return of ${count} items to the collection centre? Inventory will not be restored until the centre confirms receipt.`,
            )
        ) {
            advance(row, "return", {
                quantity: count,
                ...(returnAll ? { returnAll: true } : {}),
            });
        }
    }

    return (
        <article className={panel + " space-y-4"}>
            <span className={badge}>{statusLabels[row.status] || row.status}</span>
            <h2 className="text-xl font-bold">
                {getItemLabel(row.itemType, row.itemName)} ·{" "}
                {row.quantity || row.originalQuantity} items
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
                    The shelter requirement changed. Current need:{" "}
                    <strong>{row.currentNeed}</strong>; excess in this shipment:{" "}
                    <strong>{row.excessQuantity}</strong>.{" "}
                    {row.status === "claimed"
                        ? "Cancel this claim, then claim the new quantity."
                        : "Resolve the excess before delivery."}
                </p>
            )}

            {row.originalQuantity > row.quantity && (
                <p className="text-sm text-stone-700">
                    Original pickup: {row.originalQuantity}
                    {row.reassignedQuantity > 0 &&
                        ` · reassigned: ${row.reassignedQuantity}`}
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
                <ClaimCountdown expiresAt={row.claimExpiresAt} />
            )}

            {row.status === "claimed" && (
                <div className="flex flex-wrap gap-3">
                    <button
                        className={action + " disabled:opacity-50"}
                        disabled={busy || row.needsReview}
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
                <div className="space-y-4">
                    <div className="flex flex-wrap gap-3">
                        <button
                            className={action}
                            disabled={busy || row.needsReview}
                            onClick={() => {
                                if (window.confirm("Confirm delivery to the shelter?")) {
                                    advance(row, "deliver");
                                }
                            }}
                        >
                            {row.needsReview
                                ? "Resolve excess before delivery"
                                : "Confirm delivery"}
                        </button>
                        {row.needsReview && (
                            <button
                                className={linkButton}
                                disabled={busy || alternativesLoading}
                                onClick={findAlternatives}
                            >
                                {alternativesLoading
                                    ? "Loading shelters…"
                                    : "Find alternative shelters"}
                            </button>
                        )}
                    </div>

                    {row.needsReview && alternatives?.length > 0 && (
                        <form
                            className="flex flex-wrap items-end gap-3 rounded-xl bg-emerald-50 p-4"
                            onSubmit={reassign}
                        >
                            <label className="font-medium">
                                Shelter needing {getItemLabel(row.itemType, row.itemName)}
                                <select
                                    className="mt-1 block rounded-lg border border-stone-300 p-2"
                                    value={selectedRequestId}
                                    onChange={(event) => {
                                        const next = alternatives.find(
                                            (item) =>
                                                item.requestId === event.target.value,
                                        );
                                        setSelectedRequestId(event.target.value);
                                        setReassignQuantity(
                                            next
                                                ? String(
                                                      Math.min(
                                                          row.excessQuantity,
                                                          next.remainingQuantity,
                                                      ),
                                                  )
                                                : "",
                                        );
                                    }}
                                >
                                    {alternatives.map((item) => (
                                        <option
                                            key={item.requestId}
                                            value={item.requestId}
                                        >
                                            {item.shelterName} · need{" "}
                                            {item.remainingQuantity}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            {selectedAlternative && (
                                <label className="font-medium">
                                    Quantity to reassign
                                    <input
                                        className="mt-1 block w-32 rounded-lg border border-stone-300 p-2"
                                        type="number"
                                        min="1"
                                        max={Math.min(
                                            row.excessQuantity,
                                            selectedAlternative.remainingQuantity,
                                        )}
                                        value={reassignQuantity}
                                        onChange={(event) =>
                                            setReassignQuantity(event.target.value)
                                        }
                                        required
                                    />
                                </label>
                            )}
                            <button className={action} disabled={busy}>
                                Reassign items
                            </button>
                        </form>
                    )}

                    {row.needsReview && alternatives?.length === 0 && (
                        <p className="text-sm text-stone-700">
                            No alternative shelter need is currently available. You can
                            request a return to the collection centre instead.
                        </p>
                    )}

                    {(!row.needsReview || row.excessQuantity > 0) && (
                        <form
                            className="flex flex-wrap items-end gap-3"
                            onSubmit={requestReturn}
                        >
                            {row.needsReview && (
                                <label className="font-medium">
                                    Excess quantity to return
                                    <input
                                        className="mt-1 block w-36 rounded-lg border border-stone-300 p-2"
                                        type="number"
                                        min="1"
                                        max={row.excessQuantity}
                                        value={returnQuantity}
                                        onChange={(event) =>
                                            setReturnQuantity(event.target.value)
                                        }
                                        required
                                    />
                                </label>
                            )}
                            <button className={linkButton} disabled={busy}>
                                {row.needsReview
                                    ? "Request excess return"
                                    : "Request return to centre"}
                            </button>
                        </form>
                    )}
                </div>
            )}

            {row.returnRequests?.length > 0 && (
                <div className="rounded-xl bg-stone-100 p-3 text-sm">
                    <strong>Return requests</strong>
                    {row.returnRequests.map((item) => (
                        <p key={item.returnId}>
                            {item.quantity} items ·{" "}
                            {item.status === "Confirmed"
                                ? `centre confirmed ${formatDate(item.confirmedAt)}`
                                : "awaiting centre confirmation"}
                        </p>
                    ))}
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
