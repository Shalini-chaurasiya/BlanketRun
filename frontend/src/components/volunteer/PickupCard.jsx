import { useState } from "react";
import { TriangleAlert } from "lucide-react";
import { getItemLabel } from "../../hooks/useInventory.js";
import useDraft from "../../hooks/useDraft.js";
import Button from "../ui/Button.jsx";
import ClaimStamp from "../ui/ClaimStamp.jsx";
import CountdownStrip from "../ui/CountdownStrip.jsx";
import Docket from "../ui/Docket.jsx";
import DocketHead from "../ui/DocketHead.jsx";
import Expand from "../ui/Expand.jsx";
import Field from "../ui/Field.jsx";
import RefusedNote from "../ui/RefusedNote.jsx";
import { dateTime } from "../ui/format.js";
import { control } from "../ui/styles.js";

// Only where the shared status label needs more words on a pickup.
const statusLabels = {
    delivered: "Delivered, awaiting shelter",
};

export default function PickupCard({
    row,
    advance,
    busy,
    loadAlternatives,
    justClaimed = false,
    onStamped,
    refusedMessage,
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

    const claimed = row.status === "claimed";
    const collected = row.status === "collected";

    return (
        <Docket
            quantity={row.quantity || row.originalQuantity}
            itemType={row.itemType}
            itemName={row.itemName}
            priority={row.priority}
            refused={Boolean(refusedMessage)}
            stamp={
                claimed && <ClaimStamp fresh={justClaimed} onStamped={onStamped} />
            }
            strip={
                claimed && row.claimExpiresAt ? (
                    <CountdownStrip
                        expiresAt={row.claimExpiresAt}
                        startedAt={row.createdAt}
                    />
                ) : null
            }
        >
            <DocketHead
                title={row.shelter || "Shelter"}
                from={row.centre || "Collection centre"}
                status={row.status}
                statusLabel={statusLabels[row.status]}
                priority={row.priority}
                requiredBy={row.requiredBy}
            />

            {refusedMessage && <RefusedNote>{refusedMessage}</RefusedNote>}

            {row.needsReview && (
                <div
                    role="alert"
                    className="flex items-start gap-2 rounded-control bg-brick-tint px-3 py-2.5"
                >
                    <TriangleAlert
                        size={20}
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 text-brick"
                    />
                    <p>
                        The shelter changed its requirement. It now needs{" "}
                        <strong>{row.currentNeed}</strong>, so you have{" "}
                        <strong>{row.excessQuantity}</strong> too many.{" "}
                        {claimed
                            ? "Cancel this claim, then claim the new quantity."
                            : "Send the extra to another shelter or return it before you deliver."}
                    </p>
                </div>
            )}

            {row.originalQuantity > row.quantity && (
                <p className="text-sm">
                    This pickup started with {row.originalQuantity} items.
                    {row.reassignedQuantity > 0 &&
                        ` ${row.reassignedQuantity} went to another shelter.`}
                </p>
            )}

            {row.status === "available" && (
                <form className="flex flex-wrap items-end gap-3" onSubmit={claim}>
                    <Field label="Quantity to collect" className="w-36">
                        <input
                            className={control}
                            type="number"
                            min="1"
                            max={row.quantity}
                            value={quantity}
                            onChange={(event) => setQuantity(event.target.value)}
                            required
                        />
                    </Field>
                    <Button variant="claim" disabled={busy} className="grow @xs:grow-0">
                        Claim pickup
                    </Button>
                </form>
            )}

            {claimed && (
                <div className="flex flex-wrap items-center gap-3">
                    <Button
                        disabled={busy || row.needsReview}
                        onClick={() => {
                            if (window.confirm("Confirm you collected these items?")) {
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
                            if (window.confirm("Cancel this pickup claim?")) {
                                advance(row, "cancel");
                            }
                        }}
                    >
                        Cancel claim
                    </Button>
                </div>
            )}

            {collected && (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-3">
                        <Button
                            disabled={busy || row.needsReview}
                            onClick={() => {
                                if (window.confirm("Confirm delivery to the shelter?")) {
                                    advance(row, "deliver");
                                }
                            }}
                        >
                            {row.needsReview
                                ? "Sort out the extra first"
                                : "Confirm delivery"}
                        </Button>
                        {row.needsReview && (
                            <Button
                                variant="secondary"
                                loading={alternativesLoading}
                                loadingLabel="Loading shelters…"
                                disabled={busy}
                                onClick={findAlternatives}
                            >
                                Find another shelter
                            </Button>
                        )}
                    </div>

                    {row.needsReview && alternatives?.length > 0 && (
                        <Expand>
                            <form
                                className="space-y-3 border-t border-rule pt-4"
                                onSubmit={reassign}
                            >
                                <Field
                                    label={`Shelters that need ${getItemLabel(row.itemType, row.itemName).toLowerCase()}`}
                                >
                                    <select
                                        className={control}
                                        value={selectedRequestId}
                                        onChange={(event) => {
                                            const next = alternatives.find(
                                                (item) =>
                                                    item.requestId ===
                                                    event.target.value,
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
                                                {item.shelterName} (needs{" "}
                                                {item.remainingQuantity})
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                                <div className="flex flex-wrap items-end gap-3">
                                    {selectedAlternative && (
                                        <Field
                                            label="Quantity to reassign"
                                            className="w-40"
                                        >
                                            <input
                                                className={control}
                                                type="number"
                                                min="1"
                                                max={Math.min(
                                                    row.excessQuantity,
                                                    selectedAlternative.remainingQuantity,
                                                )}
                                                value={reassignQuantity}
                                                onChange={(event) =>
                                                    setReassignQuantity(
                                                        event.target.value,
                                                    )
                                                }
                                                required
                                            />
                                        </Field>
                                    )}
                                    <Button disabled={busy}>Reassign items</Button>
                                </div>
                            </form>
                        </Expand>
                    )}

                    {row.needsReview && alternatives?.length === 0 && (
                        <p>
                            No other shelter needs these right now. Request a return
                            to the collection centre instead.
                        </p>
                    )}

                    {(!row.needsReview || row.excessQuantity > 0) && (
                        <form
                            className={
                                "flex flex-wrap items-end gap-3" +
                                (row.needsReview ? " border-t border-rule pt-4" : "")
                            }
                            onSubmit={requestReturn}
                        >
                            {row.needsReview && (
                                <Field label="Extra items to return" className="w-40">
                                    <input
                                        className={control}
                                        type="number"
                                        min="1"
                                        max={row.excessQuantity}
                                        value={returnQuantity}
                                        onChange={(event) =>
                                            setReturnQuantity(event.target.value)
                                        }
                                        required
                                    />
                                </Field>
                            )}
                            <Button
                                variant={row.needsReview ? "secondary" : "quiet"}
                                disabled={busy}
                                className={row.needsReview ? "" : "-ml-2"}
                            >
                                {row.needsReview
                                    ? "Request return of the extra"
                                    : "Request return to centre"}
                            </Button>
                        </form>
                    )}
                </div>
            )}

            {row.returnRequests?.length > 0 && (
                <div className="border-t border-rule pt-3 text-sm">
                    <strong>Return requests</strong>
                    {row.returnRequests.map((item) => (
                        <p key={item.returnId}>
                            {item.quantity} items,{" "}
                            {item.status === "Confirmed"
                                ? `centre confirmed ${dateTime(item.confirmedAt)}`
                                : "awaiting centre confirmation"}
                        </p>
                    ))}
                </div>
            )}
            {row.actualQuantity !== undefined && (
                <p>
                    Shelter received {row.actualQuantity} of {row.quantity} items.
                </p>
            )}
            {row.updated && (
                <p className="text-sm text-slate">
                    Last updated {dateTime(row.updated)}
                </p>
            )}
        </Docket>
    );
}
