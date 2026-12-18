import { ChevronDown } from "lucide-react";
import Button from "../../components/ui/Button.jsx";
import Docket from "../../components/ui/Docket.jsx";
import DocketHead from "../../components/ui/DocketHead.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import Field from "../../components/ui/Field.jsx";
import { dateTime } from "../../components/ui/format.js";
import { control } from "../../components/ui/styles.js";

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
            <EmptyState>
                Nothing is on the way yet. When a volunteer claims items for you, the
                delivery shows up here.
            </EmptyState>
        );

    return (
        <div className="grid items-start gap-5 xl:grid-cols-2">
            {deliveries.map((d) => (
                <Docket
                    key={d.requestId + d.deliveryId}
                    quantity={d.quantity}
                    itemType={d.itemType}
                >
                    <DocketHead title={`From ${d.centreName}`} status={d.status} />
                    <dl className="space-y-2">
                        <div>
                            <dt className="text-sm text-slate">Volunteer</dt>
                            <dd>{d.volunteerName}</dd>
                        </div>
                        <div>
                            <dt className="text-sm text-slate">Delivery number</dt>
                            <dd className="break-all">{d.deliveryId}</dd>
                        </div>
                    </dl>
                    <details className="group">
                        <summary className="flex min-h-11 list-none items-center gap-1.5 font-semibold text-night">
                            Track delivery
                            <ChevronDown
                                size={18}
                                aria-hidden="true"
                                className="transition-transform group-open:rotate-180 motion-reduce:transition-none"
                            />
                        </summary>
                        <dl className="space-y-1 pb-1">
                            <div className="flex flex-wrap gap-x-2">
                                <dt className="text-slate">Expected arrival</dt>
                                <dd>{d.eta || "Not set yet"}</dd>
                            </div>
                            {["createdAt", "pickedUpAt", "deliveredAt"].map(
                                (key, i) =>
                                    d[key] && (
                                        <div key={key} className="flex flex-wrap gap-x-2">
                                            <dt className="text-slate">
                                                {["Created", "Picked up", "Delivered"][i]}
                                            </dt>
                                            <dd>{dateTime(d[key])}</dd>
                                        </div>
                                    ),
                            )}
                        </dl>
                    </details>
                    {d.status === "Delivered" && (
                        <form
                            className="space-y-4 border-t border-rule pt-4"
                            onSubmit={(e) => confirm(e, d)}
                        >
                            <Field
                                label="Actual quantity received"
                                className="max-w-56"
                                error={`Enter a number from 0 to ${d.quantity}.`}
                            >
                                <input
                                    className={control}
                                    name="actual"
                                    type="number"
                                    required
                                    min={0}
                                    max={d.quantity}
                                />
                            </Field>
                            <Field label="Discrepancy notes (optional)">
                                <textarea
                                    name="notes"
                                    aria-label="Discrepancy notes"
                                    className={control}
                                    placeholder="Explain any missing items"
                                    rows={2}
                                    maxLength={500}
                                />
                            </Field>
                            <Button disabled={busy}>Confirm receipt</Button>
                        </form>
                    )}
                </Docket>
            ))}
        </div>
    );
}
