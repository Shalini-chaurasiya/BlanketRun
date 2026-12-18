import { useState } from "react";
import API from "../../services/api.js";
import Button from "../../components/ui/Button.jsx";
import Docket from "../../components/ui/Docket.jsx";
import DocketHead from "../../components/ui/DocketHead.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import ErrorNote from "../../components/ui/ErrorNote.jsx";

// The API only lets the volunteer update pickups they claimed themselves.
const VolunteerManaged = () => (
    <p className="text-sm text-slate">
        The volunteer updates this pickup from their own dashboard.
    </p>
);

const PickupFacts = ({ record }) => (
    <dl className="space-y-2">
        <div>
            <dt className="text-sm text-slate">Volunteer</dt>
            <dd>{record.volunteer}</dd>
        </div>
        <div>
            <dt className="text-sm text-slate">Pickup number</dt>
            <dd>{record.id.slice(0, 8)}</dd>
        </div>
        {record.status === "Reserved" && record.shelterRequestId && (
            <div>
                <dt className="text-sm text-slate">Shelter requirement</dt>
                <dd className="break-all">{record.shelterRequestId}</dd>
            </div>
        )}
    </dl>
);

const grid = "grid items-start gap-5 xl:grid-cols-2";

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
        <div className="space-y-8">
            <div className="space-y-4">
                <Button
                    type="button"
                    onClick={reservePickup}
                    disabled={busy}
                    loading={loadingRequirements}
                    loadingLabel="Loading requirements…"
                >
                    Reserve pickup
                </Button>
                {requirementsError && <ErrorNote>{requirementsError}</ErrorNote>}
            </div>

            {pendingReturns.length > 0 && (
                <section className="space-y-4">
                    <h2 className="text-xl">Returns awaiting centre confirmation</h2>
                    <div className={grid}>
                        {pendingReturns.map((d) => (
                            <Docket
                                key={d.id}
                                quantity={d.quantity}
                                itemType={d.itemType}
                                itemName={d.itemName}
                            >
                                <DocketHead
                                    as="h3"
                                    title={`Return from ${d.volunteer}`}
                                    status={d.status}
                                />
                                <p className="break-words">
                                    For delivery {d.deliveryId}. Check that the items are
                                    here before you confirm.
                                </p>
                                <Button
                                    type="button"
                                    disabled={busy}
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
                                </Button>
                            </Docket>
                        ))}
                    </div>
                </section>
            )}

            <section className="space-y-4">
                <h2 className="text-xl">Ready to collect</h2>
                {pickups.length ? (
                    <div className={grid}>
                        {pickups.map((d) => (
                            <Docket
                                key={d.id}
                                quantity={d.quantity}
                                itemType={d.itemType}
                                itemName={d.itemName}
                            >
                                <DocketHead
                                    as="h3"
                                    title={d.shelterName || "Shelter"}
                                    status={d.status}
                                />
                                <PickupFacts record={d} />
                                {d.volunteerManaged ? (
                                    <VolunteerManaged />
                                ) : (
                                    <div className="flex flex-wrap gap-3">
                                        {["handover", "cancel"].map((op) => (
                                            <Button
                                                key={op}
                                                type="button"
                                                variant={op === "handover" ? "primary" : "danger"}
                                                disabled={busy}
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
                                                {op === "handover"
                                                    ? "Confirm handover"
                                                    : "Cancel pickup"}
                                            </Button>
                                        ))}
                                    </div>
                                )}
                            </Docket>
                        ))}
                    </div>
                ) : (
                    <EmptyState>
                        No pickups are waiting. They appear here when a volunteer claims
                        stock or you reserve it for one.
                    </EmptyState>
                )}
            </section>

            <section className="space-y-4">
                <h2 className="text-xl">In transit</h2>
                {inTransit.length ? (
                    <div className={grid}>
                        {inTransit.map((d) => (
                            <Docket
                                key={d.id}
                                quantity={d.quantity}
                                itemType={d.itemType}
                                itemName={d.itemName}
                            >
                                <DocketHead
                                    as="h3"
                                    title={d.shelterName || "Shelter"}
                                    status={d.status}
                                />
                                <PickupFacts record={d} />
                                {d.volunteerManaged ? (
                                    <VolunteerManaged />
                                ) : (
                                    <Button
                                        type="button"
                                        disabled={busy}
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
                                        Mark as delivered
                                    </Button>
                                )}
                            </Docket>
                        ))}
                    </div>
                ) : (
                    <EmptyState>
                        Nothing is on the road. Collected pickups move here.
                    </EmptyState>
                )}
            </section>
        </div>
    );
}
