import { Plus } from "lucide-react";
import DataTable from "../../components/dashboard/DataTable.jsx";
import Button from "../../components/ui/Button.jsx";
import Panel from "../../components/ui/Panel.jsx";
import { day } from "../../components/ui/format.js";
import { getItemLabel } from "../../hooks/useInventory.js";

const columns = [
    { label: "Donor" },
    { label: "Item" },
    { label: "Expected", numeric: true },
    { label: "Date" },
    { label: "How it arrives" },
    { label: "Action" },
];

const pickupLabels = {
    Available: "Waiting for volunteer",
    Claimed: "Volunteer assigned",
    Collected: "Collected from donor",
    Delivered: "Ready to verify",
    Verified: "Verified",
};

const pickupStatus = (record) =>
    pickupLabels[record.pickupStatus] ||
    (record.mode === "Home pickup" ? "Waiting for volunteer" : "");

export default function IncomingDonations({
    records,
    overview,
    type,
    setType,
    setForm,
    navigate,
}) {
    const incoming = records.filter(
        (d) => d.status === "Expected" && (overview || d.mode === type),
    );

    return (
        <>
            {!overview && (
                <div className="flex gap-2">
                    {["Drop-off", "Home pickup"].map((t) => (
                        <button
                            key={t}
                            type="button"
                            aria-pressed={type === t}
                            onClick={() => setType(t)}
                            className={
                                "min-h-11 rounded-control border px-4 font-semibold transition-colors " +
                                (type === t
                                    ? "border-night bg-night text-paper"
                                    : "border-control bg-paper hover:border-night")
                            }
                        >
                            {t}s
                        </button>
                    ))}
                </div>
            )}
            <Panel
                title={overview ? "Incoming donations" : type + "s"}
                action={
                    <div className="flex flex-wrap items-center gap-3">
                        {overview && (
                            <Button
                                type="button"
                                icon={Plus}
                                onClick={() => navigate("Add Donation")}
                            >
                                Add walk-in donation
                            </Button>
                        )}
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={() => setForm({ kind: "expected" })}
                        >
                            Schedule donation
                        </Button>
                    </div>
                }
            >
                {incoming.length ? (
                    <DataTable
                        columns={columns}
                        rows={incoming.map((d) => {
                            const onTheWay =
                                d.mode === "Home pickup" &&
                                d.pickupStatus !== "Delivered";

                            return {
                                key: d.id,
                                cells: [
                                    <div key="donor">
                                        <p className="font-semibold">{d.donor}</p>
                                        <p className="text-sm text-slate">
                                            ID {d.id.slice(0, 8)}
                                        </p>
                                    </div>,
                                    getItemLabel(d.itemType, d.itemName),
                                    d.expected,
                                    <span
                                        key="date"
                                        className="inline-block whitespace-nowrap first-letter:uppercase"
                                    >
                                        {day(d.date)}
                                    </span>,
                                    <div key="mode">
                                        <p>{d.mode}</p>
                                        {pickupStatus(d) && (
                                            <p className="text-sm text-slate">
                                                {pickupStatus(d)}
                                            </p>
                                        )}
                                        {d.mode === "Home pickup" && (
                                            <p className="text-sm text-slate">
                                                {d.address || "Address unavailable"}
                                            </p>
                                        )}
                                    </div>,
                                    <Button
                                        key="action"
                                        type="button"
                                        variant={onTheWay ? "quiet" : "secondary"}
                                        className={"whitespace-nowrap " + (onTheWay ? "md:-ml-2" : "")}
                                        disabled={onTheWay}
                                        onClick={() => setForm({ kind: "receive", row: d })}
                                    >
                                        {onTheWay ? "Waiting for delivery" : "Verify donation"}
                                    </Button>,
                                ],
                            };
                        })}
                    />
                ) : (
                    <p>
                        No donations are expected. Schedule one when a donor tells you
                        they are coming.
                    </p>
                )}
                {incoming.length > 0 && (
                    <p className="mt-4 border-t border-rule pt-4 font-semibold">
                        Total expected: {incoming.reduce((n, d) => n + d.expected, 0)}{" "}
                        items
                    </p>
                )}
            </Panel>
        </>
    );
}
